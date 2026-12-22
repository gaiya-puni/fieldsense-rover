import { BASE_URL, TIMEOUT, USE_MOCK } from './config'
import { storage } from './storage'

// App 端没有 URLSearchParams，自己拼查询串。
function buildQuery(params) {
  const parts = Object.keys(params)
    .filter(k => params[k] != null && params[k] !== '')
    .map(k => `${encodeURIComponent(k)}=${encodeURIComponent(params[k])}`)
  return parts.length ? `?${parts.join('&')}` : ''
}

function requestError(message, status = 0) {
  const err = new Error(message)
  err.status = status
  return err
}

function request(method, path, data = {}, isForm = false) {
  return new Promise((resolve, reject) => {
    const token = storage.getToken()
    const header = {
      'Content-Type': isForm ? 'application/x-www-form-urlencoded' : 'application/json',
    }
    if (token) header['Authorization'] = `Bearer ${token}`

    uni.request({
      url: BASE_URL + path,
      method,
      data,
      header,
      timeout: TIMEOUT,
      success(res) {
        if (res.statusCode === 200 || res.statusCode === 201) {
          resolve(res.data)
        } else if (res.statusCode === 401 && path !== '/api/login') {
          storage.clearAll()
          uni.reLaunch({ url: '/pages/login/login' })
          reject(requestError('登录已过期', 401))
        } else {
          const detail = res.data?.detail
          const msg = typeof detail === 'string' ? detail : `请求失败 (${res.statusCode})`
          reject(requestError(msg, res.statusCode))
        }
      },
      fail() {
        reject(requestError('无法连接小车，请检查网络'))
      },
    })
  })
}

const realApi = {
  // 鉴权
  login(username, password) {
    return request('POST', '/api/login', { username, password })
  },
  changePassword(oldPassword, newPassword) {
    return request('POST', '/api/change-password', {
      old_password: oldPassword,
      new_password: newPassword,
    })
  },

  // 数据
  getLatest()   { return request('GET', '/api/latest') },
  getStatus()   { return request('GET', '/api/status') },
  getTrend(metric, hours = 24) {
    return request('GET', `/api/trend?metric=${metric}&hours=${hours}`)
  },
  getHistory(params = {}) {
    const { start, end, page, page_size } = params
    return request('GET', '/api/history' + buildQuery({ start, end, page, page_size }))
  },
  getStats(start, end) {
    return request('GET', '/api/stats' + buildQuery({ start, end }))
  },
  getExportUrl(start, end) {
    return BASE_URL + '/api/export' + buildQuery({ token: storage.getToken(), start, end })
  },

  // 阈值
  getThresholds()     { return request('GET', '/api/thresholds') },
  updateThresholds(t) { return request('PUT', '/api/thresholds', t) },
}

// MOCK MODE: delete this block and USE_MOCK in config.js when mock data is no longer needed.
let mockThresholds = {
  temp_max: 35,
  temp_min: 5,
  hum_max: 85,
  hum_min: 20,
  lux_max: 80000,
  lux_min: 50,
  co2_max: 1000,
}

const MOCK_SAMPLE_MINUTES = 10
const MOCK_SAMPLE_COUNT = 7 * 24 * (60 / MOCK_SAMPLE_MINUTES)

function pad(n) {
  return String(n).padStart(2, '0')
}

function formatDate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

function parseDate(value) {
  if (!value) return null
  const date = new Date(String(value).replace(' ', 'T'))
  return Number.isNaN(date.getTime()) ? null : date
}

function round1(value) {
  return Math.round(value * 10) / 10
}

function mockRecord(index) {
  const now = Date.now()
  const date = new Date(now - index * MOCK_SAMPLE_MINUTES * 60 * 1000)
  const hours = date.getTime() / 3600000
  const dayHour = date.getHours() + date.getMinutes() / 60
  const daylight = Math.max(0, Math.sin(((dayHour - 6) / 12) * Math.PI))
  const timestamp = formatDate(date)

  return {
    id: MOCK_SAMPLE_COUNT - index,
    timestamp,
    last_seen: timestamp,
    connected: true,
    device_status: 'online',
    temp_c: round1(24 + Math.sin(hours / 3) * 4 + Math.sin(hours / 11) * 1.2),
    hum_pct: round1(62 + Math.cos(hours / 4) * 8 + Math.sin(hours / 9) * 3),
    lux: round1(Math.max(40, daylight * 65000 + Math.sin(hours * 2) * 800 + 300)),
    co2_ppm: round1(650 + Math.cos(hours / 5) * 120 + (daylight < 0.1 ? 90 : 0)),
  }
}

