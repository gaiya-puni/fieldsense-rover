<template>
  <view class="login-page">
    <FieldScene size="fill">
      <view class="intro" :style="{ paddingTop: padTop + 'px' }">
        <text class="sys-name">环境数据监测</text>
        <text class="sys-name">与管理系统</text>
        <text class="sys-sub">农业测绘智能巡检</text>
      </view>
    </FieldScene>

    <view class="sheet form">
      <view class="field">
        <AppIcon name="user" size="36rpx" color="#4F6156" />
        <input
          class="field-input"
          v-model="username"
          placeholder="请输入账号"
          placeholder-style="color:#8C9A91"
          :disabled="loading"
        />
      </view>
      <view class="field">
        <AppIcon name="lock" size="36rpx" color="#4F6156" />
        <input
          class="field-input"
          v-model="password"
          placeholder="请输入密码"
          placeholder-style="color:#8C9A91"
          :password="!showPwd"
          :disabled="loading"
          @confirm="handleLogin"
        />
        <view class="field-eye" @click="showPwd = !showPwd">
          <AppIcon :name="showPwd ? 'eye-off' : 'eye'" size="36rpx" color="#4F6156" />
        </view>
      </view>

      <view v-if="errorMsg" class="error-tip">
        <AppIcon name="alert" size="30rpx" color="#BE3230" />
        <text>{{ errorMsg }}</text>
      </view>

      <button class="btn-primary" :loading="loading" :disabled="loading" @click="handleLogin">
        {{ loading ? '登录中…' : '登录' }}
      </button>
      <text class="version">v1.0.0 · 农业测绘智能小车</text>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { useAppStore } from '../../store/index'
import { api } from '../../utils/api'
import { statusBarPad } from '../../utils/format'
import AppIcon from '../../components/AppIcon.vue'
import FieldScene from '../../components/FieldScene.vue'

const store    = useAppStore()
const padTop   = statusBarPad()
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
.login-page { min-height: 100vh; display: flex; flex-direction: column; background: $bg; }
.intro { padding: 0 48rpx; min-height: 620rpx; }
.sys-name { display: block; font-size: 72rpx; font-weight: 800; line-height: 1.22; color: #fff; }
.sys-name:first-child { margin-top: 72rpx; }
.sys-sub  { display: block; margin-top: 16rpx; font-size: 30rpx; color: rgba(255, 255, 255, 0.92); }
.form {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
  padding: 52rpx 48rpx calc(36rpx + env(safe-area-inset-bottom));
}
.btn-primary { margin-top: 8rpx; }
.version { text-align: center; font-size: 23rpx; color: $text-light; }

@include wide {
  .login-page { position: relative; min-height: max(100vh, 600px); }
  .intro { padding: 4vh 5vw 0; }
  .sys-name { font-size: clamp(44px, 4.4vw, 76px); }
  .sys-name:first-child { margin-top: 24px; }
  .sys-sub { font-size: 21px; }
  .form {
    position: absolute;
    top: 50%;
    right: clamp(32px, 9vw, 190px);
    width: 400px;
    margin: 0;
    padding: 40px 36px 28px;
    gap: 18px;
    border-radius: 32px;
    transform: translateY(-50%);
  }
}
</style>
