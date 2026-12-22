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

当前小车已验证的真实数据链路是：

```text
ESP32 -> Jetson /dev/env_esp32 -> ROS env_sensor_bridge
      -> /env_sensor/raw
      -> /home/wheeltec/env_data_jetson.csv
      -> 本 APP 后端读取 CSV 并提供 API
      -> APP 访问 http://192.168.0.100:8000
```

这样可以避免 APP 后端和 ROS 节点同时读取 `/dev/env_esp32` 串口。

**1. 安装依赖**
```bash
cd backend
pip install -r requirements.txt
```

**2. 修改配置**（当前小车默认不需要改）
```python
# config.py
DATA_SOURCE = "csv"
CSV_SOURCE_FILE = "/home/wheeltec/env_data_jetson.csv"
```

**3. 启动服务**
```bash
uvicorn main:app --host 0.0.0.0 --port 8000
```

后端启动后会自动：
- 初始化 SQLite 数据库（`sensor_data.db`）
- 创建默认账号 `admin` / `admin123`
- 启动数据采集线程，持续读取 `/home/wheeltec/env_data_jetson.csv`

**4. 开机自启动部署**

将项目放到 Jetson 后，在项目根目录执行：

```bash
sudo bash backend/deploy/install_jetson_services.sh
```

脚本会创建并启动两个服务：

```text
env-sensor-bridge.service   开机启动 ROS 环境传感器节点
fieldsense-api.service      开机启动 APP 后端 API
```

检查状态：

```bash
systemctl status env-sensor-bridge.service
systemctl status fieldsense-api.service
```

电脑或手机与小车同网段时，APP 使用：

```text
http://192.168.0.100:8000
```

**5. 调试注入数据（无硬件时）**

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

## 当前小车 CSV 数据格式

`env_sensor_bridge` 会持续写入：

```text
/home/wheeltec/env_data_jetson.csv
```

每行格式：

```text
timestamp,co2_ppm,temp_c,hum_pct,lux
```

示例：

```text
2026-08-14 14:38:28,1696,25.8,63.6,27.2
```

## ESP32 串口数据格式

当前 ESP32/ROS 原始协议是：

```text
$ENV,co2_ppm,temp_c,hum_pct,lux#
```

示例：

```text
$ENV,1696,25.8,63.6,27.2#
```

后端仍兼容旧版 JSON 输入：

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
