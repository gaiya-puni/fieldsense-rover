<template>
  <view class="tile" :class="[metric.icon, level, { stale }]" :style="{ background: tileBg }">
    <!-- 温度：温度计 -->
    <view v-if="metric.icon === 'temp'" class="thermo">
      <view class="tube">
        <view class="tube-safe" :style="{ bottom: safe.from + '%', height: safe.to - safe.from + '%' }" />
        <view class="mercury" :style="{ height: pct(value) + '%' }" />
      </view>
      <view class="bulb" />
      <template v-if="limit.max != null && limit.min != null">
        <text class="mark num" :style="{ bottom: markPos(limit.max) }">{{ limit.max }}</text>
        <text class="mark num" :style="{ bottom: markPos(limit.min) }">{{ limit.min }}</text>
      </template>
    </view>

    <!-- 湿度：水位 -->
    <view v-else-if="metric.icon === 'hum'" class="water" :style="{ height: pct(value) + '%' }">
      <image class="wave back" :src="waveBack" mode="scaleToFill" />
      <image class="wave" :src="waveFront" mode="scaleToFill" />
      <view class="water-fill" />
    </view>

    <!-- 光照：光芒，按数量级点亮 -->
    <view v-else-if="metric.icon === 'lux'" class="sun">
      <view
        v-for="i in RAYS"
        :key="i"
        class="ray"
        :class="{ lit: i <= litRays }"
        :style="{ transform: `rotate(${-90 + ((i - 1) * 180) / (RAYS - 1)}deg)` }"
      />
      <view class="sun-core" />
    </view>

    <!-- CO₂：颗粒，每点 50 ppm -->
    <view v-else class="dots">
      <view v-for="i in DOTS" :key="i" class="particle" :class="{ lit: i <= litDots, limit: i === limitDot }" />
    </view>

    <view class="head">
      <text class="name">{{ metric.label }}</text>
      <text v-if="level && level !== 'normal'" class="tag">{{ LEVELS[level].label }}</text>
    </view>
    <view class="foot">
      <view class="value-row">
        <text class="value num">{{ formatMetric(metric.key, value) }}</text>
        <text class="unit num">{{ metric.unit }}</text>
      </view>
      <text class="range">{{ rangeText }}</text>
    </view>
  </view>
</template>

<script setup>
import { computed } from 'vue'
import { formatMetric } from '../utils/format'
import { LEVELS, metricLevel, thresholdOf } from '../utils/metrics'
import { wave } from '../utils/scene'

const RAYS = 25
const DOTS = 36
const PPM_PER_DOT = 50

const props = defineProps({
  metric:     { type: Object, required: true },
  value:      { type: Number, default: null },
  thresholds: { type: Object, default: null },
  stale:      { type: Boolean, default: false },
})

const limit = computed(() => thresholdOf(props.metric, props.thresholds))
const level = computed(() => metricLevel(props.metric, props.value, props.thresholds))
const over  = computed(() => level.value === 'over')
const tileBg = computed(() => (over.value ? '#BE3230' : props.metric.tile))

const waveFront = computed(() => wave(over.value ? '#D9605C' : '#8FC3F0'))
const waveBack  = computed(() => wave(over.value ? '#CC4A46' : '#B4D7F5'))

function pct(v) {
  if (v == null) return 0
  const { rangeMin, rangeMax } = props.metric
  return Math.max(0, Math.min(100, ((Number(v) - rangeMin) / (rangeMax - rangeMin)) * 100))
}
const safe = computed(() => ({
  from: limit.value.min == null ? 0 : pct(limit.value.min),
  to:   limit.value.max == null ? 100 : pct(limit.value.max),
}))
// 刻度数字与玻璃管内的位置对齐：整体高 292，底部球泡占 40，玻璃管高 252
function markPos(v) {
  return `${((40 + (pct(v) / 100) * 252) / 292) * 100}%`
}

// 光照从 1 到 100000 lx 跨 5 个数量级，按对数点亮
const litRays = computed(() => {
  const v = Number(props.value)
  return v > 1 ? Math.round(Math.min(1, Math.log10(v) / 5) * RAYS) : 0
})
const litDots  = computed(() => Math.round(Number(props.value || 0) / PPM_PER_DOT))
const limitDot = computed(() => (limit.value.max == null ? 0 : Math.round(limit.value.max / PPM_PER_DOT)))

const rangeText = computed(() => {
  const { min, max } = limit.value
  if (min == null && max == null) return '未设置阈值'
  if (min == null) return `上限 ${max}`
  return `范围 ${min}~${max}`
})
</script>

<style lang="scss" scoped>
.tile {
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 28rpx;
  border-radius: 40rpx;
  color: $text-dark;
  transition: background 0.4s;
}
.temp, .lux { height: 392rpx; }
.hum, .co2  { height: 324rpx; }
.stale { filter: grayscale(0.85); opacity: 0.7; }

