<template>
  <view class="page-container">
    <!-- 顶部导航 -->
    <view class="top-nav">
      <view>
        <text class="nav-title">环境监测</text>
        <text class="nav-sub">农业测绘智能巡检</text>
      </view>
      <view class="status-badge" :class="statusClass">
        <view class="status-dot" />
        <text>{{ statusText }}</text>
      </view>
    </view>

    <!-- 异常提醒横幅 -->
    <view v-if="store.alerts.length" class="alert-banner">
      <view class="alert-icon">⚠</view>
      <scroll-view scroll-x class="alert-scroll">
        <text class="alert-text">{{ store.alerts.join('  ·  ') }}</text>
      </scroll-view>
    </view>

    <!-- 最后更新时间 -->
    <view class="time-row">
      <text class="time-label">最新采集</text>
      <text class="time-val">{{ lastTimestamp }}</text>
      <text class="refresh-btn" @click="fetchData">刷新</text>
    </view>

    <!-- 数据卡片 2×2 -->
    <view class="card-grid">
      <view class="sensor-card" v-for="item in cards" :key="item.key">
        <view class="card-header">
          <view class="card-icon-wrap" :style="{ background: item.bg }">
            <text class="card-icon">{{ item.icon }}</text>
          </view>
          <view>
            <text class="card-name">{{ item.label }}</text>
            <text class="card-unit">{{ item.unit }}</text>
          </view>
        </view>
        <text class="card-value" :style="{ color: item.color }">
          {{ formatVal(item.key) }}
        </text>
        <view class="card-bar">
          <view class="card-bar-fill" :style="{ width: barWidth(item) + '%', background: item.color }" />
        </view>
        <view class="card-range">
          <text>{{ item.min }}</text>
          <text>{{ item.max }}</text>
        </view>
        <!-- 超限标签 -->
        <view v-if="isAlert(item.key)" class="over-tag">超限</view>
      </view>
    </view>

    <!-- 设备信息条 -->
    <view class="device-row">
      <view class="device-item">
        <text class="device-label">最后通信</text>
        <text class="device-val">{{ lastSeen }}</text>
      </view>
      <view class="device-item">
        <text class="device-label">设备状态</text>
        <text class="device-val" :class="statusClass">{{ deviceStatusText }}</text>
      </view>
    </view>

    <TabBar current="index" />
  </view>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useAppStore } from '../../store/index'
import { api } from '../../utils/api'
import { REFRESH_INTERVAL } from '../../utils/config'
import TabBar from '../../components/TabBar.vue'

const store = useAppStore()
let timer = null

const cards = computed(() => {
  const t = store.thresholds || {}
  return [
    { key: 'temp_c',  label: '温度', unit: '°C',  icon: '🌡',
      color: '#FF6B35', bg: 'rgba(255,107,53,0.12)',
      min: t.temp_min ?? 5,   max: t.temp_max ?? 35,
      rangeMin: -10, rangeMax: 60 },
    { key: 'hum_pct', label: '湿度', unit: '%',   icon: '💧',
      color: '#2196F3', bg: 'rgba(33,150,243,0.12)',
      min: t.hum_min ?? 20,  max: t.hum_max ?? 85,
      rangeMin: 0, rangeMax: 100 },
    { key: 'lux',     label: '光照', unit: 'lx',  icon: '☀',
      color: '#FFC107', bg: 'rgba(255,193,7,0.12)',
      min: t.lux_min ?? 50,  max: t.lux_max ?? 80000,
      rangeMin: 0, rangeMax: 100000 },
    { key: 'co2_ppm', label: 'CO₂',  unit: 'ppm', icon: '🍃',
      color: '#9C27B0', bg: 'rgba(156,39,176,0.12)',
      min: 0, max: t.co2_max ?? 1000,
      rangeMin: 300, rangeMax: 2000 },
  ]
})

const lastTimestamp  = computed(() => store.latest?.timestamp ?? '---')
const lastSeen       = computed(() => store.latest?.last_seen ?? '---')
const statusClass    = computed(() => {
  const s = store.latest?.device_status
  return s === 'online' ? 'online' : s === 'error' ? 'error' : 'offline'
})
const statusText     = computed(() => ({ online: '在线', offline: '离线', error: '异常' }[statusClass.value] ?? '离线'))
const deviceStatusText = computed(() => statusText.value)

function formatVal(key) {
  const v = store.latest?.[key]
  if (v == null) return '---'
  return key === 'lux' ? Math.round(v).toString() : Number(v).toFixed(1)
}

