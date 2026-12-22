import { defineStore } from 'pinia'
import { storage } from '../utils/storage'
import { METRICS, metricLevel, thresholdOf } from '../utils/metrics'
import { formatMetric } from '../utils/format'

export const useAppStore = defineStore('app', {
  state: () => ({
    token:      storage.getToken(),
    user:       storage.getUser(),
    latest:     null,
    thresholds: null,
    alerts:     [],
    linkError:  '',     // 最近一次取数失败的原因；非空时页面上的数据是旧的
  }),

  getters: {
    isLoggedIn: (s) => !!s.token,
    deviceStatus: (s) => {
      if (s.linkError || !s.latest) return 'offline'
      return ['online', 'error'].includes(s.latest.device_status) ? s.latest.device_status : 'offline'
    },
  },

  actions: {
    setAuth(token, userInfo) {
      this.token = token
      this.user  = userInfo
      storage.setToken(token)
      storage.setUser(userInfo)
    },
    logout() {
      this.token  = ''
      this.user   = null
      this.latest = null
      this.alerts = []
      this.linkError = ''
      storage.clearAll()
      uni.reLaunch({ url: '/pages/login/login' })
    },
    setLatest(data) {
      this.latest = data
      this.linkError = ''
      this._computeAlerts()
    },
    setLinkError(message) {
      this.linkError = message
    },
    setThresholds(t) {
      this.thresholds = t
      this._computeAlerts()
    },
    _computeAlerts() {
      this.alerts = METRICS
        .filter(m => metricLevel(m, this.latest?.[m.key], this.thresholds) === 'over')
        .map(m => {
          const value = Number(this.latest[m.key])
          const { max } = thresholdOf(m, this.thresholds)
          const high = max != null && value > max
          const limit = high ? max : thresholdOf(m, this.thresholds).min
          return {
            key: m.key,
            text: `${m.label}${high ? '偏高' : '偏低'} ${formatMetric(m.key, value)}${m.unit}（${high ? '上限' : '下限'} ${limit}）`,
          }
        })
    },
  },
})
