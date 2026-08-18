<template>
  <view class="page-with-tab">
    <PageHeader title="数据图表" sub="趋势分析" />

    <view class="metric-tabs">
      <view
        v-for="m in metrics"
        :key="m.key"
        class="metric-tab"
        :class="{ active: activeMetric === m.key }"
        @click="switchMetric(m.key)"
      >
        <AppIcon :name="m.icon" size="32rpx" :color="activeMetric === m.key ? '#1F6B4A' : m.color" />
        <text>{{ m.label }}</text>
      </view>
    </view>

    <view class="time-tabs">
      <text
        v-for="h in hours"
        :key="h.val"
        class="time-tab"
        :class="{ active: activeHours === h.val }"
        @click="switchHours(h.val)"
      >{{ h.label }}</text>
    </view>

    <view class="chart-card">
      <view class="chart-header">
        <text class="chart-title">{{ currentMetric.label }}趋势 · {{ hoursTitle }}</text>
        <text class="chart-unit">{{ currentMetric.unit }}</text>
      </view>
      <view class="chart-body">
        <LineChart
          :data="chartData"
          :color="currentMetric.color"
          :unit="currentMetric.unit"
          :width="chartWidth"
          :height="220"
        />
        <view v-if="loading" class="chart-mask">
          <text>加载中…</text>
        </view>
      </view>
    </view>

    <view class="stats-card">
      <text class="section-title">统计摘要</text>
      <text class="section-hint">摘要为全部历史统计，趋势为所选时间范围</text>
      <view class="stats-grid">
        <view class="stat-item" v-for="s in statItems" :key="s.key">
          <text class="stat-val num" :class="{ small: String(s.val).length > 6 }" :style="{ color: currentMetric.color }">{{ s.val }}</text>
          <text class="stat-label">{{ s.label }}</text>
        </view>
      </view>
    </view>

    <view class="pie-card">
      <text class="section-title">状态占比</text>
      <view v-if="distribution.length" class="pie-bars">
        <view v-for="seg in distribution" :key="seg.label" class="pie-row">
          <text class="pie-label">{{ seg.label }}</text>
          <view class="pie-bar-bg">
            <view class="pie-bar-fill" :style="{ width: seg.pct + '%', background: seg.color }" />
          </view>
          <text class="pie-pct num">{{ seg.pct }}%</text>
        </view>
      </view>
      <EmptyState v-else text="暂无占比数据" />
      <text class="pie-legend">正常：处于阈值内；关注：接近上下限；超限：已超出阈值</text>
    </view>

    <TabBar current="chart" />
  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { api } from '../../utils/api'
import { useAppStore } from '../../store/index'
import TabBar from '../../components/TabBar.vue'
import LineChart from '../../components/LineChart.vue'
import AppIcon from '../../components/AppIcon.vue'
import PageHeader from '../../components/PageHeader.vue'
import EmptyState from '../../components/EmptyState.vue'

const store = useAppStore()
const loading = ref(false)
const trendRaw = ref([])
const statsRaw = ref(null)
const chartWidth = ref(320)

const metrics = [
  { key: 'temp_c',  label: '温度', unit: '°C',  icon: 'temp', color: '#FF6B35' },
  { key: 'hum_pct', label: '湿度', unit: '%',   icon: 'hum',  color: '#2196F3' },
  { key: 'lux',     label: '光照', unit: 'lx',  icon: 'lux',  color: '#E0A100' },
  { key: 'co2_ppm', label: 'CO₂',  unit: 'ppm', icon: 'co2',  color: '#9C27B0' },
]
const hours = [
  { val: 6,   label: '6h',  title: '近 6 小时' },
  { val: 24,  label: '24h', title: '近 24 小时' },
  { val: 72,  label: '3天', title: '近 3 天' },
  { val: 168, label: '7天', title: '近 7 天' },
]

const activeMetric = ref('temp_c')
const activeHours  = ref(24)

const currentMetric = computed(() => metrics.find(m => m.key === activeMetric.value))
const hoursTitle = computed(() => hours.find(h => h.val === activeHours.value)?.title ?? '')

const chartData = computed(() =>
  trendRaw.value.map(d => ({
    label: d.timestamp?.slice(11, 16) ?? '',
    value: +d.value,
  }))
)

const statItems = computed(() => {
  if (!statsRaw.value) {
    return [
      { key: 'max', label: '最大值', val: '---' },
      { key: 'min', label: '最小值', val: '---' },
      { key: 'avg', label: '平均值', val: '---' },
      { key: 'cnt', label: '样本数', val: '---' },
    ]
  }
  const prefix = activeMetric.value === 'temp_c' ? 'temp'
               : activeMetric.value === 'hum_pct' ? 'hum'
               : activeMetric.value === 'lux'     ? 'lux'
               : 'co2'
  const s = statsRaw.value
  const fmt = v => v == null ? '---' : (+v).toFixed(1)
  return [
    { key: 'max',  label: '最大值', val: fmt(s[`${prefix}_max`]) },
    { key: 'min',  label: '最小值', val: fmt(s[`${prefix}_min`]) },
    { key: 'avg',  label: '平均值', val: fmt(s[`${prefix}_avg`]) },
    { key: 'cnt',  label: '样本数', val: s.count ?? '---' },
  ]
})

