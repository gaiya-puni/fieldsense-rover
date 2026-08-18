<template>
  <view class="page-with-tab">
    <PageHeader title="历史记录" sub="数据追溯" />

    <view class="filter-card">
      <view class="filter-row">
        <view class="date-col">
          <picker mode="date" :value="startDate" @change="onStartChange">
            <view class="date-picker">
              <AppIcon name="calendar" size="32rpx" color="#8A968A" />
              <text class="date-val" :class="{ placeholder: !startDate }">{{ startDate || '开始日期' }}</text>
            </view>
          </picker>
        </view>
        <text class="date-sep">至</text>
        <view class="date-col">
          <picker mode="date" :value="endDate" @change="onEndChange">
            <view class="date-picker">
              <AppIcon name="calendar" size="32rpx" color="#8A968A" />
              <text class="date-val" :class="{ placeholder: !endDate }">{{ endDate || '结束日期' }}</text>
            </view>
          </picker>
        </view>
      </view>
      <view class="filter-actions">
        <button class="btn-query" @click="loadData(1, false)">查询</button>
        <button class="btn-ghost" @click="resetFilter">重置</button>
        <button class="btn-ghost" @click="exportCSV">
          <AppIcon name="download" size="28rpx" color="#1F6B4A" />
          <text>导出</text>
        </button>
      </view>
    </view>

    <view class="summary-row">
      <text class="summary-total">共 {{ total }} 条 · 已加载 {{ list.length }}</text>
    </view>

    <view v-if="loading && !list.length" class="list-loading"><text>加载中…</text></view>
    <EmptyState v-else-if="!loading && list.length === 0" text="该时间范围内暂无巡检记录" />
    <view v-else class="record-list">
      <view
        v-for="item in list"
        :key="item.id"
        class="record-card"
        :class="{ over: isOver(item), [item.device_status]: true }"
      >
        <view class="rec-top">
          <text class="rec-time">{{ item.timestamp }}</text>
          <view class="rec-status" :class="item.device_status">
            {{ statusLabel(item.device_status) }}
          </view>
        </view>
        <view class="rec-metrics">
          <view class="rec-metric">
            <AppIcon name="temp" size="28rpx" color="#FF6B35" />
            <text class="rm-val temp num">{{ formatCell('temp_c', item.temp_c) }}°C</text>
          </view>
          <view class="rec-metric">
            <AppIcon name="hum" size="28rpx" color="#2196F3" />
            <text class="rm-val hum num">{{ formatCell('hum_pct', item.hum_pct) }}%</text>
          </view>
          <view class="rec-metric">
            <AppIcon name="lux" size="28rpx" color="#E0A100" />
            <text class="rm-val lux num">{{ formatCell('lux', item.lux) }}lx</text>
          </view>
          <view class="rec-metric">
            <AppIcon name="co2" size="28rpx" color="#9C27B0" />
            <text class="rm-val co2 num">{{ formatCell('co2_ppm', item.co2_ppm) }}ppm</text>
          </view>
        </view>
      </view>
    </view>

    <view v-if="loading && list.length" class="load-more"><text>加载中…</text></view>
    <view v-else-if="list.length && list.length >= total" class="load-more"><text>已全部加载</text></view>

    <TabBar current="records" />
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { onPullDownRefresh, onReachBottom } from '@dcloudio/uni-app'
import { api } from '../../utils/api'
import { useAppStore } from '../../store/index'
import { formatMetric } from '../../utils/format'
import TabBar from '../../components/TabBar.vue'
import AppIcon from '../../components/AppIcon.vue'
import PageHeader from '../../components/PageHeader.vue'
import EmptyState from '../../components/EmptyState.vue'

const store     = useAppStore()
const list      = ref([])
const total     = ref(0)
const page      = ref(1)
const PAGE_SIZE = 20
const loading   = ref(false)
const startDate = ref('')
const endDate   = ref('')

function statusLabel(s) {
  return { online: '在线', offline: '离线', error: '异常' }[s] ?? s
}

function formatCell(key, v) {
  return formatMetric(key, v)
}

function isOver(item) {
  const t = store.thresholds
  if (!t || !item) return false
  return (
    item.temp_c > t.temp_max || item.temp_c < t.temp_min ||
    item.hum_pct > t.hum_max || item.hum_pct < t.hum_min ||
    item.lux > t.lux_max || item.lux < t.lux_min ||
    item.co2_ppm > t.co2_max
  )
}

function onStartChange(e) { startDate.value = e.detail.value }
function onEndChange(e)   { endDate.value = e.detail.value }

