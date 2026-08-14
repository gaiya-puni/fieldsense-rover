import { BASE_URL, TIMEOUT } from './config'
import { storage } from './storage'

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
        } else if (res.statusCode === 401) {
          storage.clearAll()
          uni.reLaunch({ url: '/pages/login/login' })
          reject(new Error('登录已过期'))
        } else {
          const msg = res.data?.detail || `请求失败 (${res.statusCode})`
          reject(new Error(msg))
        }
      },
      fail(err) {
        reject(new Error(err.errMsg || '网络错误'))
      },
    })
  })
}

export const api = {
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
    const q = new URLSearchParams()
    if (params.start)     q.set('start', params.start)
    if (params.end)       q.set('end',   params.end)
    if (params.page)      q.set('page',  params.page)
    if (params.page_size) q.set('page_size', params.page_size)
    return request('GET', `/api/history?${q.toString()}`)
  },
  getStats(start, end) {
    let url = '/api/stats'
    const q = new URLSearchParams()
    if (start) q.set('start', start)
    if (end)   q.set('end',   end)
    if ([...q].length) url += '?' + q.toString()
    return request('GET', url)
  },
  getExportUrl(start, end) {
    const token = storage.getToken()
    const q = new URLSearchParams()
    q.set('token', token)
    if (start) q.set('start', start)
    if (end)   q.set('end',   end)
    return `${BASE_URL}/api/export?${q.toString()}`
  },

  // 阈值
  getThresholds()     { return request('GET', '/api/thresholds') },
  updateThresholds(t) { return request('PUT', '/api/thresholds', t) },
}
