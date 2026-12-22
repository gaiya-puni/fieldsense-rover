<template>
  <view class="tab-dock" :class="{ sub }">
    <view class="brand">
      <view class="brand-icon"><image class="brand-rover" :src="ROVER_ICON" mode="aspectFit" /></view>
      <text class="brand-name">环境数据监测</text>
      <text class="brand-sub">农业测绘智能巡检</text>
    </view>
    <view class="tab-bar">
      <view
        v-for="item in tabs"
        :key="item.page"
        class="tab-item"
        :class="{ active: current === item.page }"
        @click="go(item.page)"
      >
        <AppIcon
          :name="item.icon"
          size="40rpx"
          :color="current === item.page ? '#12291F' : '#A9BDB1'"
        />
        <text class="tab-label">{{ item.label }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import AppIcon from './AppIcon.vue'
import { ROVER_ICON } from '../utils/scene'

const props = defineProps({
  current: { type: String, default: 'index' },
  sub:     { type: Boolean, default: false },      // 二级页面：手机上不显示，电脑上仍保留侧栏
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
  if (page === props.current && !props.sub) return
  uni.reLaunch({ url: pageMap[page] })
}
</script>

<style lang="scss" scoped>
.tab-dock {
  position: fixed;
  left: var(--window-left, 0px);
  right: var(--window-right, 0px);
  bottom: 0;
  z-index: 999;
  padding: 0 32rpx calc(24rpx + env(safe-area-inset-bottom));
  background: linear-gradient(180deg, transparent 58rpx, $bg 58rpx);      /* 导航下方不露出滚动内容 */
  pointer-events: none;
}
.tab-bar {
  display: flex;
  height: 116rpx;
  padding: 12rpx;
  border-radius: 58rpx;
  background: $panel;
  box-shadow: 0 0 0 10rpx $bg;      /* 外圈与页面同色，和下方深色面板分开 */
  pointer-events: auto;
}
.tab-item {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10rpx;
  border-radius: 46rpx;
  color: $panel-text;
  transition: flex 0.25s ease;
}
.tab-item.active { flex: 1.25; background: $wheat; color: $panel; }
.tab-label { font-size: 26rpx; font-weight: 700; }
.brand { display: none; }
.tab-dock.sub { display: none; }

@include wide {
  .tab-dock, .tab-dock.sub {
    display: block;
    top: 0;
    right: auto;
    width: $sidebar;
    padding: 28px 16px;
    background: $panel;
    pointer-events: auto;
  }
  .brand { display: block; padding: 0 8px 28px; }
  .brand-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 76px;
    height: 64px;
    margin-bottom: 14px;
    border-radius: 20px;
    background: #CFE3D2;
  }
  .brand-rover { width: 58px; height: 42px; }
  .brand-name { display: block; font-size: 20px; font-weight: 800; color: #fff; }
  .brand-sub  { display: block; margin-top: 2px; font-size: 13px; color: $panel-text; }

  .tab-bar { flex-direction: column; gap: 6px; height: auto; padding: 0; border-radius: 0; box-shadow: none; }
  .tab-item, .tab-item.active { flex: none; justify-content: flex-start; gap: 12px; height: 50px; padding: 0 16px; border-radius: 16px; }
  .tab-item:not(.active):hover { background: rgba(255, 255, 255, 0.07); }
  .tab-label { font-size: 16px; }
}
</style>
