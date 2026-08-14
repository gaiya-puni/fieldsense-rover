<template>
  <view class="page-container">
    <!-- 顶部 -->
    <view class="top-nav">
      <text class="nav-title">数据图表</text>
      <text class="nav-sub">趋势分析</text>
    </view>

    <!-- 指标切换 -->
    <view class="metric-tabs">
      <view
        v-for="m in metrics" :key="m.key"
        class="metric-tab"
        :class="{ active: activeMetric === m.key }"
        :style="activeMetric === m.key ? { background: m.color, color: '#fff' } : {}"
        @click="switchMetric(m.key)"
      >
        <text>{{ m.icon }} {{ m.label }}</text>
      </view>
    </view>

    <!-- 时间范围 -->
    <view class="time-tabs">
      <text
        v-for="h in hours" :key="h.val"
        class="time-tab"
        :class="{ active: activeHours === h.val }"
        @click="switchHours(h.val)"
      >{{ h.label }}</text>
    </view>

    <!-- 趋势折线图 -->
    <view class="chart-card">
      <view class="chart-header">
        <text class="chart-title">{{ currentMetric.label }} 趋势</text>
        <text class="chart-unit">{{ currentMetric.unit }}</text>
      </view>
      <view v-if="loading" class="chart-loading"><text>加载中…</text></view>
      <LineChart
        v-else
        :data="chartData"
        :color="currentMetric.color"
        :unit="currentMetric.unit"
        :width="chartWidth"
        :height="220"
      />
    </view>

    <!-- 统计汇总 -->
    <view class="stats-card">
      <text class="section-title">统计摘要</text>
      <view class="stats-grid">
        <view class="stat-item" v-for="s in statItems" :key="s.key">
          <text class="stat-val" :style="{ color: currentMetric.color }">{{ s.val }}</text>
          <text class="stat-label">{{ s.label }}</text>
        </view>
      </view>
    </view>

    <!-- 状态占比 -->
    <view class="pie-card">
      <text class="section-title">数值分布</text>
      <view class="pie-bars">
        <view v-for="seg in distribution" :key="seg.label" class="pie-row">
          <text class="pie-label">{{ seg.label }}</text>
          <view class="pie-bar-bg">
            <view class="pie-bar-fill" :style="{ width: seg.pct + '%', background: seg.color }" />
          </view>
          <text class="pie-pct">{{ seg.pct }}%</text>
        </view>
      </view>
    </view>

    <TabBar current="chart" />
  </view>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { api } from '../../utils/api'
import { useAppStore } from '../../store/index'
import TabBar from '../../components/TabBar.vue'
import LineChart from '../../components/LineChart.vue'

const store   = useAppStore()
const loading = ref(false)
const trendRaw = ref([])
const statsRaw = ref(null)
const chartWidth = ref(320)

const metrics = [
  { key: 'temp_c',  label: '温度', unit: '°C',  icon: '🌡', color: '#FF6B35' },
  { key: 'hum_pct', label: '湿度', unit: '%',   icon: '💧', color: '#2196F3' },
  { key: 'lux',     label: '光照', unit: 'lx',  icon: '☀', color: '#FFC107' },
  { key: 'co2_ppm', label: 'CO₂',  unit: 'ppm', icon: '🍃', color: '#9C27B0' },
]
const hours = [
  { val: 6,   label: '6h'  },
  { val: 24,  label: '24h' },
  { val: 72,  label: '3天' },
  { val: 168, label: '7天' },
]

const activeMetric = ref('temp_c')
const activeHours  = ref(24)

const currentMetric = computed(() => metrics.find(m => m.key === activeMetric.value))

const chartData = computed(() =>
  trendRaw.value.map(d => ({
    label: d.timestamp?.slice(11, 16) ?? '',   // HH:MM
    value: +d.value,
  }))
)

