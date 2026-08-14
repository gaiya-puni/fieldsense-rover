<template>
  <view class="page-container">
    <!-- 顶部 -->
    <view class="top-nav">
      <text class="nav-title">历史记录</text>
      <text class="nav-sub">数据追溯管理</text>
    </view>

    <!-- 筛选区 -->
    <view class="filter-card">
      <view class="filter-row">
        <view class="date-picker" @click="pickDate('start')">
          <text class="date-icon">📅</text>
          <text class="date-val">{{ startDate || '开始日期' }}</text>
        </view>
        <text class="date-sep">~</text>
        <view class="date-picker" @click="pickDate('end')">
          <text class="date-icon">📅</text>
          <text class="date-val">{{ endDate || '结束日期' }}</text>
        </view>
      </view>
      <view class="filter-actions">
        <button class="btn-query" @click="loadData(1)">查询</button>
        <button class="btn-reset" @click="resetFilter">重置</button>
        <button class="btn-export" @click="exportCSV">导出 CSV</button>
      </view>
    </view>

    <!-- 汇总行 -->
    <view class="summary-row">
      <text class="summary-total">共 {{ total }} 条记录</text>
      <text class="summary-page">第 {{ page }}/{{ totalPages }} 页</text>
    </view>

    <!-- 列表 -->
    <view v-if="loading" class="list-loading"><text>加载中…</text></view>
    <view v-else-if="list.length === 0" class="list-empty"><text>暂无数据</text></view>
    <view v-else class="record-list">
      <view
        v-for="item in list"
        :key="item.id"
        class="record-card"
        :class="item.device_status"
      >
        <view class="rec-top">
          <text class="rec-time">{{ item.timestamp }}</text>
          <view class="rec-status" :class="item.device_status">
            {{ statusLabel(item.device_status) }}
          </view>
        </view>
        <view class="rec-metrics">
          <view class="rec-metric">
            <text class="rm-icon">🌡</text>
            <text class="rm-val temp">{{ item.temp_c?.toFixed(1) }}°C</text>
          </view>
          <view class="rec-metric">
            <text class="rm-icon">💧</text>
            <text class="rm-val hum">{{ item.hum_pct?.toFixed(1) }}%</text>
          </view>
          <view class="rec-metric">
            <text class="rm-icon">☀</text>
            <text class="rm-val lux">{{ Math.round(item.lux) }}lx</text>
          </view>
          <view class="rec-metric">
            <text class="rm-icon">🍃</text>
            <text class="rm-val co2">{{ item.co2_ppm?.toFixed(0) }}ppm</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 分页 -->
    <view v-if="totalPages > 1" class="pagination">
      <text class="page-btn" :class="{ disabled: page <= 1 }" @click="changePage(page-1)">上一页</text>
      <text class="page-info">{{ page }} / {{ totalPages }}</text>
      <text class="page-btn" :class="{ disabled: page >= totalPages }" @click="changePage(page+1)">下一页</text>
    </view>

    <TabBar current="records" />
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { api } from '../../utils/api'
import TabBar from '../../components/TabBar.vue'

const list      = ref([])
const total     = ref(0)
const page      = ref(1)
const PAGE_SIZE = 20
const loading   = ref(false)
const startDate = ref('')
const endDate   = ref('')

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)))

function statusLabel(s) {
  return { online: '在线', offline: '离线', error: '异常' }[s] ?? s
}