function barWidth(item) {
  const v = store.latest?.[item.key]
  if (v == null) return 0
  const pct = ((v - item.rangeMin) / (item.rangeMax - item.rangeMin)) * 100
  return Math.max(0, Math.min(100, pct))
}

function isAlert(key) {
  return store.alerts.some(a => a.includes(
    { temp_c: '温度', hum_pct: '湿度', lux: '光照', co2_ppm: 'CO₂' }[key] ?? ''
  ))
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

onMounted(() => {
  fetchData()
  timer = setInterval(fetchData, REFRESH_INTERVAL)
})
onUnmounted(() => { clearInterval(timer) })
</script>

<style scoped>
.page-container { background: #F0F4F0; min-height: 100vh; padding-bottom: 80px; }

/* 顶部 */
.top-nav {
  background: linear-gradient(135deg, #1B5E20, #2E7D32);
  padding: 52px 20px 20px;
  display: flex; align-items: flex-end; justify-content: space-between;
}
.nav-title { display: block; font-size: 22px; font-weight: 700; color: #fff; }
.nav-sub   { display: block; font-size: 12px; color: rgba(255,255,255,0.65); margin-top: 2px; }

.status-badge {
  display: flex; align-items: center; gap: 5px;
  padding: 5px 10px; border-radius: 20px; font-size: 13px; font-weight: 600;
}
.status-badge.online  { background: rgba(76,175,80,0.25);  color: #A5D6A7; }
.status-badge.offline { background: rgba(158,158,158,0.25); color: #BDBDBD; }
.status-badge.error   { background: rgba(244,67,54,0.25);  color: #EF9A9A; }
.status-dot {
  width: 7px; height: 7px; border-radius: 50%;
  background: currentColor; animation: pulse 2s infinite;
}
@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }

/* 告警 */
.alert-banner {
  background: #FFF3E0; margin: 12px 16px 0;
  border-radius: 10px; padding: 10px 14px;
  display: flex; align-items: center; gap: 8px;
  border-left: 4px solid #FF9800;
}
.alert-icon { font-size: 16px; }
.alert-scroll { flex: 1; }
.alert-text  { font-size: 13px; color: #E65100; white-space: nowrap; }

/* 时间行 */
.time-row {
  display: flex; align-items: center; gap: 8px;
  padding: 10px 16px;
}
.time-label { font-size: 12px; color: #9E9E9E; }
.time-val   { font-size: 12px; color: #616161; flex: 1; }
.refresh-btn { font-size: 13px; color: #4CAF50; font-weight: 600; }

/* 卡片网格 */
.card-grid {
  display: grid; grid-template-columns: 1fr 1fr; gap: 12px; padding: 0 16px 12px;
}
.sensor-card {
  background: #fff; border-radius: 14px; padding: 14px;
  box-shadow: 0 1px 6px rgba(0,0,0,0.07); position: relative; overflow: hidden;
}
.card-header { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
.card-icon-wrap {
  width: 38px; height: 38px; border-radius: 10px;
  display: flex; align-items: center; justify-content: center;
}
.card-icon { font-size: 20px; }
.card-name { display: block; font-size: 13px; color: #616161; font-weight: 500; }
.card-unit { display: block; font-size: 11px; color: #BDBDBD; margin-top: 1px; }
.card-value { font-size: 28px; font-weight: 800; display: block; margin-bottom: 10px; letter-spacing: -1px; }
.card-bar {
  height: 4px; background: #F0F4F0; border-radius: 2px; overflow: hidden; margin-bottom: 5px;
}
.card-bar-fill { height: 100%; border-radius: 2px; transition: width 0.5s ease; }
.card-range {
  display: flex; justify-content: space-between; font-size: 10px; color: #BDBDBD;
}
.over-tag {
  position: absolute; top: 10px; right: 10px;
  background: #FFEBEE; color: #F44336;
  font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 8px;
}

/* 设备信息 */
.device-row {
  margin: 4px 16px 0; background: #fff; border-radius: 12px;
  padding: 14px 16px; display: flex; gap: 0;
  box-shadow: 0 1px 4px rgba(0,0,0,0.06);
}
.device-item { flex: 1; }
.device-item + .device-item { border-left: 1px solid #F0F4F0; padding-left: 16px; }
.device-label { display: block; font-size: 11px; color: #9E9E9E; margin-bottom: 4px; }
.device-val   { font-size: 13px; color: #424242; font-weight: 500; }
.device-val.online  { color: #4CAF50; }
.device-val.offline { color: #9E9E9E; }
.device-val.error   { color: #F44336; }
</style>
