<template>
  <view class="login-page">
    <!-- 背景装饰 -->
    <view class="bg-decoration">
      <view class="bg-circle circle1" />
      <view class="bg-circle circle2" />
      <view class="bg-leaf" />
    </view>

    <view class="login-body">
      <!-- Logo 区 -->
      <view class="logo-wrap">
        <view class="logo-icon">
          <svg viewBox="0 0 48 48" fill="none">
            <circle cx="24" cy="24" r="24" fill="#E8F5E9"/>
            <path d="M24 10 C18 16 12 18 12 26 C12 33 17.4 38 24 38 C30.6 38 36 33 36 26 C36 18 30 16 24 10Z" fill="#4CAF50"/>
            <path d="M24 16 C21 20 18 22 18 28 C18 31.3 20.7 34 24 34 C27.3 34 30 31.3 30 28 C30 22 27 20 24 16Z" fill="#1B5E20"/>
            <path d="M24 22 L24 36" stroke="#8BC34A" stroke-width="2" stroke-linecap="round"/>
          </svg>
        </view>
        <text class="sys-name">环境数据监测与管理系统</text>
        <text class="sys-sub">农业测绘智能巡检平台</text>
      </view>

      <!-- 登录卡片 -->
      <view class="login-card">
        <text class="card-title">账号登录</text>

        <view class="input-group">
          <view class="input-icon">
            <svg viewBox="0 0 24 24" fill="#9E9E9E" width="18" height="18">
              <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z"/>
            </svg>
          </view>
          <input
            class="input-field"
            v-model="username"
            placeholder="请输入账号"
            placeholder-style="color:#BDBDBD"
            :disabled="loading"
          />
        </view>

        <view class="input-group">
          <view class="input-icon">
            <svg viewBox="0 0 24 24" fill="#9E9E9E" width="18" height="18">
              <path d="M18 8h-1V6c0-2.8-2.2-5-5-5S7 3.2 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.7 1.4-3.1 3.1-3.1 1.7 0 3.1 1.4 3.1 3.1v2z"/>
            </svg>
          </view>
          <input
            class="input-field"
            v-model="password"
            placeholder="请输入密码"
            placeholder-style="color:#BDBDBD"
            :password="true"
            :disabled="loading"
          />
        </view>

        <view v-if="errorMsg" class="error-tip">
          <text>{{ errorMsg }}</text>
        </view>

        <button class="login-btn" :loading="loading" :disabled="loading" @click="handleLogin">
          {{ loading ? '登录中...' : '登 录' }}
        </button>
      </view>

      <text class="version-text">v1.0.0 · Wheeltec 环境监测</text>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { useAppStore } from '../../store/index'
import { api } from '../../utils/api'

const store    = useAppStore()
const username = ref('admin')
const password = ref('')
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

<style scoped>
.login-page {
  min-height: 100vh;
  background: linear-gradient(160deg, #1B5E20 0%, #2E7D32 40%, #388E3C 70%, #4CAF50 100%);
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}
.bg-decoration {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.bg-circle {
  position: absolute;
  border-radius: 50%;
  background: rgba(255,255,255,0.06);
}
.circle1 { width: 300px; height: 300px; top: -80px; right: -60px; }
.circle2 { width: 200px; height: 200px; bottom: 60px; left: -50px; }
.bg-leaf {
  position: absolute;
  top: 30%;
  right: -20px;
  width: 120px;
  height: 200px;
  background: rgba(139,195,74,0.10);
  border-radius: 50% 0 0 50%;
  transform: rotate(-20deg);
}

.login-body {
  width: 100%;
  max-width: 400px;
  padding: 40px 24px 32px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

/* Logo */
.logo-wrap { text-align: center; margin-bottom: 36px; }
.logo-icon { margin-bottom: 14px; }
.logo-icon svg { width: 72px; height: 72px; filter: drop-shadow(0 4px 12px rgba(0,0,0,0.2)); }
.sys-name {
  display: block;
  font-size: 20px;
  font-weight: 700;
  color: #FFFFFF;
  letter-spacing: 1px;
  text-shadow: 0 1px 4px rgba(0,0,0,0.25);
}
.sys-sub {
  display: block;
  font-size: 12px;
  color: rgba(255,255,255,0.70);
  margin-top: 6px;
  letter-spacing: 2px;
}

/* 登录卡片 */
.login-card {
  width: 100%;
  background: #fff;
  border-radius: 20px;
  padding: 28px 24px 24px;
  box-shadow: 0 8px 32px rgba(0,0,0,0.18);
}
.card-title {
  font-size: 18px;
  font-weight: 700;
  color: #1B2E1B;
  margin-bottom: 22px;
  display: block;
}

.input-group {
  display: flex;
  align-items: center;
  background: #F5F9F5;
  border-radius: 10px;
  margin-bottom: 14px;
  padding: 0 14px;
  height: 50px;
  border: 1.5px solid #E8F0E8;
  transition: border-color 0.2s;
}
.input-group:focus-within {
  border-color: #4CAF50;
}
.input-icon {
  margin-right: 10px;
  display: flex;
  align-items: center;
}
.input-field {
  flex: 1;
  font-size: 15px;
  color: #1B2E1B;
  background: transparent;
  border: none;
  outline: none;
  height: 48px;
  line-height: 48px;
}

.error-tip {
  background: #FFF3E0;
  border-radius: 8px;
  padding: 8px 12px;
  margin-bottom: 12px;
  font-size: 13px;
  color: #E65100;
}

.login-btn {
  width: 100%;
  height: 50px;
  background: linear-gradient(135deg, #2E7D32, #4CAF50);
  color: #fff;
  border: none;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 4px;
  margin-top: 8px;
  box-shadow: 0 4px 14px rgba(46,125,50,0.40);
}
.login-btn[disabled] { opacity: 0.7; }

.version-text {
  margin-top: 28px;
  font-size: 11px;
  color: rgba(255,255,255,0.50);
  letter-spacing: 1px;
}
</style>
