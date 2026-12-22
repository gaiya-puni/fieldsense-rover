import os

# ─── 数据采集配置 ────────────────────────────────────────────
# 默认读取 env_sensor_bridge 生成的 CSV，避免 APP 后端和 ROS 节点同时抢占串口。
# 可选值：
#   csv    - 读取 CSV 文件，推荐部署在当前小车上使用
#   serial - 后端直接读取 ESP32 串口
DATA_SOURCE = os.getenv("DATA_SOURCE", "csv").lower()
CSV_SOURCE_FILE = os.getenv("CSV_SOURCE_FILE", "/home/wheeltec/env_data_jetson.csv")
CSV_POLL_SECONDS = float(os.getenv("CSV_POLL_SECONDS", "1"))

# ─── 串口配置 ────────────────────────────────────────────────
SERIAL_PORT = os.getenv("SERIAL_PORT", "/dev/env_esp32")   # Jetson 上 ESP32 串口
SERIAL_BAUD = int(os.getenv("SERIAL_BAUD", "115200"))

# ─── 数据库 ──────────────────────────────────────────────────
DATABASE_FILE = os.getenv("DATABASE_FILE", "sensor_data.db")

# ─── JWT 鉴权 ────────────────────────────────────────────────
SECRET_KEY = os.getenv("SECRET_KEY", "change-me-before-deployment")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24   # 24 小时

# ─── 默认管理员账号 ──────────────────────────────────────────
DEFAULT_USERNAME = os.getenv("DEFAULT_USERNAME", "admin")
DEFAULT_PASSWORD = os.getenv("DEFAULT_PASSWORD", "admin123")

# ─── API 服务器 ──────────────────────────────────────────────
HOST = "0.0.0.0"
PORT = 8000

# 超过该时间没有新数据时，接口状态显示为离线。
OFFLINE_AFTER_SECONDS = int(os.getenv("OFFLINE_AFTER_SECONDS", "30"))

# ─── 默认阈值 ────────────────────────────────────────────────
DEFAULT_THRESHOLDS = {
    "temp_max": 35.0,
    "temp_min": 5.0,
    "hum_max": 85.0,
    "hum_min": 20.0,
    "lux_max": 80000.0,
    "lux_min": 50.0,
    "co2_max": 1000.0,
}
