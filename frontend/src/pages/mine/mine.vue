<template>
  <view class="page-container">
    <!-- 顶部用户信息 -->
    <view class="top-header">
      <view class="avatar-wrap">
        <view class="avatar">
          <text class="avatar-text">{{ avatarChar }}</text>
        </view>
      </view>
      <view class="user-info">
        <text class="user-name">{{ store.user?.username ?? 'admin' }}</text>
        <text class="user-role">巡检管理员</text>
      </view>
      <view class="online-dot" :class="store.deviceOnline ? 'online' : 'offline'" />
    </view>

    <!-- 菜单列表 -->
    <view class="menu-section">
      <text class="section-title">系统管理</text>
      <view class="menu-card">
        <view class="menu-item" @click="goTo('/pages/mine/threshold')">
          <view class="menu-left">
            <view class="menu-icon" style="background:#E8F5E9">
              <text>⚙</text>
            </view>
            <view>
              <text class="menu-label">阈值设置</text>
              <text class="menu-desc">配置各指标报警上下限</text>
            </view>
          </view>
          <text class="menu-arrow">›</text>
        </view>

        <view class="menu-divider" />

        <view class="menu-item" @click="goTo('/pages/mine/change-password')">
          <view class="menu-left">
            <view class="menu-icon" style="background:#E3F2FD">
              <text>🔒</text>
            </view>
            <view>
              <text class="menu-label">修改密码</text>
              <text class="menu-desc">更新账号登录密码</text>
            </view>
          </view>
          <text class="menu-arrow">›</text>
        </view>
      </view>
    </view>

    <!-- 阈值快览 -->
    <view class="menu-section" v-if="store.thresholds">
      <text class="section-title">当前阈值</text>
      <view class="threshold-card">
        <view class="thr-row" v-for="t in thresholdPreview" :key="t.label">
          <view class="thr-left">
            <text class="thr-icon">{{ t.icon }}</text>
            <text class="thr-label">{{ t.label }}</text>
          </view>
          <text class="thr-val" :style="{ color: t.color }">{{ t.range }}</text>
        </view>
      </view>
    </view>

    <!-- 关于 -->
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
          <text class="about-key">后端地址</text>
          <text class="about-val">{{ apiBase }}</text>
        </view>
      </view>
    </view>

    <!-- 退出登录 -->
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
import { BASE_URL } from '../../utils/config'
import TabBar from '../../components/TabBar.vue'

const store   = useAppStore()
const apiBase = BASE_URL

const avatarChar = computed(() => (store.user?.username ?? 'A')[0].toUpperCase())

const thresholdPreview = computed(() => {
  const t = store.thresholds
  if (!t) return []
  return [
    { icon: '🌡', label: '温度', color: '#FF6B35', range: `${t.temp_min}°C ~ ${t.temp_max}°C` },
    { icon: '💧', label: '湿度', color: '#2196F3', range: `${t.hum_min}% ~ ${t.hum_max}%`    },
    { icon: '☀',  label: '光照', color: '#FFC107', range: `${t.lux_min} ~ ${t.lux_max} lx`   },
    { icon: '🍃', label: 'CO₂',  color: '#9C27B0', range: `≤ ${t.co2_max} ppm`               },
  ]
})

function goTo(url) { uni.navigateTo({ url }) }

function handleLogout() {
  uni.showModal({
    title: '退出登录',
    content: '确定要退出当前账号吗？',
    confirmText: '退出',
    confirmColor: '#F44336',
    success: (res) => { if (res.confirm) store.logout() },
  })
}

onMounted(async () => {
  if (!store.thresholds) {
    try {
      const t = await api.getThresholds()
      store.setThresholds(t)
    } catch (_) {}
  }
})
</script>

<style scoped>
.page-container { background: #F0F4F0; min-height: 100vh; padding-bottom: 80px; }

/* 顶部 */
.top-header {
  background: linear-gradient(135deg, #1B5E20, #2E7D32);
  padding: 52px 20px 24px;
  display: flex; align-items: center; gap: 14px;
}
.avatar-wrap {}
.avatar {
  width: 58px; height: 58px; border-radius: 50%;
  background: rgba(255,255,255,0.20);
  display: flex; align-items: center; justify-content: center;
  border: 2px solid rgba(255,255,255,0.40);
}
.avatar-text { font-size: 24px; font-weight: 700; color: #fff; }
.user-info { flex: 1; }
.user-name { display: block; font-size: 18px; font-weight: 700; color: #fff; }
.user-role { display: block; font-size: 12px; color: rgba(255,255,255,0.65); margin-top: 3px; }
.online-dot { width: 10px; height: 10px; border-radius: 50%; }
.online-dot.online  { background: #A5D6A7; box-shadow: 0 0 6px #4CAF50; }
.online-dot.offline { background: #BDBDBD; }

/* Section */
.menu-section { padding: 14px 16px 0; }
.section-title { font-size: 12px; color: #9E9E9E; font-weight: 600; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 8px; display: block; }

/* 菜单卡片 */
.menu-card {
  background: #fff; border-radius: 14px;
  box-shadow: 0 1px 6px rgba(0,0,0,0.07); overflow: hidden;
}
.menu-item {
  display: flex; align-items: center; justify-content: space-between;
  padding: 14px 16px; cursor: pointer;
}
.menu-left { display: flex; align-items: center; gap: 12px; }
.menu-icon {
  width: 40px; height: 40px; border-radius: 10px;
  display: flex; align-items: center; justify-content: center; font-size: 20px;
}
.menu-label { display: block; font-size: 15px; font-weight: 600; color: #1B2E1B; }
.menu-desc  { display: block; font-size: 12px; color: #9E9E9E; margin-top: 2px; }
.menu-arrow { font-size: 20px; color: #BDBDBD; }
.menu-divider { height: 1px; background: #F5F5F5; margin: 0 16px; }

/* 阈值快览 */
.threshold-card {
  background: #fff; border-radius: 14px; padding: 4px 16px;
  box-shadow: 0 1px 6px rgba(0,0,0,0.07);
}
.thr-row {
  display: flex; align-items: center; justify-content: space-between;
  padding: 11px 0; border-bottom: 1px solid #F5F9F5;
}
.thr-row:last-child { border-bottom: none; }
.thr-left { display: flex; align-items: center; gap: 8px; }
.thr-icon  { font-size: 18px; }
.thr-label { font-size: 14px; color: #424242; font-weight: 500; }
.thr-val   { font-size: 14px; font-weight: 700; }

/* 关于 */
.about-card {
  background: #fff; border-radius: 14px; padding: 4px 16px;
  box-shadow: 0 1px 6px rgba(0,0,0,0.07);
}
.about-row {
  display: flex; justify-content: space-between; align-items: center;
  padding: 11px 0; border-bottom: 1px solid #F5F9F5;
}
.about-row:last-child { border-bottom: none; }
.about-key { font-size: 14px; color: #9E9E9E; }
.about-val { font-size: 13px; color: #424242; font-weight: 500; max-width: 200px; text-align: right; }

/* 退出 */
.logout-wrap { padding: 20px 16px 8px; }
.logout-btn {
  width: 100%; height: 50px; background: #fff;
  color: #F44336; font-size: 16px; font-weight: 700;
  border-radius: 14px; border: 1.5px solid #FFCDD2;
  box-shadow: 0 1px 4px rgba(0,0,0,0.06);
}
</style>
