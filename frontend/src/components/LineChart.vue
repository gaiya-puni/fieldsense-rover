<template>
  <view class="chart-outer">
    <canvas
      type="2d"
      :id="cid"
      :canvas-id="cid"
      class="chart-canvas"
      :style="{ width: width + 'px', height: height + 'px' }"
      @touchstart="onPointer"
      @tap="onPointer"
    />
    <view v-if="!data || data.length === 0" class="chart-empty">
      <AppIcon name="chart" size="64rpx" color="#C4BEB0" />
      <text>暂无趋势数据</text>
    </view>
    <view
      v-else-if="tip"
      class="chart-tip"
      :style="{ left: tip.left + 'px', top: tip.top + 'px' }"
    >
      <text class="tip-time">{{ tip.label }}</text>
      <text class="tip-val">{{ tip.value }}{{ unit }}</text>
    </view>
  </view>
</template>

<script setup>
import { onMounted, watch, nextTick, ref } from 'vue'
import AppIcon from './AppIcon.vue'

const props = defineProps({
  data:   { type: Array,  default: () => [] },
  color:  { type: String, default: '#1F6B4A' },
  unit:   { type: String, default: '' },
  width:  { type: Number, default: 300 },
  height: { type: Number, default: 200 },
})

const PAD = { top: 20, bottom: 36, left: 52, right: 16 }
const cid = 'lc_' + Math.random().toString(36).slice(2, 8)
const tip = ref(null)

function hexToRgba(hex, a) {
  const h = String(hex || '#1F6B4A').replace('#', '')
  const n = h.length === 3 ? h.split('').map(c => c + c).join('') : h
  const r = parseInt(n.slice(0, 2), 16) || 0
  const g = parseInt(n.slice(2, 4), 16) || 0
  const b = parseInt(n.slice(4, 6), 16) || 0
  return `rgba(${r},${g},${b},${a})`
}

function layout() {
  const W = props.width
  const H = props.height
  return {
    W, H,
    cW: W - PAD.left - PAD.right,
    cH: H - PAD.top - PAD.bottom,
  }
}

function xy(i, value, minV, range, cW, cH, n) {
  const x = PAD.left + (n > 1 ? (i / (n - 1)) : 0.5) * cW
  const y = PAD.top + cH - ((value - minV) / range) * cH
  return { x, y }
}

function statsRange(data) {
  const vals = data.map(d => d.value)
  const rawMin = Math.min(...vals)
  const rawMax = Math.max(...vals)
  const padRange = (rawMax - rawMin) * 0.15 || 1
  const minV = rawMin - padRange
  const maxV = rawMax + padRange
  return { minV, maxV, range: maxV - minV, rawMin, rawMax }
}

function keyDots(data) {
  const n = data.length
  if (!n) return []
  let minI = 0
  let maxI = 0
  data.forEach((d, i) => {
    if (d.value < data[minI].value) minI = i
    if (d.value > data[maxI].value) maxI = i
  })
  return [...new Set([0, n - 1, minI, maxI])]
}

function drawChart() {
  if (!props.data || props.data.length === 0) return
  nextTick(() => {
    const query = uni.createSelectorQuery()
    query.select('#' + cid).fields({ node: true, size: true }).exec(res => {
      if (!res || !res[0] || !res[0].node) return
      const canvas = res[0].node
      const W = res[0].width  || props.width
      const H = res[0].height || props.height
      const dpr = uni.getSystemInfoSync().pixelRatio || 1
      canvas.width  = W * dpr
      canvas.height = H * dpr
      const ctx = canvas.getContext('2d')
      ctx.scale(dpr, dpr)
      render(ctx, W, H)
    })
  })
}

