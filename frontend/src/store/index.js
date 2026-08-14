import { defineStore } from 'pinia'
import { storage } from '../utils/storage'

export const useAppStore = defineStore('app', {
  state: () => ({
    token:      storage.getToken(),
    user:       storage.getUser(),
    latest:     null,
    thresholds: null,
    alerts:     [],
  }),

  getters: {
    isLoggedIn: (s) => !!s.token,
    deviceOnline: (s) => s.latest?.device_status === 'online',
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
      storage.clearAll()
      uni.reLaunch({ url: '/pages/login/login' })
    },
    setLatest(data) {
      this.latest = data
      this._computeAlerts()
    },
    setThresholds(t) {
      this.thresholds = t
      this._computeAlerts()
    },
    _computeAlerts() {
      if (!this.latest || !this.thresholds) { this.alerts = []; return }
      const d = this.latest, t = this.thresholds
      const list = []
      if (d.temp_c   > t.temp_max)  list.push(`温度偏高 ${d.temp_c}°C（阈值 ${t.temp_max}°C）`)
      if (d.temp_c   < t.temp_min)  list.push(`温度偏低 ${d.temp_c}°C（阈值 ${t.temp_min}°C）`)
      if (d.hum_pct  > t.hum_max)   list.push(`湿度偏高 ${d.hum_pct}%（阈值 ${t.hum_max}%）`)
      if (d.hum_pct  < t.hum_min)   list.push(`湿度偏低 ${d.hum_pct}%（阈值 ${t.hum_min}%）`)
      if (d.lux      > t.lux_max)   list.push(`光照过强 ${d.lux}lx（阈值 ${t.lux_max}lx）`)
      if (d.lux      < t.lux_min)   list.push(`光照不足 ${d.lux}lx（阈值 ${t.lux_min}lx）`)
      if (d.co2_ppm  > t.co2_max)   list.push(`CO₂超标 ${d.co2_ppm}ppm（阈值 ${t.co2_max}ppm）`)
      this.alerts = list
    },
  },
})
