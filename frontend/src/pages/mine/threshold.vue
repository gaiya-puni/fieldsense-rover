<template>
  <view class="page-container sub-page">
    <view class="content">
      <view class="info-tip">
        <text class="tip-icon">ℹ</text>
        <text class="tip-text">超出阈值时首页将显示异常提醒</text>
      </view>

      <!-- 温度 -->
      <view class="thr-card">
        <view class="thr-header">
          <text class="thr-icon">🌡</text>
          <text class="thr-name" style="color:#FF6B35">温度阈值</text>
          <text class="thr-unit">单位：°C</text>
        </view>
        <view class="input-row">
          <view class="thr-input-group">
            <text class="thr-input-label">下限</text>
            <input class="thr-input" v-model.number="form.temp_min" type="digit" placeholder="5" />
          </view>
          <text class="thr-tilde">~</text>
          <view class="thr-input-group">
            <text class="thr-input-label">上限</text>
            <input class="thr-input" v-model.number="form.temp_max" type="digit" placeholder="35" />
          </view>
        </view>
      </view>

      <!-- 湿度 -->
      <view class="thr-card">
        <view class="thr-header">
          <text class="thr-icon">💧</text>
          <text class="thr-name" style="color:#2196F3">湿度阈值</text>
          <text class="thr-unit">单位：%</text>
        </view>
        <view class="input-row">
          <view class="thr-input-group">
            <text class="thr-input-label">下限</text>
            <input class="thr-input" v-model.number="form.hum_min" type="digit" placeholder="20" />
          </view>
          <text class="thr-tilde">~</text>
          <view class="thr-input-group">
            <text class="thr-input-label">上限</text>
            <input class="thr-input" v-model.number="form.hum_max" type="digit" placeholder="85" />
          </view>
        </view>
      </view>

      <!-- 光照 -->
      <view class="thr-card">
        <view class="thr-header">
          <text class="thr-icon">☀</text>
          <text class="thr-name" style="color:#FFC107">光照阈值</text>
          <text class="thr-unit">单位：lx</text>
        </view>
        <view class="input-row">
          <view class="thr-input-group">
            <text class="thr-input-label">下限</text>
            <input class="thr-input" v-model.number="form.lux_min" type="digit" placeholder="50" />
          </view>
          <text class="thr-tilde">~</text>
          <view class="thr-input-group">
            <text class="thr-input-label">上限</text>
            <input class="thr-input" v-model.number="form.lux_max" type="digit" placeholder="80000" />
          </view>
        </view>
      </view>

      <!-- CO2 -->
      <view class="thr-card">
        <view class="thr-header">
          <text class="thr-icon">🍃</text>
          <text class="thr-name" style="color:#9C27B0">CO₂ 阈值</text>
          <text class="thr-unit">单位：ppm</text>
        </view>
        <view class="input-row single">
          <view class="thr-input-group" style="flex:1">
            <text class="thr-input-label">上限（超出即报警）</text>
            <input class="thr-input" v-model.number="form.co2_max" type="digit" placeholder="1000" />
          </view>
        </view>
      </view>

      <view v-if="errMsg" class="err-tip"><text>{{ errMsg }}</text></view>

      <button class="save-btn" :loading="saving" @click="save">保存设置</button>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { api } from '../../utils/api'
import { useAppStore } from '../../store/index'

const store  = useAppStore()
const saving = ref(false)
const errMsg = ref('')

const form = ref({
  temp_max: 35, temp_min: 5,
  hum_max: 85,  hum_min: 20,
  lux_max: 80000, lux_min: 50,
  co2_max: 1000,
})

onMounted(async () => {
  try {
    const t = store.thresholds || await api.getThresholds()
    Object.assign(form.value, t)
    store.setThresholds(t)
  } catch (_) {}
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

<style scoped>
.page-container { background: #F0F4F0; min-height: 100vh; }
.content { padding: 16px; }

.info-tip {
  display: flex; align-items: center; gap: 8px;
  background: #E8F5E9; border-radius: 10px; padding: 10px 14px; margin-bottom: 14px;
}
.tip-icon { font-size: 16px; }
.tip-text { font-size: 13px; color: #2E7D32; }

.thr-card {
  background: #fff; border-radius: 14px; padding: 14px 16px;
  box-shadow: 0 1px 6px rgba(0,0,0,0.07); margin-bottom: 12px;
}
.thr-header { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
.thr-icon { font-size: 20px; }
.thr-name { font-size: 15px; font-weight: 700; flex: 1; }
.thr-unit { font-size: 12px; color: #9E9E9E; }

.input-row {
  display: flex; align-items: flex-end; gap: 12px;
}
.input-row.single { display: block; }
.thr-tilde { font-size: 18px; color: #9E9E9E; padding-bottom: 10px; }
.thr-input-group { flex: 1; }
.thr-input-label {
  display: block; font-size: 12px; color: #9E9E9E; margin-bottom: 5px;
}
.thr-input {
  width: 100%; height: 44px; background: #F5F9F5;
  border-radius: 9px; padding: 0 12px;
  font-size: 16px; font-weight: 700; color: #1B2E1B;
  border: 1.5px solid #E0EBE0; text-align: center;
}

.err-tip {
  background: #FFEBEE; border-radius: 8px; padding: 9px 12px;
  font-size: 13px; color: #C62828; margin-bottom: 12px;
}

.save-btn {
  width: 100%; height: 52px;
  background: linear-gradient(135deg, #2E7D32, #4CAF50);
  color: #fff; font-size: 16px; font-weight: 700;
  border-radius: 14px; border: none;
  box-shadow: 0 4px 14px rgba(46,125,50,0.35);
}
</style>
