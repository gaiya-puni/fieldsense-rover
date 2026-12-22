"""
main.py — FastAPI 后端入口
运行: uvicorn main:app --host 0.0.0.0 --port 8000 --reload
"""

import csv
import io
import logging
from datetime import datetime, timedelta
from itertools import islice
from typing import Optional

from fastapi import Depends, FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from auth import (authenticate_user, create_access_token,
                  get_current_user, get_download_user, get_password_hash)
from config import ACCESS_TOKEN_EXPIRE_MINUTES, OFFLINE_AFTER_SECONDS
from database import get_db, init_db
from models import ChangePassword, SensorData, Thresholds, Token, UserLogin
from serial_reader import start_serial_reader

logging.basicConfig(level=logging.INFO,
                    format="%(asctime)s [%(name)s] %(levelname)s: %(message)s")

app = FastAPI(title="环境数据监测与管理系统", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _with_freshness(row: dict) -> dict:
    """根据 last_seen 判断数据是否仍然在线。"""
    last_seen = row.get("last_seen") or row.get("timestamp")
    try:
        last_seen_dt = datetime.strptime(last_seen, "%Y-%m-%d %H:%M:%S")
    except (TypeError, ValueError):
        return row

    age = (datetime.now() - last_seen_dt).total_seconds()
    if age > OFFLINE_AFTER_SECONDS:
        row = dict(row)
        row["connected"] = False
        row["device_status"] = "offline"
    return row


@app.on_event("startup")
def startup():
    init_db()
    start_serial_reader()


# ─── 鉴权 ────────────────────────────────────────────────────

@app.post("/api/login", response_model=Token)
def login(body: UserLogin):
    user = authenticate_user(body.username, body.password)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                            detail="账号或密码错误")
    token = create_access_token(
        {"sub": user["username"]},
        expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES),
    )
    return {"access_token": token, "token_type": "bearer"}


@app.post("/api/change-password")
def change_password(body: ChangePassword,
                    current_user: dict = Depends(get_current_user)):
    from auth import verify_password
    if not verify_password(body.old_password, current_user["hashed_password"]):
        raise HTTPException(status_code=400, detail="原密码错误")
    conn = get_db()
    conn.execute("UPDATE users SET hashed_password=? WHERE username=?",
                 (get_password_hash(body.new_password), current_user["username"]))
    conn.commit()
    conn.close()
    return {"message": "密码修改成功"}


# ─── 传感器数据 ───────────────────────────────────────────────

@app.get("/api/status")
def get_device_status(_: dict = Depends(get_current_user)):
    """获取设备连接状态（最新一条记录）。"""
    conn = get_db()
    row = conn.execute(
        "SELECT connected, device_status, last_seen FROM sensor_data ORDER BY id DESC LIMIT 1"
    ).fetchone()
    conn.close()
    if not row:
        return {"connected": False, "device_status": "offline", "last_seen": None}
    return _with_freshness(dict(row))


@app.get("/api/latest")
def get_latest(_: dict = Depends(get_current_user)):
    """获取最新一条完整传感器数据。"""
    conn = get_db()
    row = conn.execute(
        "SELECT * FROM sensor_data ORDER BY id DESC LIMIT 1"
    ).fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="暂无数据")
    return _with_freshness(dict(row))


@app.get("/api/history")
def get_history(
    start: Optional[str] = Query(None, description="开始时间 YYYY-MM-DD HH:MM:SS"),
    end: Optional[str] = Query(None, description="结束时间 YYYY-MM-DD HH:MM:SS"),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    _: dict = Depends(get_current_user),
):
    """分页获取历史数据，支持时间范围筛选。"""
    conditions = []
    params = []
    if start:
        conditions.append("timestamp >= ?")
        params.append(start)
    if end:
        conditions.append("timestamp <= ?")
        params.append(end)

    where = ("WHERE " + " AND ".join(conditions)) if conditions else ""
    offset = (page - 1) * page_size

    conn = get_db()
    total = conn.execute(f"SELECT COUNT(*) FROM sensor_data {where}", params).fetchone()[0]
    rows = conn.execute(
        f"SELECT * FROM sensor_data {where} ORDER BY timestamp DESC, id DESC LIMIT ? OFFSET ?",
        params + [page_size, offset],
    ).fetchall()
    conn.close()

    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "data": [dict(r) for r in rows],
    }


