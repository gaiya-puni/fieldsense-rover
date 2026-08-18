export function parseTs(ts) {
  if (!ts) return null
  const d = new Date(String(ts).replace(/-/g, '/'))
  return Number.isNaN(d.getTime()) ? null : d
}

export function relativeTime(ts) {
  const d = parseTs(ts)
  if (!d) return '---'
  const diff = Date.now() - d.getTime()
  if (diff < 10 * 1000) return '刚刚'
  if (diff < 60 * 1000) return `${Math.floor(diff / 1000)} 秒前`
  if (diff < 3600 * 1000) return `${Math.floor(diff / 60000)} 分钟前`
  if (diff < 24 * 3600 * 1000) return `${Math.floor(diff / 3600000)} 小时前`
  if (diff < 7 * 24 * 3600 * 1000) return `${Math.floor(diff / 86400000)} 天前`
  return String(ts).slice(0, 16)
}

export function formatMetric(key, value) {
  if (value == null || value === '' || Number.isNaN(Number(value))) return '---'
  const n = Number(value)
  if (key === 'lux' || key === 'co2_ppm') return Math.round(n).toString()
  return n.toFixed(1)
}

export function statusBarPad() {
  const { statusBarHeight = 0 } = uni.getSystemInfoSync()
  return (statusBarHeight || 0) + uni.upx2px(16)
}
