<template>
  <view class="page-with-tab">
    <PageHeader title="变化趋势" />

    <view class="sheet">
      <view class="metric-tabs">
        <view
          v-for="m in METRICS"
          :key="m.key"
          class="metric-tab"
          :class="{ active: metric.key === m.key }"
          :style="{ background: metric.key === m.key ? m.tile : '' }"
          @click="switchMetric(m)"
        >
          <AppIcon :name="m.icon" size="40rpx" :color="m.color" />
          <text>{{ m.label }}</text>
        </view>
      </view>

      <view class="board">
        <view class="panel">
          <view class="chart-head">
            <view class="latest">
              <text class="latest-val num">{{ lastPoint ? formatMetric(metric.key, lastPoint.value) : '--' }}</text>
              <text class="latest-unit num">{{ metric.unit }}</text>
            </view>
            <text class="chart-hint">{{ hint }}</text>
          </view>

          <view class="chart-body">
            <view v-if="!trend.length && !loading" class="chart-empty">
              <text>{{ error || '该时间段内暂无数据' }}</text>
              <view v-if="error" class="retry" @click="loadData">重新加载</view>
            </view>
            <LineChart
              v-else-if="trend.length"
              :data="trend"
              :color="metric.dark"
              :unit="metric.unit"
              :limits="limits"
            />
            <view v-if="loading" class="chart-mask"><text>加载中…</text></view>
          </view>

          <view class="segmented">
            <view
              v-for="h in HOURS"
              :key="h.val"
              class="segment"
              :class="{ active: hours === h.val }"
              @click="switchHours(h.val)"
            >{{ h.label }}</view>
          </view>
        </view>

        <view class="side">
          <view v-if="stats" class="stats">
            <view v-for="s in statItems" :key="s.label" class="stat">
              <text class="stat-label">{{ s.label }}</text>
              <text class="stat-val num">{{ s.val }}</text>
            </view>
          </view>

          <view v-if="distribution" class="card">
            <text class="card-title">状态占比</text>
            <view class="dist-bar">
              <view
                v-for="d in distribution.filter(x => x.count)"
                :key="d.key"
                class="dist-seg"
                :style="{ flexGrow: d.count, background: d.color }"
              />
            </view>
            <view class="dist-legend">
              <view v-for="d in distribution" :key="d.key" class="dist-item">
                <view class="dist-dot" :style="{ background: d.color }" />
                <text class="dist-label">{{ d.label }}</text>
                <text class="dist-pct num">{{ d.pct }}</text>
              </view>
            </view>
            <text class="dist-note">关注：仍在阈值内，但已接近上限或下限</text>
          </view>
        </view>
      </view>
    </view>

    <TabBar current="chart" />
  </view>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { api } from '../../utils/api'
import { useAppStore } from '../../store/index'
import { formatMetric } from '../../utils/format'
import { LEVELS, METRICS, metricLevel, thresholdOf } from '../../utils/metrics'
import TabBar from '../../components/TabBar.vue'
import LineChart from '../../components/LineChart.vue'
import AppIcon from '../../components/AppIcon.vue'
import PageHeader from '../../components/PageHeader.vue'

const HOURS = [
  { val: 6,   label: '6 小时' },
  { val: 24,  label: '24 小时' },
  { val: 72,  label: '3 天' },
  { val: 168, label: '7 天' },
]

const store   = useAppStore()
const metric  = ref(METRICS[0])
const hours   = ref(24)
const loading = ref(false)
const error   = ref('')
const trend   = ref([])
const stats   = ref(null)
let requestId = 0

const lastPoint = computed(() => trend.value[trend.value.length - 1])

const hint = computed(() => {
  if (lastPoint.value) return '最新采集值'
  if (loading.value) return '加载中…'
  return error.value ? '加载失败' : '暂无数据'
})

const limits = computed(() => {
  const { min, max } = thresholdOf(metric.value, store.thresholds)
  return [{ label: '上限', value: max }, { label: '下限', value: min }].filter(l => l.value != null)
})

const statItems = computed(() => {
  const { key, stat } = metric.value
  return [
    { label: '最高',   val: formatMetric(key, stats.value[`${stat}_max`]) },
    { label: '最低',   val: formatMetric(key, stats.value[`${stat}_min`]) },
    { label: '平均',   val: formatMetric(key, stats.value[`${stat}_avg`]) },
    { label: '样本数', val: stats.value.count },
  ]
})

const distribution = computed(() => {
  const levels = trend.value
    .map(d => metricLevel(metric.value, d.value, store.thresholds))
    .filter(Boolean)
  if (!levels.length) return null
  const count = k => levels.filter(l => l === k).length
  const pct = n => {
    const p = Math.round((n / levels.length) * 100)
    if (n && !p) return '<1%'
    if (n < levels.length && p === 100) return '>99%'
    return `${p}%`
  }
  return Object.keys(LEVELS).map(key => ({ key, ...LEVELS[key], count: count(key), pct: pct(count(key)) }))
})

