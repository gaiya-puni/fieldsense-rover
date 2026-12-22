<template>
  <view class="page-with-tab">
    <PageHeader title="巡检记录" />

    <view class="sheet">
      <view class="card">
        <view class="filter-row">
          <picker class="date-col" mode="date" :value="startDate" :end="endDate" @change="startDate = $event.detail.value">
            <view class="date-picker">
              <AppIcon name="calendar" size="32rpx" color="#6C7B71" />
              <text class="date-val num" :class="{ placeholder: !startDate }">{{ startDate || '开始日期' }}</text>
            </view>
          </picker>
          <text class="date-sep">至</text>
          <picker class="date-col" mode="date" :value="endDate" :start="startDate" @change="endDate = $event.detail.value">
            <view class="date-picker">
              <AppIcon name="calendar" size="32rpx" color="#6C7B71" />
              <text class="date-val num" :class="{ placeholder: !endDate }">{{ endDate || '结束日期' }}</text>
            </view>
          </picker>
        </view>
        <view class="filter-actions">
          <button class="btn-query" @click="search">查询</button>
          <button class="btn-ghost" @click="resetFilter">重置</button>
          <button class="btn-ghost" @click="exportCSV">
            <AppIcon name="download" size="30rpx" color="#1F6B4A" />
            <text>导出</text>
          </button>
        </view>
      </view>

      <view v-if="list.length" class="summary num">共 {{ total }} 条，已加载 {{ list.length }} 条</view>

      <view v-if="loading && !list.length" class="list-hint">加载中…</view>
      <EmptyState v-else-if="!list.length && error" :text="error" action="重新加载" @action="loadFirst" />
      <EmptyState v-else-if="!list.length" text="该时间范围内暂无巡检记录" />

      <view v-for="group in groups" :key="group.date" class="group">
        <text class="group-date">{{ group.title }}</text>
        <view class="trail">
          <view class="track" />
          <view v-for="item in group.items" :key="item.id" class="record">
            <view class="node" :class="{ over: item.overCount, off: item.device_status !== 'online' }" />
            <view class="rec-card" :class="{ over: item.overCount }">
              <view class="rec-top">
                <text class="rec-time num">{{ item.time }}</text>
                <text v-if="item.device_status !== 'online'" class="tag off">
                  {{ item.device_status === 'error' ? '设备异常' : '设备离线' }}
                </text>
                <text v-if="item.overCount" class="tag over">{{ item.overCount }} 项超限</text>
              </view>
              <view class="rec-metrics">
                <view v-for="c in item.cells" :key="c.key" class="cell" :class="{ over: c.over }">
                  <view class="cell-val num">{{ c.value }}<text class="cell-unit">{{ c.unit }}</text></view>
                  <view class="cell-name">
                    <AppIcon :name="c.icon" size="24rpx" :color="c.color" />
                    <text>{{ c.label }}</text>
                  </view>
                </view>
              </view>
            </view>
          </view>
        </view>
      </view>

      <view v-if="list.length" class="list-hint">
        <text v-if="loading">加载中…</text>
        <text v-else-if="list.length >= total">已全部加载</text>
        <text v-else @click="loadMore">上滑或点击加载更多</text>
      </view>
    </view>

    <TabBar current="records" />
  </view>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { onPullDownRefresh, onReachBottom } from '@dcloudio/uni-app'
import { api } from '../../utils/api'
import { useAppStore } from '../../store/index'
import { formatMetric, parseTs } from '../../utils/format'
import { METRICS, metricLevel } from '../../utils/metrics'
import TabBar from '../../components/TabBar.vue'
import AppIcon from '../../components/AppIcon.vue'
import PageHeader from '../../components/PageHeader.vue'
import EmptyState from '../../components/EmptyState.vue'

const PAGE_SIZE = 20
const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

const store     = useAppStore()
const list      = ref([])
const total     = ref(0)
const loading   = ref(false)
const error     = ref('')
const startDate = ref('')
const endDate   = ref('')
let page = 1
let requestId = 0
let query = {}        // 当前列表使用的查询条件，翻页时沿用

