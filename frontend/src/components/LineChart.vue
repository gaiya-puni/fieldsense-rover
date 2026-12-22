<template>
  <view
    class="chart"
    :id="cid + '_box'"
    @touchstart="onPointer"
    @touchmove="onPointer"
    @mousemove="onPointer"
    @mouseleave="tip = null"
  >
    <canvas v-if="width" :id="cid" :canvas-id="cid" class="chart-canvas" :style="{ width: width + 'px', height: height + 'px' }" />
    <template v-if="tip">
      <view class="cross" :style="{ left: tip.x + 'px', top: pad.top + 'px', height: plotH + 'px' }" />
      <view class="dot" :style="{ left: tip.x + 'px', top: tip.y + 'px', background: color }" />
      <view class="tip" :style="{ left: tip.left + 'px' }">
        <text class="tip-val num">{{ tip.value }} {{ unit }}</text>
        <text class="tip-time num">{{ tip.time }}</text>
      </view>
    </template>
  </view>
</template>

<script setup>
import { computed, getCurrentInstance, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { pad2, parseTs } from '../utils/format'

const props = defineProps({
  data:   { type: Array,  default: () => [] },   // [{ timestamp, value }]，按时间升序
  color:  { type: String, default: '#1F6B4A' },
  unit:   { type: String, default: '' },
  limits: { type: Array,  default: () => [] },   // [{ label, value }]，落在纵轴范围内才画
})

const TIP_W = 104
const INK = '#A9BDB1'
const GRID = 'rgba(255,255,255,0.10)'
const SURFACE = '#12291F'
const LIMIT = '#F58B84'
const MINUTE = 60000

const cid = 'lc_' + Math.random().toString(36).slice(2, 8)
const instance = getCurrentInstance()
const tip = ref(null)
let redrawTimer = null

// 大小由外层容器决定，窗口缩放时重新测量
const width  = ref(0)
const height = ref(0)
const large  = computed(() => width.value > 560)
const pad    = computed(() => (large.value
  ? { top: 18, bottom: 32, left: 50, right: 16 }
  : { top: 16, bottom: 26, left: 38, right: 12 }))

const plotW = computed(() => width.value - pad.value.left - pad.value.right)
const plotH = computed(() => height.value - pad.value.top - pad.value.bottom)

const points = computed(() => props.data
  .map(d => ({ t: parseTs(d.timestamp)?.getTime(), v: d.value == null ? NaN : Number(d.value), ts: d.timestamp }))
  .filter(p => p.t != null && Number.isFinite(p.v)))

// 纵轴取整齐的刻度
function niceRange(lo, hi) {
  if (hi === lo) {
    const half = Math.max(Math.abs(hi) * 0.05, 1)
    lo -= half
    hi += half
  }
  const raw = (hi - lo) / 4
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map(n => n * mag).find(s => s >= raw)
  return { min: Math.floor(lo / step) * step, max: Math.ceil(hi / step) * step, step }
}

const scale = computed(() => {
  const pts = points.value
  if (!pts.length) return null
  const vals = pts.map(p => p.v)
  const range = niceRange(Math.min(...vals), Math.max(...vals))
  const t0 = pts[0].t
  const t1 = pts[pts.length - 1].t
  return {
    ...range, t0, t1,
    x: t => pad.value.left + (t1 > t0 ? (t - t0) / (t1 - t0) : 0.5) * plotW.value,
    y: v => pad.value.top + plotH.value - ((v - range.min) / (range.max - range.min)) * plotH.value,
  }
})

function valueLabel(v, step) {
  if (Math.abs(v) >= 10000) return `${+(v / 1000).toFixed(1)}k`
  return step < 1 || step % 1 ? v.toFixed(1) : String(Math.round(v))
}

function timeTicks({ t0, t1 }) {
  const step = [1, 5, 10, 15, 30, 60, 120, 180, 240, 360, 720, 1440, 2880]
    .map(m => m * MINUTE).find(s => (t1 - t0) / s <= (large.value ? 9 : 5)) || 2880 * MINUTE
  const ticks = []
  for (let t = new Date(t0).setHours(0, 0, 0, 0); t <= t1; t += step) {
    if (t < t0) continue
    const d = new Date(t)
    const midnight = d.getHours() === 0 && d.getMinutes() === 0
    ticks.push({ t, label: midnight ? `${d.getMonth() + 1}/${d.getDate()}` : `${pad2(d.getHours())}:${pad2(d.getMinutes())}` })
  }
  return ticks
}

// 采集中断的时间段断开，不连成一条直线
function segments(pts) {
  const gaps = pts.slice(1).map((p, i) => p.t - pts[i].t).sort((a, b) => a - b)
  const maxGap = (gaps[Math.floor(gaps.length / 2)] || 0) * 6
  const list = [[pts[0]]]
  pts.slice(1).forEach((p, i) => {
    if (maxGap && p.t - pts[i].t > maxGap) list.push([])
    list[list.length - 1].push(p)
  })
  return list
}

function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`
}

function draw() {
  if (!width.value) return
  // 使用各端通用的旧版画布接口：H5 和 App 都支持，且框架会自动处理高清屏缩放。
  const ctx = uni.createCanvasContext(cid, instance.proxy)
  const s = scale.value
  if (!s) { ctx.draw(); return }
  const right = pad.value.left + plotW.value
  const bottom = pad.value.top + plotH.value

  ctx.setFontSize(large.value ? 13 : 10)
  ctx.setLineWidth(1)
  ctx.setStrokeStyle(GRID)
  ctx.setFillStyle(INK)
  ctx.setTextBaseline('middle')
  ctx.setTextAlign('right')
  const rows = Math.round((s.max - s.min) / s.step)
  for (let i = 0; i <= rows; i++) {
    const v = s.min + i * s.step
    ctx.beginPath()
    ctx.moveTo(pad.value.left, s.y(v))
    ctx.lineTo(right, s.y(v))
    ctx.stroke()
    ctx.fillText(valueLabel(v, s.step), pad.value.left - 6, s.y(v))
  }
  timeTicks(s).forEach(({ t, label }) => {
    const x = s.x(t)
    ctx.setTextAlign(x > right - 14 ? 'right' : x < pad.value.left + 14 ? 'left' : 'center')
    ctx.fillText(label, x, bottom + (large.value ? 19 : 15))
  })

  segments(points.value).forEach(seg => {
    const first = seg[0]
    const last = seg[seg.length - 1]
    const trace = () => seg.forEach((p, i) => (i ? ctx.lineTo(s.x(p.t), s.y(p.v)) : ctx.moveTo(s.x(p.t), s.y(p.v))))
    if (seg.length > 1) {
      const wash = ctx.createLinearGradient(0, pad.value.top, 0, bottom)
      wash.addColorStop(0, rgba(props.color, 0.34))
      wash.addColorStop(1, rgba(props.color, 0.02))
      ctx.beginPath()
      trace()
      ctx.lineTo(s.x(last.t), bottom)
      ctx.lineTo(s.x(first.t), bottom)
      ctx.closePath()
      ctx.setFillStyle(wash)
      ctx.fill()
    }
    ctx.beginPath()
    trace()
    if (seg.length === 1) ctx.lineTo(s.x(first.t) + 0.1, s.y(first.v))
    ctx.setStrokeStyle(props.color)
    ctx.setLineWidth(2)
    ctx.setLineJoin('round')
    ctx.setLineCap('round')
    ctx.stroke()
  })

  // 阈值线
  ctx.setLineWidth(1)
  ctx.setLineCap('butt')
  props.limits.filter(l => l.value >= s.min && l.value <= s.max).forEach(l => {
    const y = s.y(l.value)
    if (bottom - y < 6) return          // 几乎贴着横轴，画出来只会和曲线重叠
    ctx.setLineDash([4, 3], 0)
    ctx.setStrokeStyle(LIMIT)
    ctx.beginPath()
    ctx.moveTo(pad.value.left, y)
    ctx.lineTo(right, y)
    ctx.stroke()
    ctx.setLineDash([], 0)
    ctx.setFillStyle(LIMIT)
    ctx.setTextAlign('left')
    ctx.fillText(`${l.label} ${l.value}`, pad.value.left + 4, y - pad.value.top < 14 ? y + 10 : y - 10)
  })

  // 最新一点
  const end = points.value[points.value.length - 1]
  ctx.beginPath()
  ctx.arc(s.x(end.t), s.y(end.v), 6, 0, Math.PI * 2)
  ctx.setFillStyle(SURFACE)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(s.x(end.t), s.y(end.v), 4, 0, Math.PI * 2)
  ctx.setFillStyle(props.color)
  ctx.fill()
  ctx.draw()
}

function onPointer(e) {
  const s = scale.value
  if (!s) return
  const touch = (e.touches && e.touches[0]) || e
  const clientX = touch.clientX
  if (clientX == null) return
  uni.createSelectorQuery().in(instance.proxy).select(`#${cid}_box`).boundingClientRect(rect => {
    if (!rect) return
    const px = clientX - rect.left
    const p = points.value.reduce((a, b) => (Math.abs(s.x(b.t) - px) < Math.abs(s.x(a.t) - px) ? b : a))
    const x = s.x(p.t)
    tip.value = {
      x,
      y: s.y(p.v),
      left: x + 10 + TIP_W > width.value ? x - 10 - TIP_W : x + 10,
      value: Number.isInteger(p.v) || Math.abs(p.v) >= 1000 ? Math.round(p.v) : p.v.toFixed(1),
      time: String(p.ts).slice(5, 16),
    }
  }).exec()
}