async function loadData() {
  const id = ++requestId          // 快速切换时只采用最后一次请求的结果
  loading.value = true
  error.value = ''
  try {
    const rows = await api.getTrend(metric.value.key, hours.value)
    // 统计范围从趋势的第一条开始，和图表保持一致
    const summary = rows.length ? await api.getStats(rows[0].timestamp) : null
    if (id !== requestId) return
    trend.value = rows
    stats.value = summary
  } catch (e) {
    if (id !== requestId) return
    clearData()
    error.value = e.message || '加载失败'
  } finally {
    if (id === requestId) loading.value = false
  }
}

function clearData() {
  trend.value = []
  stats.value = null
}

function switchMetric(m) {
  if (m.key === metric.value.key) return
  metric.value = m
  clearData()                     // 不把上一个指标的曲线留在新标题下
  loadData()
}

function switchHours(h) {
  if (h === hours.value) return
  hours.value = h
  loadData()
}

onMounted(async () => {
  loadData()
  if (!store.thresholds) {
    try { store.setThresholds(await api.getThresholds()) } catch (_) {}
  }
})
</script>

<style lang="scss" scoped>
.metric-tabs { display: flex; gap: 14rpx; padding: 24rpx $page-pad-x 0; }
.metric-tab {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8rpx;
  padding: 20rpx 0 18rpx;
  border-radius: 30rpx;
  background: $card;
  font-size: 25rpx;
  color: $text-mid;
}
.metric-tab.active { color: $text-dark; font-weight: 700; }

.panel { padding: 32rpx 28rpx 24rpx; }
.chart-head { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 16rpx; }
.latest { display: flex; align-items: baseline; gap: 10rpx; }
.latest-val  { font-size: 92rpx; font-weight: 600; line-height: 1; letter-spacing: -2rpx; }
.latest-unit { font-size: 34rpx; font-weight: 500; color: $panel-text; }
.chart-hint { font-size: 25rpx; color: $panel-text; }

.chart-body { position: relative; height: 222px; }
.chart-mask, .chart-empty {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 24rpx;
  font-size: 27rpx;
  color: $panel-text;
}
.chart-mask { background: rgba(18, 41, 31, 0.72); }
.retry { padding: 16rpx 36rpx; border-radius: 999rpx; background: $wheat; color: $panel; font-weight: 700; }

.segmented { display: flex; margin-top: 16rpx; padding: 8rpx; border-radius: 30rpx; background: rgba(255, 255, 255, 0.08); }
.segment { flex: 1; padding: 14rpx 0; text-align: center; border-radius: 24rpx; font-size: 25rpx; color: $panel-text; }
.segment.active { background: $wheat; color: $panel; font-weight: 700; }

.stats { display: flex; gap: 14rpx; padding: 20rpx $page-pad-x 0; }
.stat { flex: 1; min-width: 0; padding: 20rpx 0 18rpx 22rpx; border-radius: 30rpx; background: $card; }
.stat-label { display: block; font-size: 23rpx; color: $text-light; }
.stat-val { display: block; margin-top: 4rpx; font-size: 42rpx; font-weight: 600; line-height: 1.1; color: $text-dark; }

.dist-bar { display: flex; gap: 4rpx; height: 28rpx; margin: 24rpx 0 22rpx; border-radius: 14rpx; overflow: hidden; }
.dist-seg { flex: 0 1 0; min-width: 6rpx; }
.dist-legend { display: flex; justify-content: space-between; }
.dist-item { display: flex; align-items: center; gap: 10rpx; }
.dist-dot { width: 18rpx; height: 18rpx; border-radius: 50%; }
.dist-label { font-size: 25rpx; color: $text-mid; }
.dist-pct { font-size: 34rpx; font-weight: 600; color: $text-dark; }
.dist-note { display: block; margin-top: 16rpx; font-size: 23rpx; color: $text-light; }

@include wide {
  .metric-tabs { gap: 14px; padding-top: 20px; }
  .metric-tab { flex-direction: row; justify-content: center; gap: 10px; height: 60px; padding: 0; border-radius: 20px; font-size: 18px; }
  .metric-tab:not(.active):hover { background: #F8FBF6; }
  .panel { margin-top: 18px; padding: 24px 28px; }
  .latest-val  { font-size: 68px; }
  .latest-unit { font-size: 24px; }
  .chart-hint  { font-size: 16px; }
  .chart-body { height: clamp(260px, calc(100vh - 506px), 620px); }
  .segmented { max-width: 460px; margin: 16px auto 0; border-radius: 18px; }
  .segment { padding: 9px 0; border-radius: 14px; font-size: 16px; }
  .stats { gap: 14px; padding-top: 18px; }
  .stat { padding: 16px 18px; border-radius: 22px; }
  .stat-label { font-size: 15px; }
  .stat-val { font-size: 32px; }
  .card { margin-top: 18px; }
  .dist-item { gap: 6px; }
  .dist-dot { width: 10px; height: 10px; }
  .dist-label { font-size: 15px; }
  .dist-pct { font-size: 20px; }
}
@include xwide {
  .board { display: grid; grid-template-columns: minmax(0, 1fr) 360px; }
  .board .panel { margin-right: 0; }
  .side { display: flex; flex-direction: column; }
  .stats { flex: 1; display: grid; grid-template-columns: 1fr 1fr; }
  .stat { display: flex; flex-direction: column; justify-content: center; }
  .stat-val { font-size: 42px; }
}
</style>
