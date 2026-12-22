<template>
  <view class="page-with-tab">
    <FieldScene
      size="home"
      :time="store.latest?.timestamp"
      :lux="store.latest?.lux"
      :online="!loaded || store.deviceStatus !== 'offline'"
    >
      <view class="hero" :style="{ paddingTop: padTop + 'px' }">
        <view class="hero-top">
          <StatusBadge :status="store.deviceStatus" />
          <view class="refresh-btn" :class="{ spin: refreshing }" @click="refresh">
            <AppIcon name="refresh" size="38rpx" color="#FFFFFF" />
          </view>
        </view>
        <text class="hero-title">{{ hero.title }}</text>
        <text class="hero-desc">{{ hero.desc }}</text>
      </view>
    </FieldScene>

    <view class="sheet">
      <view v-if="store.alerts.length" class="alerts">
        <view v-for="a in store.alerts" :key="a.key" class="alert-row" @click="goThreshold">
          <AppIcon name="alert" size="32rpx" color="#BE3230" />
          <text class="alert-text">{{ a.text }}</text>
          <AppIcon name="chevron" size="30rpx" color="#BE3230" />
        </view>
      </view>

      <view class="tiles">
        <view v-for="(col, i) in COLUMNS" :key="i" class="tile-col">
          <SensorCard
            v-for="m in col"
            :key="m.key"
            :metric="m"
            :value="store.latest ? store.latest[m.key] : null"
            :thresholds="store.thresholds"
            :stale="!!store.latest && store.deviceStatus === 'offline'"
          />
        </view>
      </view>

      <view class="panel overview">
        <view class="today">
          <view class="panel-head">
            <text class="panel-title">今日变化范围</text>
            <text v-if="today" class="panel-note num">{{ today.count }} 条记录</text>
          </view>
          <template v-if="today">
            <view v-for="row in todayRows" :key="row.key" class="today-row">
              <text class="today-name">{{ row.label }}</text>
              <view class="today-track">
                <view class="today-span" :style="{ left: row.from + '%', width: row.span + '%', background: row.dark }" />
                <view class="today-avg" :style="{ left: row.mid + '%' }" />
              </view>
              <text class="today-val num">{{ row.min }} – {{ row.max }}</text>
            </view>
            <text class="today-legend">彩条为最低到最高，白线为平均值</text>
          </template>
        </view>
        <view class="device">
          <view class="device-item"><text class="k">最新采集</text><text class="v num">{{ shortTime(store.latest?.timestamp, now) }}</text></view>
          <view class="device-item"><text class="k">最后通信</text><text class="v num">{{ shortTime(store.latest?.last_seen, now) }}</text></view>
          <view class="device-item"><text class="k">数据来源</text><text class="v">{{ USE_MOCK ? '模拟数据' : '巡检小车' }}</text></view>
        </view>
      </view>
    </view>

    <TabBar current="index" />
  </view>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { onPullDownRefresh } from '@dcloudio/uni-app'
import { useAppStore } from '../../store/index'
import { api } from '../../utils/api'
import { REFRESH_INTERVAL, USE_MOCK } from '../../utils/config'
import { formatMetric, relativeTime, shortTime, statusBarPad } from '../../utils/format'
import { METRICS, metricLevel } from '../../utils/metrics'
import TabBar from '../../components/TabBar.vue'
import AppIcon from '../../components/AppIcon.vue'
import FieldScene from '../../components/FieldScene.vue'
import StatusBadge from '../../components/StatusBadge.vue'
import SensorCard from '../../components/SensorCard.vue'

const TODAY_INTERVAL = 60 * 1000
const [TEMP, HUM, LUX, CO2] = METRICS
const COLUMNS = [[TEMP, CO2], [HUM, LUX]]      // 左右两列高低错落
const padTop = statusBarPad()

const store = useAppStore()
const now = ref(Date.now())       // 每次轮询都更新，断线时“多久之前”也会继续走
const loaded = ref(false)
const refreshing = ref(false)
const today = ref(null)
let timer = null
let fetching = false
let todayAt = 0

const hero = computed(() => {
  const updated = `${relativeTime(store.latest?.timestamp, now.value)}更新`
  if (store.linkError) {
    return { title: '连接已中断',
      desc: store.latest ? `下方是最后一次数据，${updated}` : store.linkError }
  }
  if (!store.latest) {
    return { title: loaded.value ? '暂无采集数据' : '正在获取数据…',
      desc: loaded.value ? '小车开始采集后会自动显示' : '请稍候' }
  }
  if (store.deviceStatus === 'offline') {
    return { title: '小车未上报新数据', desc: `下方是最后一次数据，${updated}` }
  }
  if (store.deviceStatus === 'error') {
    return { title: '设备异常', desc: updated }
  }
  if (store.alerts.length) {
    return { title: `${store.alerts.length} 项指标超限`, desc: updated }
  }
  const near = METRICS.filter(m => metricLevel(m, store.latest[m.key], store.thresholds) === 'warn').length
  if (near) return { title: `${near} 项指标接近阈值`, desc: updated }
  return { title: '环境状况良好', desc: updated }
})

const todayRows = computed(() => METRICS.map(m => {
  const pos = v => Math.max(0, Math.min(100, ((v - m.rangeMin) / (m.rangeMax - m.rangeMin)) * 100))
  const min = today.value[`${m.stat}_min`]
  const max = today.value[`${m.stat}_max`]
  return {
    ...m,
    min: formatMetric(m.key, min),
    max: formatMetric(m.key, max),
    from: pos(min),
    span: Math.max(1.5, pos(max) - pos(min)),
    mid: pos(today.value[`${m.stat}_avg`]),
  }
}))

