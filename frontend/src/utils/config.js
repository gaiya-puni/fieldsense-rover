// API 基础地址 — 与 Jetson 同网段时修改此处
export const BASE_URL = 'http://192.168.0.100:8000'

// MOCK MODE: true 表示不用连接小车/后端，前端直接使用模拟数据。
// 给同学优化界面时可改成 true；连接真实小车时改回 false。
export const USE_MOCK = true

// 请求超时 (ms)
export const TIMEOUT = 10000

// 刷新间隔 (ms)
export const REFRESH_INTERVAL = 5000
