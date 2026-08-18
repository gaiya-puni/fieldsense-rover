<template>
  <view class="page-with-tab">
    <PageHeader title="实时监测" sub="农业测绘智能巡检">
      <template #right>
        <StatusBadge :status="statusClass" />
      </template>
    </PageHeader>

    <view class="summary-card" :class="{ warn: store.alerts.length }">
      <view class="summary-main">
        <view class="summary-time">
          <text class="k">最新采集</text>
          <text class="v">{{ relative }}</text>
          <text class="full">{{ lastTimestamp }}</text>
        </view>
        <view class="refresh-btn" @click="fetchData">
          <AppIcon name="refresh" size="40rpx" color="#1F6B4A" />
        </view>
      </view>
      <scroll-view v-if="store.alerts.length" scroll-x class="alert-chips" :show-scrollbar="false">
        <view
          v-for="(a, i) in store.alerts"
          :key="i"
          class="chip"
          @click="goThreshold"
        >
          <AppIcon name="alert" size="28rpx" color="#D97706" />
          <text class="chip-text">{{ a }}</text>
        </view>
      </scroll-view>
    </view>

    <view class="card-grid">
      <SensorCard
        v-for="item in cards"
        :key="item.key"
        :name="item.label"
        :unit="item.unit"
        :icon="item.icon"
        :color="item.color"
        :icon-bg="item.bg"
        :value-text="formatVal(item.key)"
        :value="Number(store.latest?.[item.key])"
        :thr-min="item.min"
        :thr-max="item.max"
        :range-min="item.rangeMin"
        :range-max="item.rangeMax"
        :alert="isAlert(item.key)"
      />
    </view>

    <view class="device-card">
      <view class="device-item">
        <text class="device-label">最后通信</text>
        <text class="device-val">{{ lastSeen }}</text>
      </view>
      <view class="device-item">
        <text class="device-label">设备状态</text>
        <text class="device-val" :class="statusClass">{{ statusText }}</text>
      </view>
      <view class="device-item">
        <text class="device-label">数据来源</text>
        <text class="device-val">{{ dataSource }}</text>
      </view>
    </view>

    <TabBar current="index" />
  </view>
</template>

<script setup>
import { computed, onMounted, onUnmounted } from 'vue'
import { onPullDownRefresh } from '@dcloudio/uni-app'
import { useAppStore } from '../../store/index'
import { api } from '../../utils/api'
import { REFRESH_INTERVAL, USE_MOCK } from '../../utils/config'
import { formatMetric, relativeTime } from '../../utils/format'
import TabBar from '../../components/TabBar.vue'
import AppIcon from '../../components/AppIcon.vue'
import PageHeader from '../../components/PageHeader.vue'
import StatusBadge from '../../components/StatusBadge.vue'
import SensorCard from '../../components/SensorCard.vue'

const store = useAppStore()
let timer = null

const cards = computed(() => {
  const t = store.thresholds || {}
  return [
    { key: 'temp_c',  label: '温度', unit: '°C',  icon: 'temp',
      color: '#FF6B35', bg: 'rgba(255,107,53,0.12)',
      min: t.temp_min ?? 5,   max: t.temp_max ?? 35,
      rangeMin: -10, rangeMax: 60 },
    { key: 'hum_pct', label: '湿度', unit: '%',   icon: 'hum',
      color: '#2196F3', bg: 'rgba(33,150,243,0.12)',
      min: t.hum_min ?? 20,  max: t.hum_max ?? 85,
      rangeMin: 0, rangeMax: 100 },
    { key: 'lux',     label: '光照', unit: 'lx',  icon: 'lux',
      color: '#E0A100', bg: 'rgba(224,161,0,0.12)',
      min: t.lux_min ?? 50,  max: t.lux_max ?? 80000,
      rangeMin: 0, rangeMax: 100000 },
    { key: 'co2_ppm', label: 'CO₂',  unit: 'ppm', icon: 'co2',
      color: '#9C27B0', bg: 'rgba(156,39,176,0.12)',
      min: 0, max: t.co2_max ?? 1000,
      rangeMin: 300, rangeMax: 2000 },
  ]
})