async function loadData(p = page.value) {
  loading.value = true
  page.value = p
  try {
    const params = {
      page: p,
      page_size: PAGE_SIZE,
    }
    if (startDate.value) params.start = startDate.value + ' 00:00:00'
    if (endDate.value)   params.end   = endDate.value   + ' 23:59:59'
    const res = await api.getHistory(params)
    list.value  = res.data
    total.value = res.total
  } catch (e) {
    uni.showToast({ title: e.message || '加载失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

function changePage(p) {
  if (p < 1 || p > totalPages.value) return
  loadData(p)
}

function resetFilter() {
  startDate.value = ''
  endDate.value   = ''
  loadData(1)
}

function pickDate(type) {
  uni.showDateTimePicker({
    mode: 'date',
    success: (e) => {
      const val = e.value?.slice(0, 10) ?? ''
      if (type === 'start') startDate.value = val
      else                  endDate.value   = val
    },
    fail: () => {
      // fallback: prompt input
      uni.showModal({
        title: type === 'start' ? '开始日期' : '结束日期',
        editable: true,
        placeholderText: 'YYYY-MM-DD',
        success: (res) => {
          if (res.confirm && res.content) {
            if (type === 'start') startDate.value = res.content
            else                  endDate.value   = res.content
          }
        },
      })
    },
  })
}

function exportCSV() {
  const url = api.getExportUrl(
    startDate.value ? startDate.value + ' 00:00:00' : undefined,
    endDate.value   ? endDate.value   + ' 23:59:59' : undefined,
  )
  // H5 直接打开，App 使用 plus.runtime
  // #ifdef H5
  window.open(url)
  // #endif
  // #ifdef APP-PLUS
  plus.runtime.openURL(url)
  // #endif
  uni.showToast({ title: '正在导出…', icon: 'none' })
}

// 首次加载
loadData(1)
</script>

<style scoped>
.page-container { background: #F0F4F0; min-height: 100vh; padding-bottom: 80px; }

.top-nav {
  background: linear-gradient(135deg, #1B5E20, #2E7D32);
  padding: 52px 20px 18px;
}
.nav-title { display: block; font-size: 22px; font-weight: 700; color: #fff; }
.nav-sub   { display: block; font-size: 12px; color: rgba(255,255,255,0.65); margin-top: 3px; }

/* 筛选 */
.filter-card {
  margin: 12px 16px 0; background: #fff; border-radius: 14px;
  padding: 14px; box-shadow: 0 1px 6px rgba(0,0,0,0.07);
}
.filter-row { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
.date-picker {
  flex: 1; display: flex; align-items: center; gap: 6px;
  background: #F5F9F5; border-radius: 8px; padding: 9px 12px;
  border: 1px solid #E0EBE0;
}
.date-icon { font-size: 16px; }
.date-val  { font-size: 13px; color: #424242; }
.date-sep  { font-size: 14px; color: #9E9E9E; }
.filter-actions { display: flex; gap: 8px; }
.btn-query, .btn-reset, .btn-export {
  flex: 1; height: 36px; border-radius: 8px;
  font-size: 13px; font-weight: 600; border: none;
}
.btn-query  { background: #2E7D32; color: #fff; }
.btn-reset  { background: #F5F5F5; color: #616161; }
.btn-export { background: #E8F5E9; color: #2E7D32; }

/* 汇总 */
.summary-row {
  display: flex; justify-content: space-between; align-items: center;
  padding: 10px 20px 6px;
}
.summary-total { font-size: 13px; color: #616161; }
.summary-page  { font-size: 12px; color: #9E9E9E; }

/* 列表 */
.list-loading, .list-empty {
  padding: 60px 0; text-align: center; color: #9E9E9E; font-size: 14px;
}
.record-list { padding: 0 16px; display: flex; flex-direction: column; gap: 10px; }
.record-card {
  background: #fff; border-radius: 12px; padding: 12px 14px;
  box-shadow: 0 1px 5px rgba(0,0,0,0.07);
  border-left: 4px solid #E0E0E0;
}
.record-card.online  { border-left-color: #4CAF50; }
.record-card.offline { border-left-color: #9E9E9E; }
.record-card.error   { border-left-color: #F44336; }

.rec-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
.rec-time { font-size: 13px; color: #424242; font-weight: 500; }
.rec-status {
  font-size: 11px; font-weight: 700; padding: 3px 9px; border-radius: 10px;
}
.rec-status.online  { background: #E8F5E9; color: #2E7D32; }
.rec-status.offline { background: #F5F5F5; color: #757575; }
.rec-status.error   { background: #FFEBEE; color: #C62828; }

.rec-metrics { display: flex; gap: 0; }
.rec-metric { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 3px; }
.rm-icon    { font-size: 16px; }
.rm-val     { font-size: 12px; font-weight: 700; }
.rm-val.temp { color: #FF6B35; }
.rm-val.hum  { color: #2196F3; }
.rm-val.lux  { color: #F9A825; }
.rm-val.co2  { color: #9C27B0; }

/* 分页 */
.pagination {
  display: flex; align-items: center; justify-content: center;
  gap: 20px; padding: 16px 0;
}
.page-btn  { font-size: 14px; color: #2E7D32; font-weight: 600; }
.page-btn.disabled { color: #BDBDBD; }
.page-info { font-size: 14px; color: #616161; }
</style>
