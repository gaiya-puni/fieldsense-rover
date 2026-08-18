<template>
  <view class="empty">
    <AppIcon name="empty" size="88rpx" color="#C4BEB0" />
    <text class="empty-text">{{ text }}</text>
    <view v-if="action" class="empty-btn" @click="$emit('action')">
      <text>{{ action }}</text>
    </view>
  </view>
</template>

<script setup>
import AppIcon from './AppIcon.vue'

defineProps({
  text:   { type: String, default: '暂无数据' },
  action: { type: String, default: '' },
})
defineEmits(['action'])
</script>

<style lang="scss" scoped>
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80rpx 40rpx;
  gap: 16rpx;
}
.empty-text {
  font-size: 26rpx;
  color: $text-light;
  text-align: center;
}
.empty-btn {
  margin-top: 8rpx;
  padding: 12rpx 32rpx;
  border-radius: 999rpx;
  background: $primary-soft;
  color: $primary;
  font-size: 24rpx;
  font-weight: 600;
}
</style>
