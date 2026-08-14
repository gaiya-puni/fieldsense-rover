# 环境数据监测与管理系统

农业测绘智能小车 · 环境数据展示与管理 APP

---

## 项目结构

```
wheeltec/app/
├── backend/                  # Python FastAPI 后端（部署在 Jetson）
│   ├── main.py               # API 入口（含所有路由）
│   ├── auth.py               # JWT 鉴权
│   ├── database.py           # SQLite 初始化
│   ├── models.py             # Pydantic 数据模型
│   ├── serial_reader.py      # 串口数据读取线程
│   ├── config.py             # 配置（串口、密钥、阈值等）
│   └── requirements.txt
└── frontend/                 # uni-app Vue3 前端
    ├── src/                      # ⚠ 源码全部在 src/ 下
    │   ├── pages/
    │   │   ├── login/login.vue
    │   │   ├── index/index.vue       # 首页（实时数据）
    │   │   ├── chart/chart.vue       # 图表（趋势 + 统计）
    │   │   ├── records/records.vue   # 历史记录
    │   │   └── mine/
    │   │       ├── mine.vue          # 我的
    │   │       ├── threshold.vue     # 阈值设置
    │   │       └── change-password.vue
    │   ├── components/
    │   │   ├── TabBar.vue            # 底部导航
    │   │   └── LineChart.vue         # Canvas 折线图（无外部依赖）
    │   ├── store/index.js            # Pinia 状态管理
    │   ├── utils/api.js              # API 封装
    │   ├── utils/config.js           # 配置（BASE_URL 等）
    │   ├── utils/storage.js          # 本地存储
    │   ├── pages.json
    │   ├── manifest.json
    │   ├── App.vue / main.js / uni.scss
    ├── package.json
    └── vite.config.js
```

---

## 快速开始

### 一、后端（Jetson）

**1. 安装依赖**
```bash
cd backend
pip install -r requirements.txt
```

**2. 修改配置**（按实际情况）
```python
# config.py
SERIAL_PORT = "/dev/ttyUSB0"   # ESP32 串口设备名
SERIAL_BAUD = 115200
```

**3. 启动服务**
```bash
uvicorn main:app --host 0.0.0.0 --port 8000
```

后端启动后会自动：
- 初始化 SQLite 数据库（`sensor_data.db`）
- 创建默认账号 `admin` / `admin123`
- 启动串口读取线程，持续接收 ESP32 数据

**4. 调试注入数据（无硬件时）**

调用 `POST /api/inject` 手动写入测试数据：
```bash
curl -X POST http://192.168.0.100:8000/api/inject \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "connected": true, "device_status": "online",
    "last_seen": "2026-08-13 15:30:00",
    "temp_c": 29.5, "hum_pct": 68.1, "lux": 224, "co2_ppm": 661,
    "timestamp": "2026-08-13 15:30:00"
  }'
```

---

### 二、前端（uni-app Vue3）

#### 方式 A：HBuilderX（推荐，直接打包 Android APK）

1. 打开 HBuilderX → 文件 → 导入项目 → 选择 `frontend/` 文件夹
2. 工具栏 → 运行 → 运行到浏览器（先验证效果）
3. 发行 → 原生 App 云打包（或本地打包）→ 选 Android → 生成 APK

#### 方式 B：命令行（VS Code）

```bash
cd frontend
npm install
npm run dev:h5      # 浏览器调试（http://localhost:3000）
npm run build:h5    # 构建 H5
```

**修改后端地址**（连接 Jetson 前必做）：
```js
// frontend/utils/config.js
export const BASE_URL = 'http://192.168.0.100:8000'  // 改为实际 IP
```

---

## API 接口列表

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/login` | 登录，返回 JWT Token |
| POST | `/api/change-password` | 修改密码 |
| GET  | `/api/latest` | 最新一条传感器数据 |
| GET  | `/api/status` | 设备连接状态 |
| GET  | `/api/history` | 历史数据（分页+时间筛选）|
| GET  | `/api/trend?metric=temp_c&hours=24` | 趋势数据（折线图）|
| GET  | `/api/stats` | 统计摘要（max/min/avg/count）|
| GET  | `/api/export` | 导出 CSV |
| GET  | `/api/thresholds` | 获取阈值 |
| PUT  | `/api/thresholds` | 更新阈值 |

---

## 默认账号

| 账号 | 密码 |
|------|------|
| admin | admin123 |

> 首次登录后请在「我的 → 修改密码」更改默认密码。

---

## ESP32 数据格式

ESP32 每次采集后通过串口输出一行 JSON（换行结尾）：

```json
{"connected":true,"device_status":"online","last_seen":"2026-08-13 15:30:00","temp_c":29.5,"hum_pct":68.1,"lux":224,"co2_ppm":661,"timestamp":"2026-08-13 15:30:00"}
```

---

## 技术栈

| 层 | 技术 |
|----|------|
| 前端 | uni-app Vue3 + Pinia + Canvas 自绘折线图 |
| 后端 | FastAPI + SQLite + pyserial |
| 鉴权 | JWT（Bearer Token，24h 有效期）|
| 部署 | Jetson Nano / Orin（Linux） |
