<template>
  <view class="page-container">
    <view class="content">
      <view class="form-card">
        <text class="form-title">修改密码</text>
        <text class="form-desc">请输入原密码及新密码</text>

        <view class="input-group">
          <text class="input-label">原密码</text>
          <view class="input-wrap">
            <AppIcon name="lock" size="36rpx" color="#8A968A" />
            <input
              class="input-field"
              v-model="oldPwd"
              :password="!show.old"
              placeholder="请输入原密码"
              placeholder-style="color:#C4BEB0"
            />
            <view class="eye-btn" @click="show.old = !show.old">
              <AppIcon :name="show.old ? 'eye-off' : 'eye'" size="36rpx" color="#8A968A" />
            </view>
          </view>
        </view>

        <view class="input-group">
          <text class="input-label">新密码</text>
          <view class="input-wrap">
            <AppIcon name="lock" size="36rpx" color="#8A968A" />
            <input
              class="input-field"
              v-model="newPwd"
              :password="!show.next"
              placeholder="请输入新密码（至少6位）"
              placeholder-style="color:#C4BEB0"
            />
            <view class="eye-btn" @click="show.next = !show.next">
              <AppIcon :name="show.next ? 'eye-off' : 'eye'" size="36rpx" color="#8A968A" />
            </view>
          </view>
        </view>

        <view class="input-group">
          <text class="input-label">确认新密码</text>
          <view class="input-wrap">
            <AppIcon name="lock" size="36rpx" color="#8A968A" />
            <input
              class="input-field"
              v-model="confirmPwd"
              :password="!show.confirm"
              placeholder="再次输入新密码"
              placeholder-style="color:#C4BEB0"
            />
            <view class="eye-btn" @click="show.confirm = !show.confirm">
              <AppIcon :name="show.confirm ? 'eye-off' : 'eye'" size="36rpx" color="#8A968A" />
            </view>
          </view>
        </view>

        <view v-if="errMsg" class="err-tip"><text>{{ errMsg }}</text></view>

        <button class="save-btn" :loading="loading" @click="submit">保存修改</button>
      </view>
    </view>
  </view>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { api } from '../../utils/api'
import { useAppStore } from '../../store/index'
import AppIcon from '../../components/AppIcon.vue'

const store      = useAppStore()
const oldPwd     = ref('')
const newPwd     = ref('')
const confirmPwd = ref('')
const errMsg     = ref('')
const loading    = ref(false)
const show       = reactive({ old: false, next: false, confirm: false })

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

<style lang="scss" scoped>
.page-container { background: $bg; min-height: 100vh; }
.content  { padding: 32rpx $page-pad-x; }

.form-card {
  background: $card;
  border-radius: $radius-lg;
  padding: 40rpx 36rpx;
  box-shadow: $shadow-md;
}
.form-title { display: block; font-size: 36rpx; font-weight: 700; color: $text-dark; margin-bottom: 8rpx; }
.form-desc  { display: block; font-size: 24rpx; color: $text-light; margin-bottom: 36rpx; }

.input-group { margin-bottom: 28rpx; }
.input-label {
  display: block;
  font-size: 24rpx;
  color: $text-mid;
  font-weight: 500;
  margin-bottom: 10rpx;
}
.input-wrap {
  display: flex;
  align-items: center;
  gap: 16rpx;
  height: 96rpx;
  background: $bg;
  border-radius: $radius-sm;
  padding: 0 24rpx;
  border: 2rpx solid $divider;
}
.input-field {
  flex: 1;
  font-size: 28rpx;
  color: $text-dark;
  height: 96rpx;
  background: transparent;
}
.eye-btn { padding: 8rpx; }

.err-tip {
  background: #FDECEC;
  border-radius: $radius-sm;
  padding: 16rpx 20rpx;
  font-size: 24rpx;
  color: $color-error;
  margin-bottom: 24rpx;
}

.save-btn {
  width: 100%;
  height: 96rpx;
  background: $primary;
  color: #fff;
  font-size: 32rpx;
  font-weight: 700;
  border-radius: $radius-md;
  border: none;
  box-shadow: 0 8rpx 24rpx rgba(31, 107, 74, 0.32);
  margin-top: 8rpx;
}
</style>
