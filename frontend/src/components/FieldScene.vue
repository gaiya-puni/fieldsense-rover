<template>
  <view class="scene" :class="[size, scene.phase]" :style="{ background: scene.sky }">
    <image v-if="scene.stars" class="stars" :src="scene.stars" mode="scaleToFill" />
    <view class="orb" :style="scene.orb" />
    <template v-if="scene.phase !== 'night'">
      <image class="cloud a" :src="CLOUD" mode="aspectFit" />
      <image class="cloud b" :src="CLOUD" mode="aspectFit" />
    </template>
    <image class="ground" :src="scene.ground" mode="scaleToFill" />

    <view class="rover-spot">
      <view class="rover" :class="{ off: !online }">
        <view v-if="scene.lamp && online" class="beam" />
        <view class="shadow" />
        <view v-if="online" class="signal" />
        <image class="body" :src="ROVER" mode="aspectFit" />
        <image class="wheel rear" :src="WHEEL" mode="aspectFit" />
        <image class="wheel front" :src="WHEEL" mode="aspectFit" />
      </view>
    </view>

    <view class="content"><slot /></view>
  </view>
</template>

<script setup>
import { computed } from 'vue'
import { buildScene, CLOUD, ROVER, WHEEL } from '../utils/scene'
import { parseTs } from '../utils/format'

const props = defineProps({
  size:   { type: String, default: 'compact' },    // home | compact | fill
  time:   { type: String, default: '' },           // 采集时间；没有时按手机当前时间
  lux:    { type: Number, default: null },
  online: { type: Boolean, default: true },
})

const hour = computed(() => {
  const d = parseTs(props.time) || new Date()
  return d.getHours() + Math.floor(d.getMinutes() / 10) / 6      // 每 10 分钟更新一次画面即可
})
const scene = computed(() => buildScene(hour.value, props.lux))
</script>

<style lang="scss" scoped>
.scene { position: relative; overflow: hidden; }
.home    { height: 640rpx; }
.compact { height: 340rpx; }
.fill    { flex: 1; }

.stars { position: absolute; left: 0; top: 0; width: 100%; height: 420rpx; }
.orb {
  position: absolute;
  width: 84rpx;
  height: 84rpx;
  margin: -42rpx 0 0 -42rpx;
  border-radius: 50%;
  box-shadow: 0 0 0 38rpx currentColor, 0 0 90rpx 30rpx currentColor;
}
.compact .orb { width: 60rpx; height: 60rpx; margin-top: -76rpx; }

.cloud { position: absolute; opacity: 0.35; }
.cloud.a { width: 200rpx; height: 80rpx; top: 30%; left: 52%; animation: drift 38s linear infinite alternate; }
.cloud.b { width: 130rpx; height: 52rpx; top: 46%; left: 8%;  animation: drift 52s linear infinite alternate-reverse; }
.overcast .cloud { opacity: 0.6; }
.overcast .cloud.a { width: 330rpx; height: 132rpx; }
.overcast .cloud.b { width: 260rpx; height: 104rpx; }
@keyframes drift { to { transform: translateX(90rpx); } }

.ground { position: absolute; left: 0; bottom: 0; width: 100%; height: 330rpx; }
.compact .ground { height: 210rpx; }
.fill .ground { height: 400rpx; }

/* 小车 */
.rover-spot {
  position: absolute;
  right: 96rpx;
  bottom: 116rpx;
  width: 240rpx;
  height: 142rpx;
  transform-origin: right bottom;
}
.compact .rover-spot { right: 48rpx; bottom: 84rpx; transform: scale(0.6); }
.fill .rover-spot { right: 170rpx; bottom: 130rpx; transform: scale(1.4); }
.rover {
  position: relative;
  width: 240rpx;
  height: 142rpx;
  animation: arrive 2.2s cubic-bezier(0.2, 0.7, 0.2, 1) both;
}
.body { position: absolute; left: 0; top: 0; width: 240rpx; height: 142rpx; }
.wheel {
  position: absolute;
  bottom: -2rpx;
  width: 56rpx;
  height: 56rpx;
  animation: roll 2.2s cubic-bezier(0.2, 0.7, 0.2, 1) both;
}
.wheel.rear  { left: 46rpx; }
.wheel.front { left: 134rpx; }
.shadow {
  position: absolute;
  left: 24rpx;
  bottom: -10rpx;
  width: 190rpx;
  height: 20rpx;
  border-radius: 50%;
  background: rgba(8, 20, 14, 0.32);
}
.signal {
  position: absolute;
  left: 52rpx;
  top: 13rpx;
  width: 88rpx;
  height: 88rpx;
  margin: -44rpx 0 0 -44rpx;
  border-radius: 50%;
  background: rgba(255, 214, 120, 0.8);
  opacity: 0;
  animation: signal 2.4s ease-out 2s infinite;
}
.beam {
  position: absolute;
  left: 198rpx;
  top: 40rpx;
  width: 300rpx;
  height: 104rpx;
  background: linear-gradient(90deg, rgba(255, 240, 180, 0.55), rgba(255, 240, 180, 0));
  clip-path: polygon(0 34%, 100% 0, 100% 100%, 0 44%);
}
.rover.off { filter: grayscale(1) brightness(0.72); animation: none; }
.rover.off .wheel { animation: none; }

@keyframes arrive { from { transform: translateX(-560rpx); } }
@keyframes roll { from { transform: rotate(-1080deg); } }
@keyframes signal {
  0%        { transform: scale(0.1); opacity: 0.9; }
  70%, 100% { transform: scale(1); opacity: 0; }
}
.content { position: relative; height: 100%; }

@include wide {
  .home    { height: clamp(300px, 37.5vh, 460px); }
  .compact { height: 210px; }
  .home .ground    { height: 196px; }
  .compact .ground { height: 150px; }
  .fill .ground    { height: 42vh; }
  .stars { height: 100%; }
  .fill .stars { height: 50%; }
  .orb, .compact .orb { width: 64px; height: 64px; margin: -56px 0 0 -32px; }
  .home .orb { margin-top: -86px; }
  .cloud.a { width: 210px; height: 84px; }
  .cloud.b { width: 140px; height: 56px; left: 34%; }

  .home .rover-spot    { right: 15%; bottom: 66px; transform: scale(1.35); }
  .compact .rover-spot { right: 12%; bottom: 52px; transform: scale(0.85); }

  /* 登录页：右侧是登录框，小车和日月放左边 */
  .fill .orb { margin-left: -30vw; }
  .fill .rover-spot { right: auto; left: 20%; bottom: 17vh; transform: scale(2); transform-origin: left bottom; }
}

@media (prefers-reduced-motion: reduce) {
  .rover, .wheel, .cloud, .signal { animation: none; }
}
</style>
