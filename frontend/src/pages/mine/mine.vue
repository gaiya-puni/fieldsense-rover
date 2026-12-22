<template>
  <view class="page-with-tab">
    <PageHeader>
      <view class="profile">
        <view class="avatar"><text>{{ avatarChar }}</text></view>
        <view class="user">
          <text class="user-name">{{ username }}</text>
          <text class="user-role">巡检管理员</text>
        </view>
      </view>
    </PageHeader>

    <view class="sheet">
      <view class="card list menu">
        <view class="row link" @click="goTo('/pages/mine/threshold')">
          <view class="icon-tile" style="background:#E6F1EB">
            <AppIcon name="settings" size="38rpx" color="#1F6B4A" />
          </view>
          <view class="row-main">
            <text class="row-title">阈值设置</text>
            <text class="row-desc">设置各项指标的报警范围</text>
          </view>
          <AppIcon name="chevron" size="36rpx" color="#A3AFA7" />
        </view>
        <view class="row link" @click="goTo('/pages/mine/change-password')">
          <view class="icon-tile" style="background:#E8F2FC">
            <AppIcon name="lock" size="38rpx" color="#2A7FD6" />
          </view>
          <view class="row-main">
            <text class="row-title">修改密码</text>
            <text class="row-desc">修改后需要重新登录</text>
          </view>
          <AppIcon name="chevron" size="36rpx" color="#A3AFA7" />
        </view>
      </view>

      <view v-if="store.thresholds" class="thr-grid">
        <view v-for="t in thresholdPreview" :key="t.key" class="thr-item" :style="{ background: t.tile }">
          <text class="thr-name">{{ t.label }}阈值</text>
          <view class="thr-val num">{{ t.range }}<text class="thr-unit">{{ t.unit }}</text></view>
        </view>
      </view>

      <view class="card list about-card">
        <text class="card-title about-title">关于系统</text>
        <view v-for="a in about" :key="a.k" class="row about">
          <text class="about-key">{{ a.k }}</text>
          <text class="about-val">{{ a.v }}</text>
        </view>
      </view>

      <view class="logout"><button class="btn-danger" @click="handleLogout">退出登录</button></view>
    </view>

    <TabBar current="mine" />
  </view>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useAppStore } from '../../store/index'
import { api } from '../../utils/api'
import { BASE_URL, USE_MOCK } from '../../utils/config'
import { METRICS, thresholdOf } from '../../utils/metrics'
import TabBar from '../../components/TabBar.vue'
import AppIcon from '../../components/AppIcon.vue'
import PageHeader from '../../components/PageHeader.vue'

const store = useAppStore()
const about = [
  { k: '系统名称', v: '环境数据监测与管理系统' },
  { k: '适用平台', v: '农业测绘智能小车' },
  { k: '数据接口', v: USE_MOCK ? '界面调试（模拟数据）' : BASE_URL },
  { k: '版本号',   v: 'v1.0.0' },
]

const username = computed(() => store.user?.username || 'admin')
const avatarChar = computed(() => username.value[0].toUpperCase())

const thresholdPreview = computed(() => METRICS.map(m => {
  const { min, max } = thresholdOf(m, store.thresholds)
  return { ...m, range: min == null ? `≤${max ?? '--'}` : `${min}~${max ?? '--'}` }
}))

function goTo(url) { uni.navigateTo({ url }) }

function handleLogout() {
  uni.showModal({
    title: '退出登录',
    content: '确定要退出当前账号吗？',
    confirmText: '退出',
    confirmColor: '#C93636',
    success: (res) => { if (res.confirm) store.logout() },
  })
}

onMounted(async () => {
  if (!store.thresholds) {
    try { store.setThresholds(await api.getThresholds()) } catch (_) {}
  }
  // 每次进入都重新取一次，避免一直显示上次的在线状态
  try {
    store.setLatest(await api.getLatest())
  } catch (e) {
    if (e.status !== 404 && e.status !== 401) store.setLinkError(e.message)
  }
})
</script>

<style lang="scss" scoped>
.profile { position: relative; display: flex; align-items: center; gap: 24rpx; }
.avatar {
  width: 104rpx;
  height: 104rpx;
  border-radius: 50%;
  background: $wheat;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-size: 48rpx;
  font-weight: 800;
  color: $panel;
}
.user { flex: 1; min-width: 0; }
.user-name { display: block; font-size: 44rpx; font-weight: 800; color: #fff; }
.user-role { display: block; margin-top: 4rpx; font-size: 24rpx; color: rgba(255, 255, 255, 0.78); }

.list { padding-top: 0; padding-bottom: 0; }
.row { display: flex; align-items: center; gap: 22rpx; padding: 26rpx 0; }
.row + .row { border-top: 1rpx solid $divider; }
.link:active { opacity: 0.6; }
.row-main { flex: 1; min-width: 0; }
.row-title { display: block; font-size: 30rpx; font-weight: 600; color: $text-dark; }
.row-desc  { display: block; margin-top: 4rpx; font-size: 23rpx; color: $text-light; }

.thr-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16rpx; padding: 24rpx $page-pad-x 0; }
.thr-item { padding: 24rpx 26rpx; border-radius: 32rpx; }
.thr-name { display: block; font-size: 25rpx; color: $text-mid; }
.thr-val  { margin-top: 6rpx; font-size: 48rpx; font-weight: 600; line-height: 1.1; color: $text-dark; white-space: nowrap; }
.thr-unit { margin-left: 8rpx; font-size: 26rpx; font-weight: 500; color: $text-mid; }

.about-title { padding: 28rpx 0 4rpx; }
.about { justify-content: space-between; padding: 22rpx 0; font-size: 26rpx; }
.about-key { color: $text-light; flex-shrink: 0; }
.about-val { color: $text-dark; text-align: right; }

.logout { padding: 32rpx $page-pad-x 0; }

@include wide {
  .sheet { display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: auto auto 1fr; align-items: start; }
  .thr-grid { order: -1; grid-column: 1 / -1; gap: 18px; padding-top: 20px; }
  .thr-item { padding: 20px 24px; border-radius: 24px; }
  .thr-name { font-size: 16px; }
  .thr-val  { font-size: 36px; }
  .thr-unit { font-size: 18px; }
  .menu { grid-column: 1; margin: 18px 0 0 $page-pad-x; }
  .link:hover .row-title { color: $primary; }
  .about-card { grid-column: 2; grid-row: 2 / span 2; margin-top: 18px; }
  .logout { grid-column: 1; padding: 18px 0 0 $page-pad-x; }
}
@include xwide {
  .thr-grid { grid-template-columns: repeat(4, 1fr); }
}
</style>
