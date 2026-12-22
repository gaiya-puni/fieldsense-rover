"""采集环境数据并写入 SQLite。

当前小车已稳定验证的链路是：
env_sensor_bridge -> /home/wheeltec/env_data_jetson.csv

因此默认读取 CSV，避免 APP 后端和 ROS 节点同时抢占 /dev/env_esp32。
如需后端直接读取串口，可设置 DATA_SOURCE=serial。
"""

import csv
import json
import logging
import os
import threading
import time
from datetime import datetime

import serial

from config import (CSV_POLL_SECONDS, CSV_SOURCE_FILE, DATA_SOURCE, SERIAL_BAUD,
                    SERIAL_PORT)
from database import get_db

logger = logging.getLogger("serial_reader")
_stop_event = threading.Event()
_thread = None


def _now_str() -> str:
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def _save_record(data: dict):
    """存入数据库；同一时间和同一组数值的数据不重复写入。"""
    timestamp = data["timestamp"]
    conn = get_db()
    exists = conn.execute("""
        SELECT id FROM sensor_data
        WHERE timestamp=? AND co2_ppm=? AND temp_c=? AND hum_pct=? AND lux=?
        LIMIT 1
    """, (
        timestamp,
        float(data["co2_ppm"]),
        float(data["temp_c"]),
        float(data["hum_pct"]),
        float(data["lux"]),
    )).fetchone()
    if exists:
        conn.close()
        return

    conn.execute("""
        INSERT INTO sensor_data
            (connected, device_status, last_seen, temp_c, hum_pct, lux, co2_ppm, timestamp)
        VALUES (?,?,?,?,?,?,?,?)
    """, (
        int(data.get("connected", True)),
        data.get("device_status", "online"),
        data.get("last_seen", timestamp),
        float(data["temp_c"]),
        float(data["hum_pct"]),
        float(data["lux"]),
        float(data["co2_ppm"]),
        timestamp,
    ))
    conn.commit()
    conn.close()
    logger.info("已保存: co2=%.0f temp=%.1f hum=%.1f lux=%.1f",
                data["co2_ppm"], data["temp_c"], data["hum_pct"], data["lux"])


def _parse_json_line(line: str):
    try:
        data = json.loads(line)
    except json.JSONDecodeError:
        return None

    required = {"temp_c", "hum_pct", "lux", "co2_ppm"}
    if not required.issubset(data):
        return None

    timestamp = data.get("timestamp") or _now_str()
    return {
        "connected": bool(data.get("connected", True)),
        "device_status": data.get("device_status", "online"),
        "last_seen": data.get("last_seen") or timestamp,
        "temp_c": float(data["temp_c"]),
        "hum_pct": float(data["hum_pct"]),
        "lux": float(data["lux"]),
        "co2_ppm": float(data["co2_ppm"]),
        "timestamp": timestamp,
    }


def _parse_env_line(line: str):
    """解析 ESP32/ROS 原始协议：$ENV,co2,temp,hum,lux#。"""
    line = line.strip()
    if not (line.startswith("$ENV,") and line.endswith("#")):
        return None

    parts = line[5:-1].split(",")
    if len(parts) != 4:
        return None

    timestamp = _now_str()
    return {
        "connected": True,
        "device_status": "online",
        "last_seen": timestamp,
        "co2_ppm": float(parts[0]),
        "temp_c": float(parts[1]),
        "hum_pct": float(parts[2]),
        "lux": float(parts[3]),
        "timestamp": timestamp,
    }


def _parse_csv_line(line: str):
    """解析 env_data_jetson.csv：timestamp,co2,temp,hum,lux。"""
    line = line.strip()
    if not line:
        return None

    try:
        row = next(csv.reader([line]))
    except csv.Error:
        return None

    row = [cell.strip() for cell in row]
    if len(row) < 5:
        return None

    first = row[0].lower()
    if first in {"timestamp", "time", "采集时间", "时间"}:
        return None

    timestamp = row[0]
    return {
        "connected": True,
        "device_status": "online",
        "last_seen": timestamp,
        "co2_ppm": float(row[1]),
        "temp_c": float(row[2]),
        "hum_pct": float(row[3]),
        "lux": float(row[4]),
        "timestamp": timestamp,
    }


def _parse_and_save(line: str):
    """解析一行数据并存入数据库。"""
    line = line.strip()
    if not line:
        return

    try:
        data = (_parse_json_line(line)
                or _parse_env_line(line)
                or _parse_csv_line(line))
        if not data:
            logger.debug("忽略无法解析的数据行: %s", line)
            return
        _save_record(data)
    except (TypeError, ValueError) as e:
        logger.warning("数据格式错误: %s (%s)", line, e)


def _serial_loop():
    while not _stop_event.is_set():
        try:
            ser = serial.Serial(SERIAL_PORT, SERIAL_BAUD, timeout=2)
            logger.info("串口已连接: %s @ %d", SERIAL_PORT, SERIAL_BAUD)
            while not _stop_event.is_set():
                raw = ser.readline()
                if raw:
                    _parse_and_save(raw.decode("utf-8", errors="ignore"))
        except serial.SerialException as e:
            logger.error("串口错误: %s，5 秒后重试…", e)
            time.sleep(5)
        except Exception as e:
            logger.exception("未知错误: %s", e)
            time.sleep(5)


def _csv_loop():
    logger.info("CSV 采集线程已启动: %s", CSV_SOURCE_FILE)
    position = 0

    while not _stop_event.is_set():
        if not os.path.exists(CSV_SOURCE_FILE):
            logger.warning("CSV 文件不存在: %s，等待 %.1f 秒后重试",
                           CSV_SOURCE_FILE, CSV_POLL_SECONDS)
            time.sleep(CSV_POLL_SECONDS)
            continue

        try:
            size = os.path.getsize(CSV_SOURCE_FILE)
            if position > size:
                position = 0

            with open(CSV_SOURCE_FILE, "rb") as f:
                f.seek(position)
                for raw in f:
                    # 没有换行符的末尾行说明还没写完，留到下次再读。
                    if not raw.endswith(b"\n"):
                        break
                    _parse_and_save(raw.decode("utf-8", errors="ignore"))
                    position += len(raw)
        except Exception as e:
            logger.exception("读取 CSV 失败: %s", e)

        time.sleep(CSV_POLL_SECONDS)


def start_serial_reader():
    """在后台线程中启动数据采集循环。"""
    global _thread
    if _thread and _thread.is_alive():
        return

    _stop_event.clear()
    if DATA_SOURCE == "serial":
        target = _serial_loop
        name = "serial-reader"
    else:
        target = _csv_loop
        name = "csv-reader"

    _thread = threading.Thread(target=target, daemon=True, name=name)
    _thread.start()
    logger.info("数据采集线程已启动: source=%s", DATA_SOURCE)


def stop_serial_reader():
    _stop_event.set()
