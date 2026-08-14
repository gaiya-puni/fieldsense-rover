from pydantic import BaseModel
from typing import Optional


class SensorData(BaseModel):
    connected: bool
    device_status: str          # online / offline / error
    last_seen: str
    temp_c: float
    hum_pct: float
    lux: float
    co2_ppm: float
    timestamp: str


class SensorDataRow(SensorData):
    id: int


class Token(BaseModel):
    access_token: str
    token_type: str


class TokenData(BaseModel):
    username: Optional[str] = None


class UserLogin(BaseModel):
    username: str
    password: str


class ChangePassword(BaseModel):
    old_password: str
    new_password: str


class Thresholds(BaseModel):
    temp_max: float
    temp_min: float
    hum_max: float
    hum_min: float
    lux_max: float
    lux_min: float
    co2_max: float


class HistoryQuery(BaseModel):
    start: Optional[str] = None   # "YYYY-MM-DD HH:MM:SS"
    end: Optional[str] = None
    page: int = 1
    page_size: int = 50
