<template>
  <view class="sensor-card" :class="{ alert: alert }">
    <view class="card-header">
      <view class="icon-wrap" :style="{ background: iconBg }">
        <AppIcon :name="icon" size="36rpx" :color="color" />
      </view>
      <view class="card-meta">
        <text class="card-name">{{ name }}</text>
        <text class="card-unit">{{ unit }}</text>
      </view>
      <view v-if="alert" class="over-tag">超限</view>
    </view>

    <view class="value-row">
      <text class="card-value num" :style="{ color: alert ? '#D64545' : color }">{{ valueText }}</text>
    </view>

    <view class="bar-track">
      <view
        class="bar-fill"
        :style="{ width: valuePct + '%', background: alert ? '#D64545' : color }"
      />
      <view class="bar-tick" :style="{ left: minPct + '%' }" />
      <view class="bar-tick" :style="{ left: maxPct + '%' }" />
    </view>
    <view class="card-range">
      <text>{{ formatBound(thrMin) }}</text>
      <text class="range-hint">阈值</text>
      <text>{{ formatBound(thrMax) }}</text>
    </view>
  </view>
</template>

<script setup>
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'

const props = defineProps({
  name:      { type: String, required: true },
  unit:      { type: String, default: '' },
  icon:      { type: String, required: true },
  color:     { type: String, default: '#1F6B4A' },
  iconBg:    { type: String, default: 'rgba(31,107,74,0.12)' },
  valueText: { type: String, default: '---' },
  value:     { type: Number, default: NaN },
  thrMin:    { type: Number, default: 0 },
  thrMax:    { type: Number, default: 100 },
  rangeMin:  { type: Number, default: 0 },
  rangeMax:  { type: Number, default: 100 },
  alert:     { type: Boolean, default: false },
})

function pct(v) {
  const span = props.rangeMax - props.rangeMin
  if (!span || v == null || Number.isNaN(Number(v))) return 0
  return Math.max(0, Math.min(100, ((Number(v) - props.rangeMin) / span) * 100))
}

const valuePct = computed(() => pct(props.value))
const minPct   = computed(() => pct(props.thrMin))
const maxPct   = computed(() => pct(props.thrMax))

function formatBound(v) {
  if (v == null) return '--'
  const n = Number(v)
  if (Math.abs(n) >= 1000) return Math.round(n).toString()
  return Number.isInteger(n) ? String(n) : n.toFixed(0)
}
</script>

<style lang="scss" scoped>
.sensor-card {
  background: $card;
  border-radius: $radius-md;
  padding: 24rpx;
  box-shadow: $shadow-sm;
  position: relative;
  overflow: hidden;
  border-left: 8rpx solid transparent;
  animation: rise 0.35s ease;
}
.sensor-card.alert {
  border-left-color: $color-error;
  background: #FFFBFB;
}
.card-header {
  display: flex;
  align-items: center;
  gap: 16rpx;
  margin-bottom: 16rpx;
}
.icon-wrap {
  width: 64rpx;
  height: 64rpx;
  border-radius: 18rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.card-meta { flex: 1; min-width: 0; }
.card-name { display: block; font-size: 24rpx; color: $text-mid; font-weight: 600; }
.card-unit { display: block; font-size: 20rpx; color: $text-light; margin-top: 2rpx; }
.over-tag {
  background: #FDECEC;
  color: $color-error;
  font-size: 20rpx;
  font-weight: 700;
  padding: 4rpx 12rpx;
  border-radius: 999rpx;
}
.value-row { margin-bottom: 18rpx; }
.card-value {
  font-size: 52rpx;
  font-weight: 800;
  letter-spacing: -1rpx;
  line-height: 1.1;
}
.bar-track {
  position: relative;
  height: 10rpx;
  background: #EEECE3;
  border-radius: 999rpx;
  overflow: visible;
  margin-bottom: 10rpx;
}
.bar-fill {
  height: 100%;
  border-radius: 999rpx;
  transition: width 0.5s ease;
}
.bar-tick {
  position: absolute;
  top: -6rpx;
  width: 4rpx;
  height: 22rpx;
  margin-left: -2rpx;
  background: $primary-dark;
  border-radius: 2rpx;
  opacity: 0.55;
}
.card-range {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 20rpx;
  color: $text-light;
}
.range-hint { font-size: 18rpx; color: #C4BEB0; }
@keyframes rise {
  from { opacity: 0; transform: translateY(12rpx); }
  to { opacity: 1; transform: none; }
}
</style>
