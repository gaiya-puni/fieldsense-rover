<template>
  <view class="tab-bar">
    <view
      v-for="item in tabs"
      :key="item.page"
      class="tab-item"
      :class="{ active: current === item.page }"
      @click="go(item.page)"
    >
      <view class="tab-icon-wrap">
        <AppIcon
          :name="item.icon"
          size="44rpx"
          :color="current === item.page ? '#1F6B4A' : '#8A968A'"
        />
      </view>
      <text class="tab-label">{{ item.label }}</text>
    </view>
  </view>
</template>

<script setup>
import AppIcon from './AppIcon.vue'

const props = defineProps({
  current: { type: String, default: 'index' },
})

const tabs = [
  { page: 'index',   label: '首页', icon: 'home' },
  { page: 'chart',   label: '图表', icon: 'chart' },
  { page: 'records', label: '记录', icon: 'record' },
  { page: 'mine',    label: '我的', icon: 'user' },
]

const pageMap = {
  index:   '/pages/index/index',
  chart:   '/pages/chart/chart',
  records: '/pages/records/records',
  mine:    '/pages/mine/mine',
}

function go(page) {
  if (page === props.current) return
  uni.reLaunch({ url: pageMap[page] })
}
</script>

<style lang="scss" scoped>
.tab-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: $tabbar-height;
  background: $card;
  display: flex;
  align-items: flex-start;
  box-shadow: 0 -4rpx 20rpx rgba(27, 46, 27, 0.08);
  z-index: 999;
  padding-bottom: env(safe-area-inset-bottom);
  border-top: 1rpx solid $divider;
}
.tab-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4rpx;
  padding-top: 12rpx;
  color: $text-light;
}
.tab-item.active { color: $primary; }
.tab-icon-wrap {
  width: 72rpx;
  height: 52rpx;
  border-radius: 999rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.tab-item.active .tab-icon-wrap {
  background: $primary-soft;
}
.tab-label {
  font-size: 20rpx;
  font-weight: 500;
  line-height: 1;
}
.tab-item.active .tab-label { font-weight: 700; }
</style>