@app.get("/api/stats")
def get_stats(
    start: Optional[str] = Query(None),
    end: Optional[str] = Query(None),
    _: dict = Depends(get_current_user),
):
    """基础统计：最大值、最小值、平均值、样本数。"""
    conditions = []
    params = []
    if start:
        conditions.append("timestamp >= ?")
        params.append(start)
    if end:
        conditions.append("timestamp <= ?")
        params.append(end)
    where = ("WHERE " + " AND ".join(conditions)) if conditions else ""

    conn = get_db()
    row = conn.execute(f"""
        SELECT
            COUNT(*)          AS count,
            MIN(temp_c)       AS temp_min,  MAX(temp_c)  AS temp_max,  AVG(temp_c)  AS temp_avg,
            MIN(hum_pct)      AS hum_min,   MAX(hum_pct) AS hum_max,   AVG(hum_pct) AS hum_avg,
            MIN(lux)          AS lux_min,   MAX(lux)     AS lux_max,   AVG(lux)     AS lux_avg,
            MIN(co2_ppm)      AS co2_min,   MAX(co2_ppm) AS co2_max,   AVG(co2_ppm) AS co2_avg
        FROM sensor_data {where}
    """, params).fetchone()
    conn.close()
    return dict(row)


@app.get("/api/trend")
def get_trend(
    metric: str = Query("temp_c", description="temp_c / hum_pct / lux / co2_ppm"),
    hours: int = Query(24, ge=1, le=168),
    _: dict = Depends(get_current_user),
):
    """获取指定指标最近 N 小时的趋势数据（超过 200 点时等间隔抽样，保留最新一条）。"""
    allowed = {"temp_c", "hum_pct", "lux", "co2_ppm"}
    if metric not in allowed:
        raise HTTPException(status_code=400, detail="metric 无效")

    since = (datetime.now() - timedelta(hours=hours)).strftime("%Y-%m-%d %H:%M:%S")
    conn = get_db()
    total = conn.execute(
        "SELECT COUNT(*) FROM sensor_data WHERE timestamp >= ?", (since,)
    ).fetchone()[0]
    step = max(1, -(-total // 200))
    rows = conn.execute(
        f"SELECT timestamp, {metric} AS value FROM sensor_data "
        f"WHERE timestamp >= ? ORDER BY timestamp ASC",
        (since,),
    )
    data = [dict(r) for r in islice(rows, (total - 1) % step, None, step)]
    conn.close()
    return data


@app.get("/api/export")
def export_csv(
    start: Optional[str] = Query(None),
    end: Optional[str] = Query(None),
    _: dict = Depends(get_download_user),
):
    """导出 CSV 文件。"""
    conditions = []
    params = []
    if start:
        conditions.append("timestamp >= ?")
        params.append(start)
    if end:
        conditions.append("timestamp <= ?")
        params.append(end)
    where = ("WHERE " + " AND ".join(conditions)) if conditions else ""

    conn = get_db()
    rows = conn.execute(
        f"SELECT timestamp, temp_c, hum_pct, lux, co2_ppm, device_status FROM sensor_data "
        f"{where} ORDER BY timestamp DESC",
        params,
    ).fetchall()
    conn.close()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["采集时间", "温度(°C)", "湿度(%)", "光照(lx)", "CO2(ppm)", "设备状态"])
    for r in rows:
        writer.writerow(list(r))

    output.seek(0)
    filename = f"env_data_{datetime.now().strftime('%Y%m%d%H%M%S')}.csv"
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


# ─── 阈值管理 ────────────────────────────────────────────────

@app.get("/api/thresholds")
def get_thresholds(_: dict = Depends(get_current_user)):
    conn = get_db()
    row = conn.execute("SELECT * FROM thresholds WHERE id=1").fetchone()
    conn.close()
    return dict(row)


@app.put("/api/thresholds")
def update_thresholds(body: Thresholds, _: dict = Depends(get_current_user)):
    conn = get_db()
    conn.execute("""
        UPDATE thresholds SET
            temp_max=?, temp_min=?, hum_max=?, hum_min=?,
            lux_max=?, lux_min=?, co2_max=?
        WHERE id=1
    """, (body.temp_max, body.temp_min, body.hum_max, body.hum_min,
          body.lux_max, body.lux_min, body.co2_max))
    conn.commit()
    conn.close()
    return {"message": "阈值已更新"}


# ─── 手动注入数据（调试用）────────────────────────────────────

@app.post("/api/inject", include_in_schema=False)
def inject_data(body: SensorData, _: dict = Depends(get_current_user)):
    conn = get_db()
    conn.execute("""
        INSERT INTO sensor_data
            (connected,device_status,last_seen,temp_c,hum_pct,lux,co2_ppm,timestamp)
        VALUES (?,?,?,?,?,?,?,?)
    """, (int(body.connected), body.device_status, body.last_seen,
          body.temp_c, body.hum_pct, body.lux, body.co2_ppm, body.timestamp))
    conn.commit()
    conn.close()
    return {"message": "ok"}
