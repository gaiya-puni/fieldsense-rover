<template>
  <view class="page-header" :style="{ paddingTop: padTop + 'px' }">
    <view class="field-lines" />
    <view class="header-row">
      <view class="header-titles">
        <text class="header-title">{{ title }}</text>
        <text v-if="sub" class="header-sub">{{ sub }}</text>
      </view>
      <slot name="right" />
    </view>
    <slot />
  </view>
</template>

<script setup>
import { statusBarPad } from '../utils/format'

defineProps({
  title: { type: String, required: true },
  sub:   { type: String, default: '' },
})

const padTop = statusBarPad()
</script>

<style lang="scss" scoped>
.page-header {
  position: relative;
  background: linear-gradient(160deg, $primary-dark 0%, $primary 72%);
  padding: 8rpx $page-pad-x 28rpx;
  overflow: hidden;
}
.field-lines {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background-image:
    repeating-linear-gradient(
      90deg,
      rgba(196, 163, 90, 0.08) 0,
      rgba(196, 163, 90, 0.08) 2rpx,
      transparent 2rpx,
      transparent 48rpx
    );
}
.header-row {
  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20rpx;
}
.header-title {
  display: block;
  font-size: 40rpx;
  font-weight: 700;
  color: #fff;
  letter-spacing: 1rpx;
}
.header-sub {
  display: block;
  margin-top: 6rpx;
  font-size: 22rpx;
  color: rgba(255, 255, 255, 0.72);
  letter-spacing: 2rpx;
}
</style>
