<template>
  <view class="page">
    <view class="tip">
      <AppIcon name="alert" size="32rpx" color="#1F6B4A" />
      <text>超出范围时，首页会显示超限提醒</text>
    </view>

    <view v-for="m in METRICS" :key="m.key" class="card" :style="{ background: m.tile }">
      <view class="head">
        <AppIcon :name="m.icon" size="42rpx" :color="m.color" />
        <text class="name">{{ m.label }}</text>
        <text v-if="store.latest" class="live num">当前 {{ formatMetric(m.key, store.latest[m.key]) }} {{ m.unit }}</text>
      </view>

      <view class="inputs">
        <view v-for="f in fieldsOf(m)" :key="f.key" class="input-group">
          <text class="input-label">{{ f.label }}（{{ m.unit }}）</text>
          <view class="stepper">
            <view class="step-btn" @click="nudge(f.key, -STEP[m.key])">−</view>
            <input class="step-input num" v-model="form[f.key]" type="digit" />
            <view class="step-btn" @click="nudge(f.key, STEP[m.key])">+</view>
          </view>
        </view>
      </view>
    </view>

    <view class="save-wrap">
      <view v-if="errMsg" class="error-tip"><text>{{ errMsg }}</text></view>
      <button class="btn-primary" :loading="saving" :disabled="saving || !ready" @click="save">保存设置</button>
    </view>

    <TabBar current="mine" sub />
  </view>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { api } from '../../utils/api'
import { useAppStore } from '../../store/index'
import { formatMetric } from '../../utils/format'
import { METRICS } from '../../utils/metrics'
import AppIcon from '../../components/AppIcon.vue'
import TabBar from '../../components/TabBar.vue'

const STEP = { temp_c: 1, hum_pct: 1, lux: 100, co2_ppm: 50 }

const store  = useAppStore()
const saving = ref(false)
const ready  = ref(false)      // 读到服务器上的阈值后才允许保存，避免用空表单覆盖
const errMsg = ref('')
const form   = ref({})

function fieldsOf(m) {
  const upper = { key: m.maxKey, label: '上限' }
  return m.minKey ? [{ key: m.minKey, label: '下限' }, upper] : [upper]
}

function nudge(key, delta) {
  form.value[key] = Math.round((Number(form.value[key] || 0) + delta) * 10) / 10
}

/** 校验表单，返回数值形式的阈值；不合法时设置 errMsg 并返回 null。 */
function readForm() {
  const result = {}
  for (const m of METRICS) {
    for (const f of fieldsOf(m)) {
      const raw = form.value[f.key]
      if (raw == null || String(raw).trim() === '' || !Number.isFinite(Number(raw))) {
        errMsg.value = `请填写有效的${m.label}${f.label}`
        return null
      }
      result[f.key] = Number(raw)
    }
    if (m.minKey && result[m.minKey] >= result[m.maxKey]) {
      errMsg.value = `${m.label}下限须小于上限`
      return null
    }
  }
  if (result.co2_max <= 0) {
    errMsg.value = 'CO₂上限须大于 0'
    return null
  }
  return result
}

async function save() {
  errMsg.value = ''
  const values = readForm()
  if (!values) return
  saving.value = true
  try {
    await api.updateThresholds(values)
    store.setThresholds(values)
    uni.showToast({ title: '设置已保存', icon: 'success' })
  } catch (e) {
    errMsg.value = e.message || '保存失败'
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  try {
    if (!store.thresholds) store.setThresholds(await api.getThresholds())
    form.value = { ...store.thresholds }
    ready.value = true
  } catch (e) {
    errMsg.value = `阈值读取失败：${e.message}`
  }
  if (!store.latest) {
    try { store.setLatest(await api.getLatest()) } catch (_) {}
  }
})
</script>

<style lang="scss" scoped>
.page { min-height: calc(100vh - var(--window-top)); padding-top: 24rpx; background: $bg; }
.tip {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin: 0 $page-pad-x;
  padding: 20rpx 24rpx;
  border-radius: $radius-sm;
  background: $primary-soft;
  font-size: 25rpx;
  color: $primary;
}

.head { display: flex; align-items: center; gap: 18rpx; }
.name { flex: 1; font-size: 30rpx; font-weight: 700; color: $text-dark; }
.live { font-size: 27rpx; color: $text-mid; }

.inputs { display: flex; gap: 20rpx; margin-top: 22rpx; }
.input-group { flex: 1; min-width: 0; }
.input-label { display: block; margin-bottom: 10rpx; font-size: 23rpx; color: $text-mid; }
.stepper {
  display: flex;
  align-items: center;
  height: 84rpx;
  padding: 0 8rpx;
  border-radius: $radius-sm;
  background: rgba(255, 255, 255, 0.62);
}
.step-btn {
  width: 60rpx;
  height: 60rpx;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background: $card;
  box-shadow: 0 2rpx 6rpx rgba(23, 41, 31, 0.08);
  font-size: 34rpx;
  color: $primary;
}
.step-btn:active { background: $primary-soft; }
.step-input {
  flex: 1;
  min-width: 0;
  height: 80rpx;
  font-size: 40rpx;
  font-weight: 600;
  text-align: center;
  color: $text-dark;
}

.save-wrap {
  position: sticky;
  bottom: 0;
  margin-top: 12rpx;
  padding: 28rpx $page-pad-x calc(28rpx + env(safe-area-inset-bottom));
  background: linear-gradient(180deg, rgba(239, 243, 234, 0) 0%, $bg 24%);
}
.error-tip { margin-bottom: 16rpx; }

@include wide {
  .page {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 18px;
    align-content: start;
    padding: 28px calc(#{$page-pad-x} + #{$wide-pad}) 40px calc(#{$sidebar} + #{$page-pad-x} + #{$wide-pad});
  }
  .tip, .save-wrap { grid-column: 1 / -1; margin: 0; }
  .tip { font-size: 16px; padding: 14px 18px; }
  .card { margin: 0; padding: 24px 26px; }
  .name { font-size: 20px; }
  .live { font-size: 17px; }
  .input-label { font-size: 15px; }
  .step-btn:hover { background: $primary-soft; }
  .save-wrap { position: static; padding: 6px 0 0; background: none; }
  .btn-primary { width: 260px; }
}
</style>
