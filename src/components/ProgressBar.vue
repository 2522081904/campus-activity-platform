<template>
  <view class="progress-bar">
    <view v-if="showLabel" class="progress-head">
      <text class="progress-label">{{ label }}</text>
      <text class="progress-value num">{{ percent }}%</text>
    </view>
    <view class="progress-track" :class="'tone-' + tone" :style="{ height: barHeight }">
      <view class="progress-fill" :style="{ width: percent + '%' }"></view>
    </view>
  </view>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  /** 0 - 100 */
  value: { type: Number, default: 0 },
  tone: { type: String, default: 'primary' },
  height: { type: [Number, String], default: 8 },
  showLabel: { type: Boolean, default: false },
  label: { type: String, default: '完成进度' },
});
const percent = computed(() => Math.max(0, Math.min(100, Math.round(Number(props.value) || 0))));
const barHeight = computed(() => (typeof props.height === 'number' ? props.height + 'px' : props.height));
</script>

<style scoped>
.progress-bar { width: 100%; }
.progress-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
.progress-label { font-size: 12px; color: var(--c-text-sub); font-weight: 600; }
.progress-value { font-size: 12px; color: var(--c-text-strong); font-weight: 800; }
.progress-track {
  position: relative;
  width: 100%;
  border-radius: 999px;
  background: #EDF1F8;
  overflow: hidden;
}
.progress-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--tone, #2F6BFF) 0%, var(--tone, #2F6BFF) 55%, rgba(255, 255, 255, 0.55) 130%);
  box-shadow: 0 2px 6px rgba(47, 107, 255, 0.16);
  transition: width 0.65s cubic-bezier(0.22, 0.8, 0.24, 1);
  animation: sgBarGrow 0.8s cubic-bezier(0.22, 0.8, 0.24, 1) both;
  transform-origin: left center;
  min-width: 0;
}
@keyframes sgBarGrow {
  from { transform: scaleX(0); }
  to { transform: scaleX(1); }
}
</style>
