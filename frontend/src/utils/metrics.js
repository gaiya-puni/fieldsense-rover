// 四个监测指标的统一配置：名称、单位、颜色、阈值字段。
export const METRICS = [
  { key: 'temp_c',  label: '温度', unit: '°C',  icon: 'temp', color: '#E4572E', tile: '#FFDCCD', dark: '#F0734E',
    stat: 'temp', minKey: 'temp_min', maxKey: 'temp_max', rangeMin: -10, rangeMax: 50 },
  { key: 'hum_pct', label: '湿度', unit: '%',   icon: 'hum',  color: '#2A7FD6', tile: '#DCECFB', dark: '#4A9BE8',
    stat: 'hum',  minKey: 'hum_min',  maxKey: 'hum_max',  rangeMin: 0,   rangeMax: 100 },
  { key: 'lux',     label: '光照', unit: 'lx',  icon: 'lux',  color: '#B98300', tile: '#FFEDB8', dark: '#C9941F',
    stat: 'lux',  minKey: 'lux_min',  maxKey: 'lux_max',  rangeMin: 0,   rangeMax: 100000 },
  { key: 'co2_ppm', label: 'CO₂',  unit: 'ppm', icon: 'co2',  color: '#8347C4', tile: '#E8DCF7', dark: '#A06BE0',
    stat: 'co2',  minKey: null,       maxKey: 'co2_max',  rangeMin: 300, rangeMax: 2000 },
]

export const LEVELS = {
  normal: { label: '正常', color: '#1F7F55' },
  warn:   { label: '关注', color: '#E09A1A' },
  over:   { label: '超限', color: '#C93636' },
}

// “关注”区间：距离上/下限多近时提示。光照跨度大，按比例计算。
function margins(key, min, max) {
  if (key === 'temp_c')  return { low: 3, high: 3 }
  if (key === 'hum_pct') return { low: 10, high: 10 }
  if (key === 'co2_ppm') return { low: 0, high: 150 }
  return { low: min * 0.5, high: max * 0.1 }
}

export function thresholdOf(metric, thresholds) {
  const read = (k) => {
    const v = k && thresholds ? thresholds[k] : null
    return v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v)
  }
  return { min: read(metric.minKey), max: read(metric.maxKey) }
}

/** 返回 'normal' | 'warn' | 'over'；没有数值或阈值时返回 null。 */
export function metricLevel(metric, value, thresholds) {
  if (value == null || !Number.isFinite(Number(value))) return null
  const v = Number(value)
  const { min, max } = thresholdOf(metric, thresholds)
  if (min == null && max == null) return null
  if ((max != null && v > max) || (min != null && v < min)) return 'over'
  const m = margins(metric.key, min ?? 0, max ?? 0)
  if ((max != null && v > max - m.high) || (min != null && v < min + m.low)) return 'warn'
  return 'normal'
}
