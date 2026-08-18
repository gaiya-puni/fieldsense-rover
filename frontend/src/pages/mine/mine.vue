<template>
  <view class="page-with-tab">
    <view class="top-header" :style="{ paddingTop: padTop + 'px' }">
      <view class="field-lines" />
      <view class="header-inner">
        <view class="avatar">
          <text class="avatar-text">{{ avatarChar }}</text>
        </view>
        <view class="user-info">
          <text class="user-name">{{ store.user?.username ?? 'admin' }}</text>
          <text class="user-role">巡检管理员</text>
        </view>
        <view class="device-chip">
          <view class="online-dot" :class="store.deviceOnline ? 'online' : 'offline'" />
          <text>{{ store.deviceOnline ? '设备在线' : '设备离线' }}</text>
        </view>
      </view>
    </view>

    <view class="menu-section">
      <text class="section-title">系统管理</text>
      <view class="menu-card">
        <view class="menu-item" @click="goTo('/pages/mine/threshold')">
          <view class="menu-left">
            <view class="menu-icon" style="background:#E7F3EC">
              <AppIcon name="settings" size="40rpx" color="#1F6B4A" />
            </view>
            <view>
              <text class="menu-label">阈值设置</text>
              <text class="menu-desc">配置各指标报警上下限</text>
            </view>
          </view>
          <AppIcon name="chevron" size="36rpx" color="#C4BEB0" />
        </view>

        <view class="menu-divider" />

        <view class="menu-item" @click="goTo('/pages/mine/change-password')">
          <view class="menu-left">
            <view class="menu-icon" style="background:#E8F1FB">
              <AppIcon name="lock" size="40rpx" color="#2196F3" />
            </view>
            <view>
              <text class="menu-label">修改密码</text>
              <text class="menu-desc">更新账号登录密码</text>
            </view>
          </view>
          <AppIcon name="chevron" size="36rpx" color="#C4BEB0" />
        </view>
      </view>
    </view>

    <view class="menu-section" v-if="store.thresholds">
      <text class="section-title">当前阈值</text>
      <view class="threshold-card">
        <view class="thr-row" v-for="t in thresholdPreview" :key="t.label">
          <view class="thr-left">
            <AppIcon :name="t.icon" size="32rpx" :color="t.color" />
            <text class="thr-label">{{ t.label }}</text>
          </view>
          <text class="thr-val num" :style="{ color: t.color }">{{ t.range }}</text>
        </view>
      </view>
    </view>

    <view class="menu-section">
      <text class="section-title">关于系统</text>
      <view class="about-card">
        <view class="about-row">
          <text class="about-key">系统名称</text>
          <text class="about-val">环境数据监测与管理系统</text>
        </view>
        <view class="about-row">
          <text class="about-key">版本号</text>
          <text class="about-val">v1.0.0</text>
        </view>
        <view class="about-row">
          <text class="about-key">适用平台</text>
          <text class="about-val">农业测绘智能小车</text>
        </view>
        <view class="about-row">
          <text class="about-key">数据接口</text>
          <text class="about-val">{{ apiLabel }}</text>
        </view>
      </view>
    </view>

    <view class="logout-wrap">
      <button class="logout-btn" @click="handleLogout">退出登录</button>
    </view>

    <TabBar current="mine" />
  </view>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useAppStore } from '../../store/index'
import { api } from '../../utils/api'
import { BASE_URL, USE_MOCK } from '../../utils/config'
import { statusBarPad } from '../../utils/format'
import TabBar from '../../components/TabBar.vue'
import AppIcon from '../../components/AppIcon.vue'

const store   = useAppStore()
const padTop  = statusBarPad()
const apiLabel = USE_MOCK ? '当前为界面调试（模拟数据）' : BASE_URL

const avatarChar = computed(() => (store.user?.username ?? 'A')[0].toUpperCase())

const thresholdPreview = computed(() => {
  const t = store.thresholds
  if (!t) return []
  return [
    { icon: 'temp', label: '温度', color: '#FF6B35', range: `${t.temp_min}°C ~ ${t.temp_max}°C` },
    { icon: 'hum',  label: '湿度', color: '#2196F3', range: `${t.hum_min}% ~ ${t.hum_max}%` },
    { icon: 'lux',  label: '光照', color: '#E0A100', range: `${t.lux_min} ~ ${t.lux_max} lx` },
    { icon: 'co2',  label: 'CO₂',  color: '#9C27B0', range: `≤ ${t.co2_max} ppm` },
  ]
})

