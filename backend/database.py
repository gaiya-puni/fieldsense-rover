import sqlite3
import bcrypt
from config import DATABASE_FILE, DEFAULT_USERNAME, DEFAULT_PASSWORD, DEFAULT_THRESHOLDS


def _hash_password(password: str) -> str:
    pwd_bytes = password.encode("utf-8")[:72]
    return bcrypt.hashpw(pwd_bytes, bcrypt.gensalt()).decode("utf-8")


def get_db() -> sqlite3.Connection:
    conn = sqlite3.connect(DATABASE_FILE)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    return conn


def init_db():
    """初始化数据库，建表并写入默认数据。"""
    conn = get_db()
    cur = conn.cursor()

    cur.execute("""
        CREATE TABLE IF NOT EXISTS sensor_data (
            id           INTEGER PRIMARY KEY AUTOINCREMENT,
            connected    INTEGER,
            device_status TEXT,
            last_seen    TEXT,
            temp_c       REAL,
            hum_pct      REAL,
            lux          REAL,
            co2_ppm      REAL,
            timestamp    TEXT
        )
    """)
    # 去重、趋势、历史查询都按 timestamp 过滤，没有索引时重启补读 CSV 会非常慢。
    cur.execute("CREATE INDEX IF NOT EXISTS idx_sensor_data_timestamp ON sensor_data(timestamp)")

    cur.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id              INTEGER PRIMARY KEY AUTOINCREMENT,
            username        TEXT UNIQUE NOT NULL,
            hashed_password TEXT NOT NULL,
            role            TEXT DEFAULT 'inspector'
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS thresholds (
            id       INTEGER PRIMARY KEY,
            temp_max REAL,
            temp_min REAL,
            hum_max  REAL,
            hum_min  REAL,
            lux_max  REAL,
            lux_min  REAL,
            co2_max  REAL
        )
    """)

    # 默认管理员
    cur.execute("SELECT id FROM users WHERE username=?", (DEFAULT_USERNAME,))
    if not cur.fetchone():
        cur.execute(
            "INSERT INTO users (username, hashed_password, role) VALUES (?,?,?)",
            (DEFAULT_USERNAME, _hash_password(DEFAULT_PASSWORD), "admin"),
        )

    # 默认阈值
    cur.execute("SELECT id FROM thresholds WHERE id=1")
    if not cur.fetchone():
        t = DEFAULT_THRESHOLDS
        cur.execute("""
            INSERT INTO thresholds (id,temp_max,temp_min,hum_max,hum_min,lux_max,lux_min,co2_max)
            VALUES (1,?,?,?,?,?,?,?)
        """, (t["temp_max"], t["temp_min"], t["hum_max"], t["hum_min"],
              t["lux_max"], t["lux_min"], t["co2_max"]))

    conn.commit()
    conn.close()