.head { position: relative; display: flex; align-items: center; justify-content: space-between; }
.temp .head { justify-content: flex-start; gap: 14rpx; }      /* 右侧留给温度计 */
.name { font-size: 30rpx; font-weight: 700; }
.tag {
  padding: 4rpx 16rpx;
  border-radius: 999rpx;
  font-size: 21rpx;
  font-weight: 700;
  background: $text-dark;
  color: #fff;
}
.over { color: #fff; }
.over .tag { background: #fff; color: #A32220; }

.foot { position: relative; }
.value-row { display: flex; align-items: baseline; gap: 8rpx; }
.value { font-size: 88rpx; font-weight: 600; line-height: 0.95; letter-spacing: -2rpx; }
.unit  { font-size: 30rpx; font-weight: 500; }
.range { display: block; margin-top: 12rpx; font-size: 23rpx; opacity: 0.78; }

/* 温度计 */
.thermo { position: absolute; right: 34rpx; top: 40rpx; width: 48rpx; height: 292rpx; }
.tube {
  position: absolute;
  left: 13rpx;
  top: 0;
  width: 22rpx;
  height: 252rpx;
  border-radius: 11rpx 11rpx 0 0;
  background: rgba(255, 255, 255, 0.75);
  overflow: hidden;
}
.tube-safe { position: absolute; left: 0; right: 0; background: rgba(31, 127, 85, 0.22); }
.mercury { position: absolute; left: 5rpx; right: 5rpx; bottom: 0; border-radius: 6rpx 6rpx 0 0; background: #E4572E; transition: height 0.8s ease; }
.bulb { position: absolute; left: 0; bottom: 0; width: 48rpx; height: 48rpx; border-radius: 50%; background: #E4572E; border: 5rpx solid rgba(255, 255, 255, 0.75); }
.mark { position: absolute; right: 48rpx; margin-bottom: -14rpx; font-size: 22rpx; font-weight: 500; line-height: 28rpx; opacity: 0.8; }
.over .mercury, .over .bulb { background: #7E1614; }

/* 水位 */
.water { position: absolute; left: 0; right: 0; bottom: 0; transition: height 1s ease; }
.water-fill { position: absolute; left: 0; right: 0; top: 0; bottom: 0; background: #8FC3F0; }
.over .water-fill { background: #D9605C; }
.wave { position: absolute; left: 0; top: -22rpx; width: 200%; height: 24rpx; animation: flow 6s linear infinite; }
.wave.back { top: -30rpx; height: 32rpx; animation-duration: 9s; animation-direction: reverse; }
@keyframes flow { to { transform: translateX(-50%); } }

/* 光芒 */
.sun { position: absolute; left: 50%; top: 214rpx; width: 0; height: 0; }
.ray {
  position: absolute;
  left: -3rpx;
  top: -126rpx;
  width: 6rpx;
  height: 126rpx;
  transform-origin: 50% 100%;
}
.ray::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  width: 6rpx;
  height: 46rpx;
  border-radius: 3rpx;
  background: rgba(120, 84, 0, 0.16);
}
.ray.lit::before { background: #E39B00; }
.sun-core { position: absolute; left: -50rpx; top: -50rpx; width: 100rpx; height: 50rpx; border-radius: 100rpx 100rpx 0 0; background: #F6BE3B; }
.over .ray::before { background: rgba(255, 255, 255, 0.24); }
.over .ray.lit::before, .over .sun-core { background: #FFD9A0; }

/* 颗粒 */
.dots {
  position: absolute;
  left: 28rpx;
  right: 28rpx;
  top: 84rpx;
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  justify-items: center;
  gap: 12rpx 0;
}
.particle { width: 14rpx; height: 14rpx; border-radius: 50%; background: rgba(83, 38, 133, 0.13); }
.particle.lit { background: #8347C4; }
.particle.limit { box-shadow: 0 0 0 4rpx rgba(201, 54, 54, 0.75); }
.over .particle { background: rgba(255, 255, 255, 0.24); }
.over .particle.lit { background: #fff; }

@include wide {
  .tile { height: clamp(240px, 28vh, 320px); padding: 22px 24px; border-radius: 28px; }
  .name { font-size: 19px; }
  .tag  { font-size: 14px; padding: 3px 12px; }
  .value { font-size: 66px; }
  .unit  { font-size: 21px; }
  .range { margin-top: 8px; font-size: 15px; }
  .thermo { right: 30px; top: 36px; }
  .mark { font-size: 15px; }
  .dots { left: 20px; right: 20px; top: 62px; gap: 9px 0; }
  .particle { width: 13px; height: 13px; }
  .sun { top: 134px; }
}

@media (prefers-reduced-motion: reduce) { .wave { animation: none; } }
</style>
