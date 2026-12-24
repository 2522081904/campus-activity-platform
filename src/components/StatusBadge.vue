<template>
  <view class="status-badge" :class="['tone-' + resolvedTone, 'is-' + size]">
    <view v-if="dot" class="status-dot"></view>
    <text class="status-text">{{ resolvedLabel }}</text>
  </view>
</template>

<script setup>
import { computed } from 'vue';
import { getActivityStatusMeta, getRegistrationStatusMeta } from '../utils/status.js';

const props = defineProps({
  /** 状态值：活动状态（published/draft/...）或报名状态（pending/approved/...） */
  status: { type: String, default: '' },
  /** 'registration'（默认）或 'activity' */
  type: { type: String, default: 'registration' },
  /** 直接指定文案（优先级最高） */
  text: { type: String, default: '' },
  /** text 的别名，便于 :label="info.stateLabel" 使用 */
  label: { type: String, default: '' },
  /** 直接指定色调，可配合 text 展示自定义状态（如 名额紧张 / 报名中） */
  tone: { type: String, default: '' },
  dot: { type: Boolean, default: true },
  size: { type: String, default: 'sm' },
});

const meta = computed(() => {
  if (props.tone) return { label: props.text || props.label || props.status || '', tone: props.tone };
  return props.type === 'activity' ? getActivityStatusMeta(props.status) : getRegistrationStatusMeta(props.status);
});
const resolvedLabel = computed(() => props.text || props.label || meta.value.label);
const resolvedTone = computed(() => props.tone || meta.value.tone || 'muted');
</script>

<style scoped>
.status-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  flex-shrink: 0;
  height: 24px;
  padding: 0 10px;
  border-radius: 999px;
  background: var(--tone-soft, #EEF1F6);
  color: var(--tone-strong, #5B6472);
  line-height: 1;
  white-space: nowrap;
}
.status-badge.is-md { height: 28px; padding: 0 12px; }
.status-badge.is-lg { height: 32px; padding: 0 14px; }
.status-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--tone, #7C8799);
  flex-shrink: 0;
}
.status-text {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.2px;
}
.is-md .status-text { font-size: 12px; }
.is-lg .status-text { font-size: 13px; }
</style>
