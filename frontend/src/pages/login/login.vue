<template>
  <view class="login-page">
    <view class="bg-texture" />

    <view class="login-body">
      <view class="logo-wrap">
        <view class="logo-icon">
          <AppIcon name="logo" size="128rpx" />
        </view>
        <text class="sys-name">环境数据监测与管理系统</text>
        <text class="sys-sub">农业测绘智能巡检</text>
        <view class="accent-line" />
      </view>

      <view class="login-card">
        <text class="card-title">账号登录</text>

        <view class="input-group">
          <AppIcon name="user" size="36rpx" color="#8A968A" />
          <input
            class="input-field"
            v-model="username"
            placeholder="请输入账号"
            placeholder-style="color:#C4BEB0"
            :disabled="loading"
          />
        </view>

        <view class="input-group">
          <AppIcon name="lock" size="36rpx" color="#8A968A" />
          <input
            class="input-field"
            v-model="password"
            placeholder="请输入密码"
            placeholder-style="color:#C4BEB0"
            :password="!showPwd"
            :disabled="loading"
          />
          <view class="eye-btn" @click="showPwd = !showPwd">
            <AppIcon :name="showPwd ? 'eye-off' : 'eye'" size="36rpx" color="#8A968A" />
          </view>
        </view>

        <view v-if="errorMsg" class="error-tip">
          <AppIcon name="alert" size="28rpx" color="#D97706" />
          <text>{{ errorMsg }}</text>
        </view>

        <button class="login-btn" :loading="loading" :disabled="loading" @click="handleLogin">
          {{ loading ? '登录中...' : '登录' }}
        </button>
      </view>

      <text class="version-text">v1.0.0 · 农业测绘智能小车</text>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { useAppStore } from '../../store/index'
import { api } from '../../utils/api'
import AppIcon from '../../components/AppIcon.vue'

const store    = useAppStore()
const username = ref('')
const password = ref('')
const showPwd  = ref(false)
const loading  = ref(false)
const errorMsg = ref('')

async function handleLogin() {
  if (!username.value.trim()) { errorMsg.value = '请输入账号'; return }
  if (!password.value)        { errorMsg.value = '请输入密码'; return }
  errorMsg.value = ''
  loading.value  = true
  try {
    const res = await api.login(username.value.trim(), password.value)
    store.setAuth(res.access_token, { username: username.value.trim(), role: 'admin' })
    uni.reLaunch({ url: '/pages/index/index' })
  } catch (e) {
    errorMsg.value = e.message || '登录失败，请检查网络'
  } finally {
    loading.value = false
  }
}
</script>

<style lang="scss" scoped>
.login-page {
  min-height: 100vh;
  background: $primary-dark;
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}
.bg-texture {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background-image:
    linear-gradient(180deg, rgba(31, 107, 74, 0.55) 0%, transparent 48%),
    repeating-linear-gradient(
      90deg,
      rgba(196, 163, 90, 0.08) 0,
      rgba(196, 163, 90, 0.08) 2rpx,
      transparent 2rpx,
      transparent 56rpx
    ),
    repeating-linear-gradient(
      0deg,
      rgba(255, 255, 255, 0.04) 0,
      rgba(255, 255, 255, 0.04) 1rpx,
      transparent 1rpx,
      transparent 48rpx
    );
}
.login-body {
  position: relative;
  width: 100%;
  max-width: 720rpx;
  padding: 80rpx 48rpx 64rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.logo-wrap { text-align: center; margin-bottom: 56rpx; }
.logo-icon {
  display: flex;
  justify-content: center;
  margin-bottom: 20rpx;
}
.sys-name {
  display: block;
  font-size: 36rpx;
  font-weight: 700;
  color: #fff;
  letter-spacing: 1rpx;
}
.sys-sub {
  display: block;
  font-size: 22rpx;
  color: rgba(255, 255, 255, 0.72);
  margin-top: 10rpx;
  letter-spacing: 4rpx;
}
.accent-line {
  width: 64rpx;
  height: 6rpx;
  background: $accent;
  border-radius: 999rpx;
  margin: 20rpx auto 0;
}
.login-card {
  width: 100%;
  background: $card;
  border-radius: $radius-lg;
  padding: 48rpx 40rpx 40rpx;
  box-shadow: $shadow-md;
}
.card-title {
  font-size: 34rpx;
  font-weight: 700;
  color: $text-dark;
  margin-bottom: 36rpx;
  display: block;
}
.input-group {
  display: flex;
  align-items: center;
  gap: 16rpx;
  background: $bg;
  border-radius: $radius-sm;
  margin-bottom: 24rpx;
  padding: 0 24rpx;
  height: 96rpx;
  border: 2rpx solid $divider;
}
.input-field {
  flex: 1;
  font-size: 28rpx;
  color: $text-dark;
  background: transparent;
  border: none;
  height: 96rpx;
  line-height: 96rpx;
}
.eye-btn { padding: 8rpx; }
.error-tip {
  display: flex;
  align-items: center;
  gap: 10rpx;
  background: #FFF6E8;
  border-radius: $radius-sm;
  padding: 16rpx 20rpx;
  margin-bottom: 20rpx;
  font-size: 24rpx;
  color: $color-warning;
}
.login-btn {
  width: 100%;
  height: 96rpx;
  background: $primary;
  color: #fff;
  border: none;
  border-radius: $radius-md;
  font-size: 32rpx;
  font-weight: 700;
  margin-top: 8rpx;
  box-shadow: 0 8rpx 24rpx rgba(31, 107, 74, 0.35);
}
.login-btn[disabled] { opacity: 0.7; }
.version-text {
  margin-top: 48rpx;
  font-size: 22rpx;
  color: rgba(255, 255, 255, 0.5);
  letter-spacing: 2rpx;
}
</style>
