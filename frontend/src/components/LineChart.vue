<template>
  <view class="chart-outer">
    <canvas
      type="2d"
      :id="cid"
      :canvas-id="cid"
      class="chart-canvas"
      :style="{ width: width + 'px', height: height + 'px' }"
    />
    <view v-if="!data || data.length === 0" class="chart-empty">
      <text>暂无数据</text>
    </view>
  </view>
</template>

<script setup>
import { onMounted, watch, nextTick, computed } from 'vue'

const props = defineProps({
  data:   { type: Array,  default: () => [] },
  color:  { type: String, default: '#4CAF50' },
  unit:   { type: String, default: '' },
  width:  { type: Number, default: 300 },
  height: { type: Number, default: 200 },
})

// 每个实例唯一 id
const cid = 'lc_' + Math.random().toString(36).slice(2, 8)

function drawChart() {
  if (!props.data || props.data.length === 0) return
  nextTick(() => {
    const query = uni.createSelectorQuery()
    query.select('#' + cid).fields({ node: true, size: true }).exec(res => {
      if (!res || !res[0] || !res[0].node) return
      const canvas = res[0].node
      const W = res[0].width  || props.width
      const H = res[0].height || props.height
      canvas.width  = W
      canvas.height = H
      render(canvas.getContext('2d'), W, H)
    })
  })
}

function render(ctx, W, H) {
  const data = props.data
  const PAD  = { top: 20, bottom: 36, left: 52, right: 16 }
  const cW   = W - PAD.left - PAD.right
  const cH   = H - PAD.top  - PAD.bottom

  const vals = data.map(d => d.value)
  const raw_min = Math.min(...vals)
  const raw_max = Math.max(...vals)
  const pad_range = (raw_max - raw_min) * 0.15 || 1
  const minV = raw_min - pad_range
  const maxV = raw_max + pad_range
  const range = maxV - minV

  // clear
  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, W, H)

  // ── grid ──
  const ROWS = 4
  ctx.strokeStyle = '#E8F5E9'
  ctx.lineWidth   = 1
  ctx.setLineDash && ctx.setLineDash([3, 3])
  for (let i = 0; i <= ROWS; i++) {
    const y = PAD.top + (cH / ROWS) * i
    ctx.beginPath(); ctx.moveTo(PAD.left, y); ctx.lineTo(PAD.left + cW, y); ctx.stroke()
    const label = (maxV - (range / ROWS) * i).toFixed(1)
    ctx.fillStyle   = '#9E9E9E'
    ctx.font        = '10px sans-serif'
    ctx.textAlign   = 'right'
    ctx.textBaseline = 'middle'
    ctx.fillText(label, PAD.left - 5, y)
  }
  ctx.setLineDash && ctx.setLineDash([])

  // ── x labels ──
  const N = data.length
  const step = Math.max(1, Math.floor(N / 5))
  ctx.fillStyle = '#9E9E9E'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  for (let i = 0; i < N; i += step) {
    const x = PAD.left + (N > 1 ? (i / (N - 1)) : 0.5) * cW
    const lbl = (data[i].label || '').slice(-5)
    ctx.fillText(lbl, x, H - 6)
  }

  // ── fill ──
  const color = props.color
  const grad = ctx.createLinearGradient(0, PAD.top, 0, PAD.top + cH)
  grad.addColorStop(0, color + '55')
  grad.addColorStop(1, color + '00')
  ctx.beginPath()
  data.forEach((d, i) => {
    const x = PAD.left + (N > 1 ? (i / (N - 1)) : 0.5) * cW
    const y = PAD.top  + cH - ((d.value - minV) / range) * cH
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
  })
  ctx.lineTo(PAD.left + cW, PAD.top + cH)
  ctx.lineTo(PAD.left,       PAD.top + cH)
  ctx.closePath()
  ctx.fillStyle = grad; ctx.fill()

  // ── line ──
  ctx.strokeStyle = color; ctx.lineWidth = 2.5
  ctx.lineJoin    = 'round'; ctx.lineCap  = 'round'
  ctx.beginPath()
  data.forEach((d, i) => {
    const x = PAD.left + (N > 1 ? (i / (N - 1)) : 0.5) * cW
    const y = PAD.top  + cH - ((d.value - minV) / range) * cH
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
  })
  ctx.stroke()

  // ── dots ──
  ctx.fillStyle = color
  data.forEach((d, i) => {
    const x = PAD.left + (N > 1 ? (i / (N - 1)) : 0.5) * cW
    const y = PAD.top  + cH - ((d.value - minV) / range) * cH
    ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill()
  })
}

onMounted(drawChart)
watch(() => props.data, drawChart, { deep: true })
</script>

<style scoped>
.chart-outer {
  position: relative;
  background: #fff;
  border-radius: 8px;
  overflow: hidden;
}
.chart-canvas {
  display: block;
}
.chart-empty {
  position: absolute; inset: 0;
  display: flex; align-items: center; justify-content: center;
  color: #9E9E9E; font-size: 14px;
}
</style>