async function loadData(p = 1, append = false) {
  if (loading.value) return
  loading.value = true
  page.value = p
  try {
    const params = { page: p, page_size: PAGE_SIZE }
    if (startDate.value) params.start = startDate.value + ' 00:00:00'
    if (endDate.value)   params.end   = endDate.value   + ' 23:59:59'
    const res = await api.getHistory(params)
    list.value  = append ? list.value.concat(res.data || []) : (res.data || [])
    total.value = res.total || 0
  } catch (e) {
    uni.showToast({ title: e.message || '加载失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

function resetFilter() {
  startDate.value = ''
  endDate.value   = ''
  loadData(1, false)
}

function exportCSV() {
  try {
    const url = api.getExportUrl(
      startDate.value ? startDate.value + ' 00:00:00' : undefined,
      endDate.value   ? endDate.value   + ' 23:59:59' : undefined,
    )
    // #ifdef H5
    window.open(url)
    // #endif
    // #ifdef APP-PLUS
    plus.runtime.openURL(url)
    // #endif
    uni.showToast({ title: '导出成功', icon: 'success' })
  } catch (e) {
    uni.showToast({ title: e.message || '导出失败', icon: 'none' })
  }
}

onPullDownRefresh(async () => {
  await loadData(1, false)
  uni.stopPullDownRefresh()
})

onReachBottom(() => {
  if (loading.value) return
  if (list.value.length >= total.value) return
  loadData(page.value + 1, true)
})

onMounted(async () => {
  if (!store.thresholds) {
    try { store.setThresholds(await api.getThresholds()) } catch (_) {}
  }
  loadData(1, false)
})
</script>

<style lang="scss" scoped>
.filter-card {
  margin: 24rpx $page-pad-x 0;
  background: $card;
  border-radius: $radius-md;
  padding: 24rpx;
  box-shadow: $shadow-sm;
}
.filter-row {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin-bottom: 20rpx;
}
.date-col { flex: 1; min-width: 0; }
.date-picker {
  display: flex;
  align-items: center;
  gap: 10rpx;
  background: $bg;
  border-radius: $radius-sm;
  padding: 16rpx 18rpx;
  border: 2rpx solid $divider;
}
.date-val { font-size: 24rpx; color: $text-dark; }
.date-val.placeholder { color: $text-light; }
.date-sep { font-size: 22rpx; color: $text-light; flex-shrink: 0; }
.filter-actions { display: flex; gap: 12rpx; align-items: center; }
.btn-query, .btn-ghost {
  height: 72rpx;
  border-radius: $radius-sm;
  font-size: 26rpx;
  font-weight: 700;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6rpx;
}
.btn-query {
  flex: 1.2;
  background: $primary;
  color: #fff;
}
.btn-ghost {
  flex: 1;
  background: $bg;
  color: $primary;
  border: 2rpx solid $divider;
}

.summary-row { padding: 16rpx $page-pad-x 8rpx; }
.summary-total { font-size: 24rpx; color: $text-mid; }

.list-loading, .load-more {
  padding: 32rpx 0 16rpx;
  text-align: center;
  color: $text-light;
  font-size: 24rpx;
}

.record-list {
  padding: 0 $page-pad-x;
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}
.record-card {
  background: $card;
  border-radius: $radius-md;
  padding: 22rpx 24rpx;
  box-shadow: $shadow-sm;
  border-left: 8rpx solid $divider;
}
.record-card.online  { border-left-color: $color-online; }
.record-card.offline { border-left-color: $color-offline; }
.record-card.error,
.record-card.over    { border-left-color: $color-error; }

.rec-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16rpx;
  gap: 12rpx;
}
.rec-time { font-size: 24rpx; color: $text-dark; font-weight: 600; }
.rec-status {
  font-size: 20rpx;
  font-weight: 700;
  padding: 4rpx 14rpx;
  border-radius: 999rpx;
  flex-shrink: 0;
}
.rec-status.online  { background: $primary-soft; color: $primary; }
.rec-status.offline { background: #EEECE3; color: $text-mid; }
.rec-status.error   { background: #FDECEC; color: $color-error; }

.rec-metrics {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12rpx;
}
.rec-metric {
  display: flex;
  align-items: center;
  gap: 8rpx;
  background: $bg;
  border-radius: 12rpx;
  padding: 12rpx 16rpx;
}
.rm-val { font-size: 24rpx; font-weight: 700; }
.rm-val.temp { color: $color-temp; }
.rm-val.hum  { color: $color-hum; }
.rm-val.lux  { color: $color-lux; }
.rm-val.co2  { color: $color-co2; }
</style>