function mockRecords() {
  return Array.from({ length: MOCK_SAMPLE_COUNT }, (_, index) => mockRecord(index))
}

function filterMockRecords(records, start, end) {
  const startDate = parseDate(start)
  const endDate = parseDate(end)
  return records.filter((row) => {
    const rowDate = parseDate(row.timestamp)
    if (!rowDate) return false
    if (startDate && rowDate < startDate) return false
    if (endDate && rowDate > endDate) return false
    return true
  })
}

function calcStats(records) {
  const fields = [
    ['temp', 'temp_c'],
    ['hum', 'hum_pct'],
    ['lux', 'lux'],
    ['co2', 'co2_ppm'],
  ]
  const stats = { count: records.length }
  fields.forEach(([prefix, key]) => {
    const values = records.map(row => Number(row[key])).filter(Number.isFinite)
    if (!values.length) {
      stats[`${prefix}_min`] = null
      stats[`${prefix}_max`] = null
      stats[`${prefix}_avg`] = null
      return
    }
    const sum = values.reduce((acc, value) => acc + value, 0)
    stats[`${prefix}_min`] = round1(Math.min(...values))
    stats[`${prefix}_max`] = round1(Math.max(...values))
    stats[`${prefix}_avg`] = round1(sum / values.length)
  })
  return stats
}

function mockCsv(records) {
  const header = 'timestamp,temp_c,hum_pct,lux,co2_ppm,device_status'
  const rows = records.map(row => [
    row.timestamp,
    row.temp_c,
    row.hum_pct,
    row.lux,
    row.co2_ppm,
    row.device_status,
  ].join(','))
  return [header, ...rows].join('\n')
}

const mockApi = {
  login(username, password) {
    if (username === 'admin' && password === 'admin123') {
      return Promise.resolve({
        access_token: 'mock-token',
        token_type: 'bearer',
      })
    }
    return Promise.reject(new Error('Mock 模式账号：admin，密码：admin123'))
  },
  changePassword() {
    return Promise.resolve({ ok: true })
  },

  getLatest() {
    return Promise.resolve(mockRecord(0))
  },
  getStatus() {
    const latest = mockRecord(0)
    return Promise.resolve({
      connected: true,
      device_status: 'online',
      last_seen: latest.timestamp,
      source: 'mock',
    })
  },
  getTrend(metric, hours = 24) {
    const cutoff = Date.now() - Number(hours) * 3600000
    const data = mockRecords()
      .filter(row => parseDate(row.timestamp)?.getTime() >= cutoff)
      .reverse()
      .map(row => ({
        timestamp: row.timestamp,
        value: row[metric],
      }))
    return Promise.resolve(data)
  },
  getHistory(params = {}) {
    const page = Number(params.page || 1)
    const pageSize = Number(params.page_size || 20)
    const rows = filterMockRecords(mockRecords(), params.start, params.end)
    const start = (page - 1) * pageSize
    return Promise.resolve({
      data: rows.slice(start, start + pageSize),
      total: rows.length,
      page,
      page_size: pageSize,
    })
  },
  getStats(start, end) {
    return Promise.resolve(calcStats(filterMockRecords(mockRecords(), start, end)))
  },
  getExportUrl(start, end) {
    const rows = filterMockRecords(mockRecords(), start, end)
    return `data:text/csv;charset=utf-8,${encodeURIComponent(mockCsv(rows))}`
  },

  getThresholds() {
    return Promise.resolve({ ...mockThresholds })
  },
  updateThresholds(t) {
    mockThresholds = { ...mockThresholds, ...t }
    return Promise.resolve({ ...mockThresholds })
  },
}

export const api = USE_MOCK ? mockApi : realApi