function measure() {
  uni.createSelectorQuery().in(instance.proxy).select(`#${cid}_box`).boundingClientRect(rect => {
    if (!rect || !rect.width) return
    width.value  = Math.floor(rect.width)
    height.value = Math.floor(rect.height)
  }).exec()
}

onMounted(() => {
  nextTick(measure)
  uni.onWindowResize(measure)
})
onUnmounted(() => {
  clearTimeout(redrawTimer)
  uni.offWindowResize(measure)
})
watch(() => [props.data, props.color, props.limits], () => {
  tip.value = null
  nextTick(draw)
})
watch([width, height], () => {
  tip.value = null
  nextTick(draw)
  // 画布组件改变尺寸后会把旧画面贴回来，等它处理完再画一次
  clearTimeout(redrawTimer)
  redrawTimer = setTimeout(draw, 200)
})
</script>

<style lang="scss" scoped>
.chart { position: relative; width: 100%; height: 100%; overflow: hidden; }
.chart-canvas { display: block; }
.cross {
  position: absolute;
  width: 1px;
  background: #fff;
  opacity: 0.4;
  pointer-events: none;
}
.dot {
  position: absolute;
  width: 12px;
  height: 12px;
  margin: -6px 0 0 -6px;
  border-radius: 50%;
  border: 2px solid #fff;
  pointer-events: none;
}
.tip {
  position: absolute;
  top: 4px;
  width: 104px;
  padding: 6px 10px;
  border-radius: 8px;
  background: #fff;
  pointer-events: none;
}
.tip-val  { display: block; font-size: 17px; font-weight: 600; line-height: 1.1; color: $text-dark; }
.tip-time { display: block; margin-top: 2px; font-size: 12px; color: $text-mid; }
</style>