function goTo(url) { uni.navigateTo({ url }) }

function handleLogout() {
  uni.showModal({
    title: '退出登录',
    content: '确定要退出当前账号吗？',
    confirmText: '退出',
    confirmColor: '#D64545',
    success: (res) => { if (res.confirm) store.logout() },
  })
}

onMounted(async () => {
  if (!store.thresholds) {
    try {
      store.setThresholds(await api.getThresholds())
    } catch (_) {}
  }
  if (!store.latest) {
    try { store.setLatest(await api.getLatest()) } catch (_) {}
  }
})
</script>

<style lang="scss" scoped>
.top-header {
  position: relative;
  background: linear-gradient(160deg, $primary-dark 0%, $primary 72%);
  padding: 8rpx $page-pad-x 40rpx;
  overflow: hidden;
}
.field-lines {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background-image: repeating-linear-gradient(
    90deg,
    rgba(196, 163, 90, 0.08) 0,
    rgba(196, 163, 90, 0.08) 2rpx,
    transparent 2rpx,
    transparent 48rpx
  );
}
.header-inner {
  position: relative;
  display: flex;
  align-items: center;
  gap: 20rpx;
}
.avatar {
  width: 104rpx;
  height: 104rpx;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.18);
  display: flex;
  align-items: center;
  justify-content: center;
  border: 4rpx solid rgba(255, 255, 255, 0.4);
  flex-shrink: 0;
}
.avatar-text { font-size: 44rpx; font-weight: 700; color: #fff; }
.user-info { flex: 1; min-width: 0; }
.user-name { display: block; font-size: 34rpx; font-weight: 700; color: #fff; }
.user-role { display: block; font-size: 22rpx; color: rgba(255,255,255,0.7); margin-top: 6rpx; }
.device-chip {
  display: flex;
  align-items: center;
  gap: 8rpx;
  padding: 8rpx 16rpx;
  border-radius: 999rpx;
  background: rgba(255, 255, 255, 0.14);
  font-size: 22rpx;
  color: #fff;
  flex-shrink: 0;
}
.online-dot { width: 14rpx; height: 14rpx; border-radius: 50%; }
.online-dot.online  { background: #A5D6A7; box-shadow: 0 0 8rpx #4CAF50; }
.online-dot.offline { background: #BDBDBD; }

.menu-section { padding: 24rpx $page-pad-x 0; }
.section-title {
  font-size: 22rpx;
  color: $text-light;
  font-weight: 600;
  letter-spacing: 2rpx;
  margin-bottom: 12rpx;
  display: block;
}

.menu-card, .threshold-card, .about-card {
  background: $card;
  border-radius: $radius-md;
  box-shadow: $shadow-sm;
  overflow: hidden;
}
.menu-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24rpx 28rpx;
}
.menu-left { display: flex; align-items: center; gap: 20rpx; }
.menu-icon {
  width: 72rpx;
  height: 72rpx;
  border-radius: 18rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.menu-label { display: block; font-size: 30rpx; font-weight: 600; color: $text-dark; }
.menu-desc  { display: block; font-size: 22rpx; color: $text-light; margin-top: 4rpx; }
.menu-divider { height: 1rpx; background: $divider; margin: 0 28rpx; }

.threshold-card, .about-card { padding: 8rpx 28rpx; }
.thr-row, .about-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 0;
  border-bottom: 1rpx solid $divider;
  gap: 16rpx;
}
.thr-row:last-child, .about-row:last-child { border-bottom: none; }
.thr-left { display: flex; align-items: center; gap: 12rpx; }
.thr-label { font-size: 28rpx; color: $text-dark; font-weight: 500; }
.thr-val   { font-size: 26rpx; font-weight: 700; }
.about-key { font-size: 26rpx; color: $text-light; flex-shrink: 0; }
.about-val {
  font-size: 24rpx;
  color: $text-dark;
  font-weight: 500;
  max-width: 420rpx;
  text-align: right;
}

.logout-wrap { padding: 36rpx $page-pad-x 8rpx; }
.logout-btn {
  width: 100%;
  height: 96rpx;
  background: $card;
  color: $color-error;
  font-size: 30rpx;
  font-weight: 700;
  border-radius: $radius-md;
  border: 2rpx solid #F4C7C7;
  box-shadow: $shadow-sm;
}
</style>