const distribution = computed(() => {
  if (!trendRaw.value.length) return []
  const t = store.thresholds
  const vals = trendRaw.value.map(d => +d.value)
  const n = vals.length || 1
  const key = activeMetric.value

  let normal = 0, warn = 0, over = 0
  vals.forEach(v => {
    if (!t) { normal++; return }
    let bad = false
    if (key === 'temp_c'  && (v > t.temp_max || v < t.temp_min)) bad = true
    if (key === 'hum_pct' && (v > t.hum_max  || v < t.hum_min))  bad = true
    if (key === 'lux'     && (v > t.lux_max   || v < t.lux_min))  bad = true
    if (key === 'co2_ppm' && v > t.co2_max)                       bad = true

    const margin = key === 'temp_c' ? 3 : key === 'hum_pct' ? 10 : key === 'co2_ppm' ? 150 : 1000
    if (bad) over++
    else if (
      (key === 'temp_c'  && (v > t.temp_max - margin || v < t.temp_min + margin)) ||
      (key === 'hum_pct' && (v > t.hum_max  - margin || v < t.hum_min  + margin)) ||
      (key === 'co2_ppm' && v > t.co2_max   - margin)
    ) warn++
    else normal++
  })
  return [
    { label: '正常', pct: Math.round(normal / n * 100), color: '#2E8B64' },
    { label: '关注', pct: Math.round(warn / n * 100),   color: '#D97706' },
    { label: '超限', pct: Math.round(over / n * 100),   color: '#D64545' },
  ]
})

async function loadData() {
  loading.value = true
  try {
    const [trend, stats] = await Promise.all([
      api.getTrend(activeMetric.value, activeHours.value),
      api.getStats(),
    ])
    trendRaw.value = trend
    statsRaw.value = stats
  } catch (e) {
    uni.showToast({ title: e.message || '加载失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

function switchMetric(key) { activeMetric.value = key; loadData() }
function switchHours(h)    { activeHours.value  = h;   loadData() }

onMounted(async () => {
  const r = uni.getSystemInfoSync()
  chartWidth.value = r.windowWidth - uni.upx2px(32 + 28) * 2
  if (!store.thresholds) {
    try { store.setThresholds(await api.getThresholds()) } catch (_) {}
  }
  loadData()
})
</script>

<style lang="scss" scoped>
.metric-tabs {
  display: flex;
  margin: 24rpx $page-pad-x 0;
  background: $card;
  border-radius: $radius-md;
  padding: 8rpx;
  box-shadow: $shadow-sm;
}
.metric-tab {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6rpx;
  padding: 14rpx 0;
  border-radius: 18rpx;
  font-size: 22rpx;
  color: $text-mid;
  font-weight: 500;
}
.metric-tab.active {
  background: $primary-soft;
  color: $primary;
  font-weight: 700;
  box-shadow: inset 0 0 0 2rpx $primary;
}

.time-tabs {
  display: flex;
  gap: 12rpx;
  padding: 20rpx $page-pad-x 0;
}
.time-tab {
  flex: 1;
  text-align: center;
  padding: 12rpx 0;
  border-radius: 999rpx;
  font-size: 24rpx;
  color: $text-light;
  background: $card;
  box-shadow: $shadow-sm;
}
.time-tab.active {
  background: $primary;
  color: #fff;
  font-weight: 700;
}

.chart-card {
  margin: 20rpx $page-pad-x 0;
  background: $card;
  border-radius: $radius-md;
  padding: 28rpx;
  box-shadow: $shadow-sm;
}
.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16rpx;
}
.chart-title { font-size: 28rpx; font-weight: 700; color: $text-dark; }
.chart-unit  { font-size: 22rpx; color: $text-light; }
.chart-body  { position: relative; min-height: 220px; }
.chart-mask {
  position: absolute;
  inset: 0;
  background: rgba(255, 255, 255, 0.62);
  display: flex;
  align-items: center;
  justify-content: center;
  color: $text-light;
  font-size: 26rpx;
}

.stats-card, .pie-card {
  margin: 20rpx $page-pad-x 0;
  background: $card;
  border-radius: $radius-md;
  padding: 28rpx;
  box-shadow: $shadow-sm;
}
.section-title { display: block; font-size: 28rpx; font-weight: 700; color: $text-dark; }
.section-hint  { display: block; font-size: 20rpx; color: $text-light; margin: 8rpx 0 20rpx; }
.stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12rpx; }
.stat-item {
  text-align: center;
  background: $bg;
  border-radius: $radius-sm;
  padding: 16rpx 4rpx;
}
.stat-val   { display: block; font-size: 32rpx; font-weight: 800; }
.stat-val.small { font-size: 24rpx; }
.stat-label { display: block; font-size: 20rpx; color: $text-light; margin-top: 6rpx; }

.pie-bars { display: flex; flex-direction: column; gap: 20rpx; margin-top: 20rpx; }
.pie-row  { display: flex; align-items: center; gap: 16rpx; }
.pie-label { font-size: 24rpx; color: $text-mid; width: 56rpx; text-align: right; }
.pie-bar-bg { flex: 1; height: 20rpx; background: #EEECE3; border-radius: 999rpx; overflow: hidden; }
.pie-bar-fill { height: 100%; border-radius: 999rpx; transition: width 0.6s ease; }
.pie-pct { font-size: 22rpx; color: $text-light; width: 72rpx; }
.pie-legend { display: block; margin-top: 20rpx; font-size: 20rpx; color: $text-light; line-height: 1.5; }
</style>
