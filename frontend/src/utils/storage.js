const TOKEN_KEY = 'access_token'
const USER_KEY  = 'user_info'

export const storage = {
  setToken(token) {
    uni.setStorageSync(TOKEN_KEY, token)
  },
  getToken() {
    return uni.getStorageSync(TOKEN_KEY) || ''
  },
  removeToken() {
    uni.removeStorageSync(TOKEN_KEY)
  },

  setUser(info) {
    uni.setStorageSync(USER_KEY, JSON.stringify(info))
  },
  getUser() {
    try {
      const s = uni.getStorageSync(USER_KEY)
      return s ? JSON.parse(s) : null
    } catch { return null }
  },
  removeUser() {
    uni.removeStorageSync(USER_KEY)
  },

  clearAll() {
    uni.removeStorageSync(TOKEN_KEY)
    uni.removeStorageSync(USER_KEY)
  },
}
