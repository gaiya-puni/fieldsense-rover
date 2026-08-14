import os

# ─── 串口配置 ────────────────────────────────────────────────
SERIAL_PORT = os.getenv("SERIAL_PORT", "/dev/ttyUSB0")   # Jetson 上 ESP32 串口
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