function render(ctx, W, H) {
  const data = props.data
  const cW = W - PAD.left - PAD.right
  const cH = H - PAD.top - PAD.bottom
  const n = data.length
  const { minV, maxV, range } = statsRange(data)
  const color = props.color

  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, W, H)

  const ROWS = 4
  ctx.strokeStyle = '#E6E4D8'
  ctx.lineWidth = 1
  if (ctx.setLineDash) ctx.setLineDash([3, 3])
  for (let i = 0; i <= ROWS; i++) {
    const y = PAD.top + (cH / ROWS) * i
    ctx.beginPath(); ctx.moveTo(PAD.left, y); ctx.lineTo(PAD.left + cW, y); ctx.stroke()
    ctx.fillStyle = '#8A968A'
    ctx.font = '10px sans-serif'
    ctx.textAlign = 'right'
    ctx.textBaseline = 'middle'
    ctx.fillText((maxV - (range / ROWS) * i).toFixed(1), PAD.left - 5, y)
  }
  if (ctx.setLineDash) ctx.setLineDash([])

  const step = Math.max(1, Math.floor(n / 5))
  ctx.fillStyle = '#8A968A'
  ctx.font = '10px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  for (let i = 0; i < n; i += step) {
    const x = PAD.left + (n > 1 ? (i / (n - 1)) : 0.5) * cW
    ctx.fillText((data[i].label || '').slice(-5), x, H - 6)
  }

  const grad = ctx.createLinearGradient(0, PAD.top, 0, PAD.top + cH)
  grad.addColorStop(0, hexToRgba(color, 0.35))
  grad.addColorStop(1, hexToRgba(color, 0))
  ctx.beginPath()
  data.forEach((d, i) => {
    const { x, y } = xy(i, d.value, minV, range, cW, cH, n)
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
  })
  ctx.lineTo(PAD.left + cW, PAD.top + cH)
  ctx.lineTo(PAD.left, PAD.top + cH)
  ctx.closePath()
  ctx.fillStyle = grad
  ctx.fill()

  ctx.strokeStyle = color
  ctx.lineWidth = 2.5
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.beginPath()
  data.forEach((d, i) => {
    const { x, y } = xy(i, d.value, minV, range, cW, cH, n)
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
  })
  ctx.stroke()

  const dots = keyDots(data)
  if (tip.value) dots.push(tip.value.index)
  ctx.fillStyle = color
  ;[...new Set(dots)].forEach(i => {
    if (i < 0 || i >= n) return
    const { x, y } = xy(i, data[i].value, minV, range, cW, cH, n)
    ctx.beginPath()
    ctx.arc(x, y, tip.value && tip.value.index === i ? 5 : 3, 0, Math.PI * 2)
    ctx.fill()
    if (tip.value && tip.value.index === i) {
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 2
      ctx.stroke()
    }
  })
}

function pointerX(e) {
  if (e.touches && e.touches[0]) return e.touches[0].x
  if (e.changedTouches && e.changedTouches[0]) return e.changedTouches[0].x
  if (e.detail && e.detail.x != null) return e.detail.x
  return null
}

function onPointer(e) {
  const data = props.data
  if (!data || !data.length) return
  const x = pointerX(e)
  if (x == null) return
  const { cW } = layout()
  const n = data.length
  let i = Math.round(((x - PAD.left) / cW) * (n - 1))
  i = Math.max(0, Math.min(n - 1, i))
  const { minV, range } = statsRange(data)
  const { cH } = layout()
  const pos = xy(i, data[i].value, minV, range, cW, cH, n)
  const left = Math.max(8, Math.min(props.width - 96, pos.x - 40))
  const top = Math.max(4, pos.y - 42)
  const val = Number(data[i].value)
  tip.value = {
    index: i,
    left,
    top,
    label: data[i].label || '',
    value: Number.isInteger(val) ? val : val.toFixed(1),
  }
  drawChart()
}

onMounted(drawChart)
watch(() => [props.data, props.color, props.width], () => {
  tip.value = null
  drawChart()
}, { deep: true })
</script>

<style lang="scss" scoped>
.chart-outer {
  position: relative;
  background: $card;
  border-radius: $radius-sm;
  overflow: hidden;
}
.chart-canvas { display: block; }
.chart-empty {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
  color: $text-light;
  font-size: 26rpx;
}
.chart-tip {
  position: absolute;
  min-width: 140rpx;
  padding: 8rpx 14rpx;
  background: rgba(27, 46, 27, 0.88);
  border-radius: 12rpx;
  pointer-events: none;
  display: flex;
  flex-direction: column;
}
.tip-time { font-size: 20rpx; color: rgba(255,255,255,0.7); }
.tip-val  { font-size: 24rpx; color: #fff; font-weight: 700; font-variant-numeric: tabular-nums; }
</style>