const lastTimestamp = computed(() => store.latest?.timestamp ?? '---')
const lastSeen      = computed(() => store.latest?.last_seen ?? '---')
const relative      = computed(() => relativeTime(store.latest?.timestamp))
const dataSource    = computed(() => USE_MOCK ? '模拟数据' : '巡检小车')
const statusClass   = computed(() => {
  const s = store.latest?.device_status
  return s === 'online' ? 'online' : s === 'error' ? 'error' : 'offline'
})
const statusText = computed(() => ({ online: '在线', offline: '离线', error: '异常' }[statusClass.value] ?? '离线'))

function formatVal(key) {
  return formatMetric(key, store.latest?.[key])
}

function isAlert(key) {
  return store.alerts.some(a => a.includes(
    { temp_c: '温度', hum_pct: '湿度', lux: '光照', co2_ppm: 'CO₂' }[key] ?? ''
  ))
}

function goThreshold() {
  uni.navigateTo({ url: '/pages/mine/threshold' })
}

async function fetchData() {
  try {
    const [latest, thresholds] = await Promise.all([
      api.getLatest().catch(() => null),
      store.thresholds ? Promise.resolve(store.thresholds) : api.getThresholds().catch(() => null),
    ])
    if (latest)     store.setLatest(latest)
    if (thresholds) store.setThresholds(thresholds)
  } catch (e) { /* silent */ }
}

onPullDownRefresh(async () => {
  await fetchData()
  uni.stopPullDownRefresh()
})

onMounted(() => {
  fetchData()
  timer = setInterval(fetchData, REFRESH_INTERVAL)
})
onUnmounted(() => { clearInterval(timer) })
</script>

<style lang="scss" scoped>
.summary-card {
  margin: 24rpx $page-pad-x 0;
  background: $card;
  border-radius: $radius-md;
  padding: 24rpx 28rpx;
  box-shadow: $shadow-sm;
  border-left: 8rpx solid $primary;
}
.summary-card.warn {
  background: #FFF8EE;
  border-left-color: $color-warning;
}
.summary-main {
  display: flex;
  align-items: center;
  gap: 16rpx;
}
.summary-time { flex: 1; min-width: 0; }
.k { display: block; font-size: 22rpx; color: $text-light; }
.v {
  display: block;
  font-size: 32rpx;
  font-weight: 700;
  color: $text-dark;
  margin-top: 4rpx;
}
.full { display: block; font-size: 20rpx; color: $text-light; margin-top: 4rpx; }
.refresh-btn {
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
  background: $primary-soft;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.alert-chips {
  margin-top: 16rpx;
  white-space: nowrap;
}
.chip {
  display: inline-flex;
  align-items: center;
  gap: 8rpx;
  background: #FFF1DC;
  border-radius: 999rpx;
  padding: 8rpx 18rpx;
  margin-right: 12rpx;
}
.chip-text { font-size: 22rpx; color: #B45309; }

.card-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20rpx;
  padding: 20rpx $page-pad-x 0;
}

.device-card {
  margin: 20rpx $page-pad-x 0;
  background: $card;
  border-radius: $radius-md;
  padding: 24rpx 8rpx;
  display: flex;
  box-shadow: $shadow-sm;
}
.device-item {
  flex: 1;
  padding: 0 16rpx;
  min-width: 0;
}
.device-item + .device-item { border-left: 1rpx solid $divider; }
.device-label { display: block; font-size: 20rpx; color: $text-light; margin-bottom: 8rpx; }
.device-val {
  display: block;
  font-size: 24rpx;
  color: $text-dark;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.device-val.online  { color: $color-online; }
.device-val.offline { color: $color-offline; }
.device-val.error   { color: $color-error; }
</style>
