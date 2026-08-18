<template>
  <view class="page-container">
    <view class="content">
      <view class="info-tip">
        <AppIcon name="alert" size="32rpx" color="#1F6B4A" />
        <text class="tip-text">超出阈值时首页将显示异常提醒</text>
      </view>

      <view class="thr-card" v-for="item in fields" :key="item.key">
        <view class="thr-header">
          <AppIcon :name="item.icon" size="36rpx" :color="item.color" />
          <view class="thr-titles">
            <text class="thr-name" :style="{ color: item.color }">{{ item.title }}</text>
            <text class="thr-hint">{{ item.hint }}</text>
          </view>
          <text class="thr-live" v-if="liveText(item)">{{ liveText(item) }}</text>
        </view>

        <view v-if="item.single" class="input-row single">
          <view class="thr-input-group">
            <text class="thr-input-label">上限（超出即报警）</text>
            <view class="stepper">
              <view class="step-btn" @click="nudge(item.maxKey, -item.step)">−</view>
              <input class="thr-input" v-model.number="form[item.maxKey]" type="digit" />
              <view class="step-btn" @click="nudge(item.maxKey, item.step)">+</view>
            </view>
          </view>
        </view>
        <view v-else class="input-row">
          <view class="thr-input-group">
            <text class="thr-input-label">下限 · {{ item.unit }}</text>
            <view class="stepper">
              <view class="step-btn" @click="nudge(item.minKey, -item.step)">−</view>
              <input class="thr-input" v-model.number="form[item.minKey]" type="digit" />
              <view class="step-btn" @click="nudge(item.minKey, item.step)">+</view>
            </view>
          </view>
          <text class="thr-tilde">~</text>
          <view class="thr-input-group">
            <text class="thr-input-label">上限 · {{ item.unit }}</text>
            <view class="stepper">
              <view class="step-btn" @click="nudge(item.maxKey, -item.step)">−</view>
              <input class="thr-input" v-model.number="form[item.maxKey]" type="digit" />
              <view class="step-btn" @click="nudge(item.maxKey, item.step)">+</view>
            </view>
          </view>
        </view>
      </view>

      <view v-if="errMsg" class="err-tip"><text>{{ errMsg }}</text></view>
    </view>

    <view class="save-wrap">
      <button class="save-btn" :loading="saving" @click="save">保存设置</button>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { api } from '../../utils/api'
import { useAppStore } from '../../store/index'
import { formatMetric } from '../../utils/format'
import AppIcon from '../../components/AppIcon.vue'

const store  = useAppStore()
const saving = ref(false)
const errMsg = ref('')

const form = ref({
  temp_max: 35, temp_min: 5,
  hum_max: 85,  hum_min: 20,
  lux_max: 80000, lux_min: 50,
  co2_max: 1000,
})

const fields = [
  { key: 'temp', icon: 'temp', color: '#FF6B35', title: '温度阈值', hint: '作物适宜区间', unit: '°C',  minKey: 'temp_min', maxKey: 'temp_max', step: 1,   liveKey: 'temp_c' },
  { key: 'hum',  icon: 'hum',  color: '#2196F3', title: '湿度阈值', hint: '空气湿度区间', unit: '%',   minKey: 'hum_min',  maxKey: 'hum_max',  step: 1,   liveKey: 'hum_pct' },
  { key: 'lux',  icon: 'lux',  color: '#E0A100', title: '光照阈值', hint: '田间光照区间', unit: 'lx',  minKey: 'lux_min',  maxKey: 'lux_max',  step: 100, liveKey: 'lux' },
  { key: 'co2',  icon: 'co2',  color: '#9C27B0', title: 'CO₂ 阈值', hint: '空气质量上限', unit: 'ppm', maxKey: 'co2_max', step: 50,  liveKey: 'co2_ppm', single: true },
]

function liveText(item) {
  const v = store.latest?.[item.liveKey]
  if (v == null) return ''
  return `当前 ${formatMetric(item.liveKey, v)} ${item.unit}`
}

function nudge(key, delta) {
  const next = Number(form.value[key] || 0) + delta
  form.value[key] = Math.round(next * 10) / 10
}

onMounted(async () => {
  try {
    const t = store.thresholds || await api.getThresholds()
    Object.assign(form.value, t)
    store.setThresholds(t)
  } catch (_) {}
  if (!store.latest) {
    try { store.setLatest(await api.getLatest()) } catch (_) {}
  }
})

async function save() {
  errMsg.value = ''
  const f = form.value
  if (f.temp_min >= f.temp_max) { errMsg.value = '温度下限须小于上限'; return }
  if (f.hum_min  >= f.hum_max)  { errMsg.value = '湿度下限须小于上限'; return }
  if (f.lux_min  >= f.lux_max)  { errMsg.value = '光照下限须小于上限'; return }
  if (f.co2_max  <= 0)          { errMsg.value = 'CO₂ 上限须大于 0';   return }

  saving.value = true
  try {
    await api.updateThresholds(f)
    store.setThresholds({ ...f })
    uni.showToast({ title: '设置已保存', icon: 'success' })
  } catch (e) {
    errMsg.value = e.message || '保存失败'
  } finally {
    saving.value = false
  }
}
</script>

<style lang="scss" scoped>
.page-container {
  background: $bg;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
.content { padding: 24rpx $page-pad-x 0; flex: 1; }

.info-tip {
  display: flex;
  align-items: center;
  gap: 12rpx;
  background: $primary-soft;
  border-radius: $radius-sm;
  padding: 18rpx 24rpx;
  margin-bottom: 20rpx;
}
.tip-text { font-size: 24rpx; color: $primary; }

.thr-card {
  background: $card;
  border-radius: $radius-md;
  padding: 24rpx 28rpx;
  box-shadow: $shadow-sm;
  margin-bottom: 20rpx;
}
.thr-header { display: flex; align-items: center; gap: 12rpx; margin-bottom: 20rpx; }
.thr-titles { flex: 1; min-width: 0; }
.thr-name { display: block; font-size: 28rpx; font-weight: 700; }
.thr-hint { display: block; font-size: 20rpx; color: $text-light; margin-top: 2rpx; }
.thr-live { font-size: 20rpx; color: $text-mid; flex-shrink: 0; }

.input-row {
  display: flex;
  align-items: flex-end;
  gap: 16rpx;
}
.input-row.single { display: block; }
.thr-tilde { font-size: 32rpx; color: $text-light; padding-bottom: 16rpx; }
.thr-input-group { flex: 1; }
.thr-input-label {
  display: block;
  font-size: 22rpx;
  color: $text-light;
  margin-bottom: 8rpx;
}
.stepper {
  display: flex;
  align-items: center;
  background: $bg;
  border-radius: $radius-sm;
  border: 2rpx solid $divider;
  overflow: hidden;
}
.step-btn {
  width: 64rpx;
  height: 80rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36rpx;
  color: $primary;
  font-weight: 700;
}
.thr-input {
  flex: 1;
  height: 80rpx;
  font-size: 30rpx;
  font-weight: 700;
  color: $text-dark;
  text-align: center;
  background: transparent;
}

.err-tip {
  background: #FDECEC;
  border-radius: $radius-sm;
  padding: 16rpx 20rpx;
  font-size: 24rpx;
  color: $color-error;
  margin-bottom: 12rpx;
}

.save-wrap {
  position: sticky;
  bottom: 0;
  padding: 16rpx $page-pad-x calc(16rpx + env(safe-area-inset-bottom));
  background: linear-gradient(180deg, rgba(243, 241, 234, 0) 0%, $bg 28%);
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
}
</style>
