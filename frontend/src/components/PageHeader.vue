<template>
  <FieldScene :time="store.latest?.timestamp" :lux="store.latest?.lux" :online="online">
    <view class="header" :style="{ paddingTop: padTop + 'px' }">
      <slot>
        <text class="title">{{ title }}</text>
        <text v-if="sub" class="sub">{{ sub }}</text>
      </slot>
    </view>
  </FieldScene>
</template>

<script setup>
import { computed } from 'vue'
import FieldScene from './FieldScene.vue'
import { useAppStore } from '../store/index'
import { statusBarPad } from '../utils/format'

defineProps({
  title: { type: String, default: '' },
  sub:   { type: String, default: '' },
})

const store = useAppStore()
const padTop = statusBarPad()
// 还没取到过数据时不算离线，避免直接打开页面时小车是灰的
const online = computed(() => (!store.latest && !store.linkError) || store.deviceStatus !== 'offline')
</script>

<style lang="scss" scoped>
.header { padding: 0 $page-pad-x; }
.title { display: block; font-size: 52rpx; font-weight: 800; color: #fff; }
.sub   { display: block; margin-top: 4rpx; font-size: 25rpx; color: rgba(255, 255, 255, 0.9); }

@include wide {
  .header { padding: 14px calc(#{$page-pad-x} + #{$wide-pad}) 0; }
  .title { font-size: 40px; }
}
</style>