const groups = computed(() => {
  const result = []
  list.value.forEach(row => {
    const date = String(row.timestamp).slice(0, 10)
    let group = result[result.length - 1]
    if (!group || group.date !== date) {
      const d = parseTs(row.timestamp)
      group = { date, title: d ? `${d.getMonth() + 1}月${d.getDate()}日 ${WEEK[d.getDay()]}` : date, items: [] }
      result.push(group)
    }
    const cells = METRICS.map(m => ({
      key: m.key, label: m.label, icon: m.icon, color: m.color, unit: m.unit,
      value: formatMetric(m.key, row[m.key]),
      over: metricLevel(m, row[m.key], store.thresholds) === 'over',
    }))
    group.items.push({
      id: row.id,
      time: String(row.timestamp).slice(11, 19),
      device_status: row.device_status,
      cells,
      overCount: cells.filter(c => c.over).length,
    })
  })
  return result
})

function filterRange() {
  return {
    start: startDate.value ? startDate.value + ' 00:00:00' : undefined,
    end:   endDate.value   ? endDate.value   + ' 23:59:59' : undefined,
  }
}

async function loadFirst() {
  const id = ++requestId
  loading.value = true
  error.value = ''
  query = filterRange()
  try {
    const res = await api.getHistory({ ...query, page: 1, page_size: PAGE_SIZE })
    if (id !== requestId) return
    list.value = res.data || []
    total.value = res.total || 0
    page = 1
    // 翻页期间会不断有新数据写入，后续页固定查到第一页最新一条为止，避免错位重复。
    if (list.value.length) query.end = list.value[0].timestamp
  } catch (e) {
    if (id !== requestId) return
    list.value = []
    total.value = 0
    error.value = e.message || '加载失败'
  } finally {
    if (id === requestId) loading.value = false
  }
}

async function loadMore() {
  if (loading.value || list.value.length >= total.value) return
  const id = ++requestId
  loading.value = true
  try {
    const res = await api.getHistory({ ...query, page: page + 1, page_size: PAGE_SIZE })
    if (id !== requestId) return
    const seen = new Set(list.value.map(r => r.id))
    list.value = list.value.concat((res.data || []).filter(r => !seen.has(r.id)))
    total.value = res.total || 0
    page += 1
  } catch (e) {
    if (id === requestId) uni.showToast({ title: e.message || '加载失败', icon: 'none' })
  } finally {
    if (id === requestId) loading.value = false
  }
}

function validRange() {
  if (startDate.value && endDate.value && startDate.value > endDate.value) {
    uni.showToast({ title: '开始日期不能晚于结束日期', icon: 'none' })
    return false
  }
  return true
}

function search() {
  if (validRange()) loadFirst()
}

function resetFilter() {
  startDate.value = ''
  endDate.value   = ''
  loadFirst()
}

function exportCSV() {
  if (!validRange()) return
  const { start, end } = filterRange()
  const url = api.getExportUrl(start, end)
  // #ifdef H5
  window.open(url)
  // #endif
  // #ifdef APP-PLUS
  plus.runtime.openURL(url)
  // #endif
  uni.showToast({ title: '已开始导出', icon: 'none' })
}

onPullDownRefresh(async () => {
  await loadFirst()
  uni.stopPullDownRefresh()
})
onReachBottom(loadMore)

onMounted(async () => {
  loadFirst()
  if (!store.thresholds) {
    try { store.setThresholds(await api.getThresholds()) } catch (_) {}
  }
})
</script>