const statItems = computed(() => {
  if (!statsRaw.value) return []
  const k = activeMetric.value.replace('_ppm','').replace('_pct','').replace('_c','')
  const base = activeMetric.value.replace(/_c$|_pct$|_ppm$/, '')
  // statsRaw keys: temp_min, temp_max, temp_avg, hum_min, ...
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
    { label: '正常', pct: Math.round(normal/n*100), color: '#4CAF50' },
    { label: '关注', pct: Math.round(warn/n*100),   color: '#FF9800' },
    { label: '超限', pct: Math.round(over/n*100),   color: '#F44336' },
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

onMounted(() => {
  // 估算画布宽度
  uni.getSystemInfo({ success: r => { chartWidth.value = r.windowWidth - 32 } })
  loadData()
})
</script>

<style scoped>
.page-container { background: #F0F4F0; min-height: 100vh; padding-bottom: 80px; }

.top-nav {
  background: linear-gradient(135deg, #1B5E20, #2E7D32);
  padding: 52px 20px 18px;
}
.nav-title { display: block; font-size: 22px; font-weight: 700; color: #fff; }
.nav-sub   { display: block; font-size: 12px; color: rgba(255,255,255,0.65); margin-top: 3px; }

/* 指标 tabs */
.metric-tabs {
  display: flex; gap: 8px; padding: 14px 16px 0; overflow-x: auto;
}
.metric-tab {
  flex-shrink: 0; padding: 7px 14px; border-radius: 20px;
  background: #fff; font-size: 13px; color: #616161;
  box-shadow: 0 1px 4px rgba(0,0,0,0.08); font-weight: 500;
  transition: all 0.2s;
}
.metric-tab.active { font-weight: 700; }

/* 时间 tabs */
.time-tabs {
  display: flex; gap: 6px; padding: 10px 16px 0;
}
.time-tab {
  flex: 1; text-align: center; padding: 6px 0; border-radius: 8px;
  font-size: 13px; color: #9E9E9E; background: #fff;
  box-shadow: 0 1px 3px rgba(0,0,0,0.07);
}
.time-tab.active { background: #E8F5E9; color: #2E7D32; font-weight: 700; }

/* 图表卡片 */
.chart-card {
  margin: 12px 16px 0; background: #fff; border-radius: 14px;
  padding: 14px; box-shadow: 0 1px 6px rgba(0,0,0,0.07);
}
.chart-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
.chart-title  { font-size: 15px; font-weight: 700; color: #1B2E1B; }
.chart-unit   { font-size: 12px; color: #9E9E9E; }
.chart-loading{ height: 220px; display: flex; align-items: center; justify-content: center; color: #9E9E9E; }

/* 统计 */
.stats-card {
  margin: 12px 16px 0; background: #fff; border-radius: 14px;
  padding: 14px; box-shadow: 0 1px 6px rgba(0,0,0,0.07);
}
.section-title { display: block; font-size: 15px; font-weight: 700; color: #1B2E1B; margin-bottom: 12px; }
.stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
.stat-item  { text-align: center; }
.stat-val   { display: block; font-size: 20px; font-weight: 800; }
.stat-label { display: block; font-size: 11px; color: #9E9E9E; margin-top: 3px; }

/* 分布 */
.pie-card {
  margin: 12px 16px 0; background: #fff; border-radius: 14px;
  padding: 14px; box-shadow: 0 1px 6px rgba(0,0,0,0.07);
}
.pie-bars { display: flex; flex-direction: column; gap: 10px; }
.pie-row  { display: flex; align-items: center; gap: 10px; }
.pie-label { font-size: 13px; color: #616161; width: 28px; text-align: right; }
.pie-bar-bg { flex: 1; height: 10px; background: #F5F5F5; border-radius: 5px; overflow: hidden; }
.pie-bar-fill { height: 100%; border-radius: 5px; transition: width 0.6s ease; }
.pie-pct { font-size: 12px; color: #9E9E9E; width: 36px; }
</style>
