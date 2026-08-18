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

const LABELS = { online: '在线', offline: '离线', error: '异常', over: '超限' }
const label = computed(() => LABELS[props.status] ?? '离线')
</script>

<style lang="scss" scoped>
.status-badge {
  display: flex;
  align-items: center;
  gap: 8rpx;
  padding: 8rpx 18rpx;
  border-radius: 999rpx;
  font-size: 24rpx;
  font-weight: 700;
  flex-shrink: 0;
}
.status-badge.online {
  background: rgba(165, 214, 167, 0.28);
  color: #D4F5DC;
}
.status-badge.offline {
  background: rgba(255, 255, 255, 0.14);
  color: #D5D8D0;
}
.status-badge.error,
.status-badge.over {
  background: rgba(214, 69, 69, 0.28);
  color: #FFD4D4;
}
.status-dot {
  width: 12rpx;
  height: 12rpx;
  border-radius: 50%;
  background: currentColor;
  animation: pulse 2s infinite;
}
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}
</style>