<style lang="scss" scoped>
.filter-row { display: flex; align-items: center; gap: 12rpx; margin-bottom: 20rpx; }
.date-col { flex: 1; min-width: 0; }
.date-picker {
  display: flex;
  align-items: center;
  gap: 12rpx;
  height: 76rpx;
  padding: 0 20rpx;
  border-radius: $radius-sm;
  border: 2rpx solid $divider;
  background: $fill;
}
.date-val { font-size: 26rpx; color: $text-dark; }
.date-val.placeholder { color: $text-light; }
.date-sep { font-size: 24rpx; color: $text-light; }
.filter-actions { display: flex; gap: 16rpx; }
.btn-query, .btn-ghost {
  height: 76rpx;
  border-radius: $radius-sm;
  font-size: 28rpx;
  font-weight: 600;
}
.btn-query { flex: 1.4; background: $panel; color: #fff; }
.btn-ghost { flex: 1; background: $primary-soft; color: $primary; }
.btn-query:active, .btn-ghost:active { opacity: 0.85; }

.summary { padding: 28rpx $page-pad-x 0; font-size: 24rpx; color: $text-light; }
.list-hint { padding: 32rpx 0 8rpx; text-align: center; font-size: 24rpx; color: $text-light; }

.group { padding: 24rpx $page-pad-x 0; }
.group-date { display: block; margin-bottom: 18rpx; font-size: 34rpx; font-weight: 800; color: $text-dark; }

/* 时间轴画成小车的两道车辙 */
.trail { position: relative; padding-left: 68rpx; display: flex; flex-direction: column; gap: 16rpx; }
.track {
  position: absolute;
  left: 8rpx;
  top: 0;
  bottom: 0;
  width: 32rpx;
  background:
    repeating-linear-gradient(180deg, #C5CDB9 0, #C5CDB9 8rpx, transparent 8rpx, transparent 16rpx) left / 10rpx 100% no-repeat,
    repeating-linear-gradient(180deg, #C5CDB9 0, #C5CDB9 8rpx, transparent 8rpx, transparent 16rpx) right / 10rpx 100% no-repeat;
}
.record { position: relative; }
.node {
  position: absolute;
  left: -58rpx;
  top: 32rpx;
  width: 28rpx;
  height: 28rpx;
  border-radius: 50%;
  background: $primary-light;
  border: 6rpx solid $bg;
  box-sizing: content-box;
  margin: -6rpx 0 0 -4rpx;
}
.node.off  { background: #9AA69E; }
.node.over { background: $color-error; }

.rec-card { padding: 24rpx 26rpx; border-radius: 32rpx; background: $card; }
.rec-card.over { background: #FBE7E4; }
.rec-top { display: flex; align-items: center; gap: 12rpx; margin-bottom: 14rpx; }
.rec-time { flex: 1; font-size: 30rpx; font-weight: 500; color: $text-mid; }
.tag { padding: 4rpx 16rpx; border-radius: 999rpx; font-size: 21rpx; font-weight: 700; }
.tag.over { background: $color-error; color: #fff; }
.tag.off  { background: $bg; color: $text-mid; }

.rec-metrics { display: flex; gap: 8rpx; }
.cell { flex: 1; min-width: 0; }
.cell-val { font-size: 40rpx; font-weight: 600; line-height: 1.1; color: $text-dark; white-space: nowrap; }
.cell-unit { margin-left: 2rpx; font-size: 21rpx; font-weight: 500; color: $text-light; }
.cell-name { display: flex; align-items: center; gap: 4rpx; margin-top: 6rpx; font-size: 21rpx; color: $text-light; }
.cell.over .cell-val { color: $color-error; }

@include wide {
  .card { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px 24px; margin-top: 20px; padding: 18px 20px; }
  .filter-row { flex: 1 1 340px; max-width: 480px; gap: 12px; margin: 0; }
  .filter-actions { flex: 0 1 380px; gap: 12px; }
  .date-picker, .btn-query, .btn-ghost { height: 46px; border-radius: 14px; font-size: 16px; }
  .date-val, .date-sep { font-size: 16px; }
  .btn-ghost:hover { background: #D9EADF; }

  .summary { padding-top: 18px; font-size: 15px; }
  .group { padding-top: 16px; }
  .group-date { margin-bottom: 14px; font-size: 22px; }
  .trail { gap: 8px; }
  .rec-card { display: flex; align-items: center; gap: 20px; min-height: 62px; padding: 8px 24px; border-radius: 20px; }
  .node { top: 50%; margin-top: -12px; }
  .rec-top { flex: 0 0 210px; margin: 0; }
  .rec-time { flex: none; margin-right: 6px; font-size: 19px; }
  .tag { font-size: 13px; padding: 2px 10px; }
  .rec-metrics { flex: 1; }
  .cell { display: flex; flex-direction: row-reverse; align-items: center; justify-content: flex-end; gap: 12px; }
  .cell-val { font-size: 24px; }
  .cell-unit { margin-left: 3px; font-size: 14px; }
  .cell-name { margin: 0; gap: 6px; font-size: 14px; }
}
@media (min-width: 768px) and (max-width: 1080px) {
  .rec-top { flex-basis: 130px; flex-wrap: wrap; }
  .cell-name uni-text, .cell-name text { display: none; }
}
</style>
