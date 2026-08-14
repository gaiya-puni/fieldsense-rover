"""
serial_reader.py
从 ESP32 通过串口读取 JSON 数据，写入 SQLite 数据库。
数据格式示例:
{"connected":true,"device_status":"online","last_seen":"2026-08-13 15:30:00",
 "temp_c":29.5,"hum_pct":68.1,"lux":224,"co2_ppm":661,"timestamp":"2026-08-13 15:30:00"}
"""

import json
import logging
import threading
import time
from datetime import datetime

import serial

from config import SERIAL_PORT, SERIAL_BAUD
from database import get_db

logger = logging.getLogger("serial_reader")
_stop_event = threading.Event()


def _parse_and_save(line: str):
    """解析一行 JSON 并存入数据库。"""
    line = line.strip()
    if not line:
        return
    try:
        data = json.loads(line)
    except json.JSONDecodeError:
        logger.warning("非 JSON 行: %s", line)
        return

    required = {"connected", "device_status", "last_seen", "temp_c",
                "hum_pct", "lux", "co2_ppm", "timestamp"}
    if not required.issubset(data.keys()):
        logger.warning("字段缺失: %s", data)
        return

    conn = get_db()
    conn.execute("""
        INSERT INTO sensor_data
            (connected, device_status, last_seen, temp_c, hum_pct, lux, co2_ppm, timestamp)
        VALUES (?,?,?,?,?,?,?,?)
    """, (
        int(data["connected"]),
        data["device_status"],
        data["last_seen"],
        float(data["temp_c"]),
        float(data["hum_pct"]),
        float(data["lux"]),
        float(data["co2_ppm"]),
        data["timestamp"],
    ))
    conn.commit()
    conn.close()
    logger.info("已保存: temp=%.1f hum=%.1f lux=%.0f co2=%.0f",
                data["temp_c"], data["hum_pct"], data["lux"], data["co2_ppm"])


def _reader_loop():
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


def start_serial_reader():
    """在后台线程中启动串口读取循环。"""
    _stop_event.clear()
    t = threading.Thread(target=_reader_loop, daemon=True, name="serial-reader")
    t.start()
    logger.info("串口读取线程已启动")


def stop_serial_reader():
    _stop_event.set()
