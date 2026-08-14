<template>
  <view class="page-container sub-page">
    <view class="content">
      <view class="form-card">
        <text class="form-title">修改密码</text>
        <text class="form-desc">请输入原密码及新密码</text>

        <view class="input-group">
          <text class="input-label">原密码</text>
          <input class="input-field" v-model="oldPwd" :password="true" placeholder="请输入原密码" placeholder-style="color:#BDBDBD" />
        </view>
        <view class="input-group">
          <text class="input-label">新密码</text>
          <input class="input-field" v-model="newPwd" :password="true" placeholder="请输入新密码（至少6位）" placeholder-style="color:#BDBDBD" />
        </view>
        <view class="input-group">
          <text class="input-label">确认新密码</text>
          <input class="input-field" v-model="confirmPwd" :password="true" placeholder="再次输入新密码" placeholder-style="color:#BDBDBD" />
        </view>

        <view v-if="errMsg" class="err-tip"><text>{{ errMsg }}</text></view>

        <button class="save-btn" :loading="loading" @click="submit">保存修改</button>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { api } from '../../utils/api'
import { useAppStore } from '../../store/index'

const store      = useAppStore()
const oldPwd     = ref('')
const newPwd     = ref('')
const confirmPwd = ref('')
const errMsg     = ref('')
const loading    = ref(false)

async function submit() {
  errMsg.value = ''
  if (!oldPwd.value)               { errMsg.value = '请输入原密码';          return }
  if (newPwd.value.length < 6)     { errMsg.value = '新密码至少6位';          return }
  if (newPwd.value !== confirmPwd.value) { errMsg.value = '两次密码不一致';   return }

  loading.value = true
  try {
    await api.changePassword(oldPwd.value, newPwd.value)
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

<style scoped>
.page-container { background: #F0F4F0; min-height: 100vh; }
.sub-page { padding-top: 0; }
.content  { padding: 20px 16px; }

.form-card {
  background: #fff; border-radius: 16px;
  padding: 24px 20px; box-shadow: 0 2px 10px rgba(0,0,0,0.08);
}
.form-title { display: block; font-size: 18px; font-weight: 700; color: #1B2E1B; margin-bottom: 4px; }
.form-desc  { display: block; font-size: 13px; color: #9E9E9E; margin-bottom: 22px; }

.input-group { margin-bottom: 16px; }
.input-label {
  display: block; font-size: 13px; color: #616161;
  font-weight: 500; margin-bottom: 6px;
}
.input-field {
  width: 100%; height: 48px; background: #F5F9F5;
  border-radius: 10px; padding: 0 14px;
  font-size: 15px; color: #1B2E1B;
  border: 1.5px solid #E0EBE0;
}

.err-tip {
  background: #FFEBEE; border-radius: 8px; padding: 9px 12px;
  font-size: 13px; color: #C62828; margin-bottom: 14px;
}

.save-btn {
  width: 100%; height: 50px;
  background: linear-gradient(135deg, #2E7D32, #4CAF50);
  color: #fff; font-size: 16px; font-weight: 700;
  border-radius: 12px; border: none;
  box-shadow: 0 4px 14px rgba(46,125,50,0.35);
  margin-top: 4px;
}
</style>
