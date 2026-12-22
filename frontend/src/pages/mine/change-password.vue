<template>
  <view class="page">
    <view class="card">
      <view v-for="f in fields" :key="f.key" class="group">
        <text class="label">{{ f.label }}</text>
        <view class="field">
          <AppIcon name="lock" size="36rpx" color="#6C7B71" />
          <input
            class="field-input"
            v-model="form[f.key]"
            :password="!show[f.key]"
            :placeholder="f.placeholder"
            placeholder-style="color:#A3AFA7"
          />
          <view class="field-eye" @click="show[f.key] = !show[f.key]">
            <AppIcon :name="show[f.key] ? 'eye-off' : 'eye'" size="36rpx" color="#6C7B71" />
          </view>
        </view>
      </view>

      <view v-if="errMsg" class="error-tip"><text>{{ errMsg }}</text></view>
      <button class="btn-primary" :loading="loading" :disabled="loading" @click="submit">保存修改</button>
      <text class="note">修改成功后需要用新密码重新登录</text>
    </view>

    <TabBar current="mine" sub />
  </view>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { api } from '../../utils/api'
import { useAppStore } from '../../store/index'
import AppIcon from '../../components/AppIcon.vue'
import TabBar from '../../components/TabBar.vue'

const fields = [
  { key: 'old',     label: '原密码',     placeholder: '请输入原密码' },
  { key: 'next',    label: '新密码',     placeholder: '至少 6 位' },
  { key: 'confirm', label: '确认新密码', placeholder: '再次输入新密码' },
]

const store   = useAppStore()
const form    = reactive({ old: '', next: '', confirm: '' })
const show    = reactive({ old: false, next: false, confirm: false })
const errMsg  = ref('')
const loading = ref(false)

async function submit() {
  errMsg.value = ''
  if (!form.old)                  { errMsg.value = '请输入原密码';   return }
  if (form.next.length < 6)       { errMsg.value = '新密码至少 6 位'; return }
  if (form.next !== form.confirm) { errMsg.value = '两次密码不一致'; return }

  loading.value = true
  try {
    await api.changePassword(form.old, form.next)
    uni.showToast({ title: '密码修改成功', icon: 'success' })
    setTimeout(() => {
      store.logout()
    }, 1500)
  } catch (e) {
    errMsg.value = e.message || '修改失败'
  } finally {
    loading.value = false
  }
}
</script>

<style lang="scss" scoped>
.page  { min-height: calc(100vh - var(--window-top)); padding-top: 8rpx; background: $bg; }
.group { margin-bottom: 28rpx; }
.label { display: block; margin-bottom: 12rpx; font-size: 26rpx; font-weight: 600; color: $text-dark; }
.error-tip { margin-bottom: 24rpx; }
.note  { display: block; margin-top: 20rpx; text-align: center; font-size: 23rpx; color: $text-light; }

@include wide {
  .page { padding: 40px 32px 40px calc(#{$sidebar} + 32px); }
  .card { max-width: 520px; margin: 0 auto; padding: 32px; }
}
</style>