function goThreshold() {
  uni.navigateTo({ url: '/pages/mine/threshold' })
}

async function fetchLatest() {
  try {
    store.setLatest(await api.getLatest())
  } catch (e) {
    if (e.status === 404) store.setLatest(null)          // 后端正常，只是还没有数据
    else if (e.status !== 401) store.setLinkError(e.message)
  }
}

async function fetchThresholds() {
  if (store.thresholds) return
  try {
    const t = await api.getThresholds()
    if (!store.thresholds) store.setThresholds(t)        // 等待期间用户可能刚保存过新阈值
  } catch (_) { /* 下次轮询重试 */ }
}

async function fetchToday() {
  if (!store.latest || store.linkError) return
  try {
    today.value = await api.getStats(store.latest.timestamp.slice(0, 10) + ' 00:00:00')
    todayAt = Date.now()
  } catch (_) { /* 保留上次结果 */ }
}

async function fetchData(force = false) {
  now.value = Date.now()
  if (fetching) return
  fetching = true
  await Promise.all([fetchLatest(), fetchThresholds()])
  if (force || Date.now() - todayAt > TODAY_INTERVAL) await fetchToday()
  fetching = false
  loaded.value = true
  now.value = Date.now()
}

async function refresh() {
  if (refreshing.value) return
  refreshing.value = true
  await Promise.all([fetchData(true), new Promise(r => setTimeout(r, 600))])
  refreshing.value = false
}

onPullDownRefresh(async () => {
  await fetchData(true)
  uni.stopPullDownRefresh()
})

onMounted(() => {
  fetchData()
  timer = setInterval(fetchData, REFRESH_INTERVAL)
})
onUnmounted(() => { clearInterval(timer) })
</script>

<style lang="scss" scoped>
.hero { padding: 0 $page-pad-x; }
.hero-top { display: flex; align-items: center; justify-content: space-between; }
.refresh-btn {
  width: 68rpx;
  height: 68rpx;
  border-radius: 50%;
  background: rgba(9, 24, 18, 0.34);
  display: flex;
  align-items: center;
  justify-content: center;
}
.refresh-btn.spin { animation: spin 0.6s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
.hero-title { display: block; margin-top: 30rpx; font-size: 60rpx; font-weight: 800; line-height: 1.2; color: #fff; }
.hero-desc  { display: block; margin-top: 6rpx; font-size: 26rpx; color: rgba(255, 255, 255, 0.92); }

.alerts { margin: 24rpx $page-pad-x 0; padding: 12rpx 24rpx; border-radius: 32rpx; background: #FBE3E0; }
.alert-row {
  display: flex;
  align-items: center;
  gap: 14rpx;
  padding: 12rpx 0;
}
.alert-text { flex: 1; font-size: 26rpx; font-weight: 600; color: #9E2422; }

.tiles { display: flex; gap: 20rpx; padding: 24rpx $page-pad-x 0; }
.tile-col { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 20rpx; }

.panel-head { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 12rpx; }
.panel-title { font-size: 32rpx; font-weight: 700; }
.panel-note  { font-size: 25rpx; color: $panel-text; }
.today-row { display: flex; align-items: center; gap: 20rpx; height: 68rpx; }
.today-name { width: 72rpx; font-size: 27rpx; }
.today-track { position: relative; flex: 1; height: 14rpx; border-radius: 7rpx; background: rgba(255, 255, 255, 0.1); }
.today-span { position: absolute; top: 0; bottom: 0; border-radius: 7rpx; }
.today-avg { position: absolute; top: -6rpx; bottom: -6rpx; width: 4rpx; margin-left: -2rpx; border-radius: 2rpx; background: #fff; }
.today-val { width: 190rpx; text-align: right; font-size: 31rpx; font-weight: 600; white-space: nowrap; }
.today-legend { display: block; margin-top: 8rpx; font-size: 22rpx; color: $panel-text; }

.device { display: flex; justify-content: space-between; margin-top: 28rpx; padding-top: 26rpx; border-top: 1rpx solid $panel-line; }
.device-item .k { display: block; font-size: 22rpx; color: $panel-text; }
.device-item .v { display: block; margin-top: 6rpx; font-size: 29rpx; font-weight: 600; }

@include wide {
  .hero { padding-left: calc(#{$page-pad-x} + #{$wide-pad}); padding-right: calc(#{$page-pad-x} + #{$wide-pad}); }
  .hero-top { padding-top: 10px; }
  .hero-title { margin-top: 26px; font-size: 52px; }
  .hero-desc  { font-size: 18px; }

  .alerts { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 0 32px; padding: 8px 22px; }
  .alert-row:hover .alert-text { text-decoration: underline; }

  .tiles { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; padding-top: 20px; }
  .tile-col { display: contents; }
  .tile-col .hum { order: 1; }
  .tile-col .lux { order: 2; }
  .tile-col .co2 { order: 3; }

  .overview { display: flex; gap: 40px; margin-top: 18px; padding: 24px 30px; }
  .today { flex: 1; min-width: 0; }
  .panel-title { font-size: 20px; }
  .today-row { height: 38px; gap: 18px; }
  .today-name { width: 48px; font-size: 16px; }
  .today-val { width: 140px; font-size: 20px; }
  .today-legend { margin-top: 4px; }
  .device {
    flex-direction: column;
    justify-content: space-between;
    width: 170px;
    margin: 0;
    padding: 2px 0 2px 36px;
    border-top: 0;
    border-left: 1px solid $panel-line;
  }
  .device-item .v { margin-top: 2px; font-size: 20px; }
}
@include xwide {
  .tiles { grid-template-columns: repeat(4, 1fr); }
}
</style>
