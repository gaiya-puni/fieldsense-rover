<template>
  <view class="status-badge" :class="status">
    <view class="status-dot" />
    <text>{{ label }}</text>
  </view>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  status: { type: String, default: 'offline' },
})

const LABELS = { online: '设备在线', offline: '设备离线', error: '设备异常' }
const label = computed(() => LABELS[props.status] ?? LABELS.offline)
</script>

<style lang="scss" scoped>
.status-badge {
  display: flex;
  align-items: center;
  gap: 12rpx;
  padding: 10rpx 20rpx;
  border-radius: 999rpx;
  background: rgba(9, 40, 26, 0.34);
  color: #fff;
  font-size: 24rpx;
  font-weight: 600;
  flex-shrink: 0;
}
.status-dot {
  width: 14rpx;
  height: 14rpx;
  border-radius: 50%;
  background: #B9C4BD;
}
.online .status-dot {
  background: #6FE3A1;
  animation: ripple 2s infinite;
}
.error .status-dot { background: #FF8A80; }
@keyframes ripple {
  0%   { box-shadow: 0 0 0 0 rgba(111, 227, 161, 0.6); }
  70%  { box-shadow: 0 0 0 12rpx rgba(111, 227, 161, 0); }
  100% { box-shadow: 0 0 0 0 rgba(111, 227, 161, 0); }
}
</style>
