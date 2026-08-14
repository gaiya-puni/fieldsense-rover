<template>
  <view class="tab-bar">
    <view
      v-for="item in tabs"
      :key="item.page"
      class="tab-item"
      :class="{ active: current === item.page }"
      @click="go(item.page)"
    >
      <view class="tab-icon" v-html="item.icon" />
      <text class="tab-label">{{ item.label }}</text>
    </view>
  </view>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  current: { type: String, default: 'index' }
})

const tabs = [
  {
    page: 'index',
    label: '首页',
    icon: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>`,
  },
  {
    page: 'chart',
    label: '图表',
    icon: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3.5 18.5l6-6 4 4L22 6.92M22 6.92V12m0-5.08H17"/></svg>`,
  },
  {
    page: 'records',
    label: '记录',
    icon: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm-1 1.5L18.5 9H13V3.5zM8 13h8v1.5H8V13zm0 3h8v1.5H8V16zm0-6h5v1.5H8V10z"/></svg>`,
  },
  {
    page: 'mine',
    label: '我的',
    icon: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z"/></svg>`,
  },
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

<style scoped>
.tab-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: 64px;
  background: #fff;
  display: flex;
  align-items: center;
  box-shadow: 0 -1px 8px rgba(0,0,0,0.10);
  z-index: 999;
  padding-bottom: env(safe-area-inset-bottom);
}
.tab-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  cursor: pointer;
  transition: color 0.2s;
  color: #9E9E9E;
  padding: 6px 0;
}
.tab-item.active {
  color: #2E7D32;
}
.tab-icon {
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.tab-icon :deep(svg) {
  width: 22px;
  height: 22px;
  fill: currentColor;
}
.tab-label {
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
}
</style>
