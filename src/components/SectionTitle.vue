<template>
  <view class="section-title">
    <view class="section-main">
      <view class="section-mark"></view>
      <view class="section-texts">
        <text class="section-title-text">{{ title }}</text>
        <text v-if="subtitle" class="section-sub">{{ subtitle }}</text>
      </view>
    </view>
    <view v-if="moreText" class="section-more" hover-class="tap-pressed" @click="$emit('more')">
      <text class="section-more-text">{{ moreText }}</text>
      <view class="section-more-arrow"></view>
    </view>
    <slot name="right"></slot>
  </view>
</template>

<script setup>
defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  moreText: { type: String, default: '' },
});
defineEmits(['more']);
</script>

<style scoped>
.section-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin: 24px 0 13px;
}
.section-main { display: flex; align-items: flex-start; gap: 9px; min-width: 0; flex: 1; }
.section-mark {
  width: 4px;
  height: 17px;
  margin-top: 3px;
  border-radius: 4px;
  background: linear-gradient(180deg, #2F6BFF 0%, #0FA99A 100%);
  flex-shrink: 0;
}
.section-texts { display: flex; flex-direction: column; min-width: 0; }
.section-title-text {
  font-size: 18px;
  font-weight: 800;
  color: var(--c-text-strong);
  line-height: 1.35;
  letter-spacing: 0.1px;
}
.section-sub {
  display: block;
  margin-top: 3px;
  font-size: 12px;
  color: var(--c-text-weak);
  line-height: 1.5;
}
.section-more {
  display: flex;
  align-items: center;
  gap: 3px;
  flex-shrink: 0;
  padding: 6px 2px 6px 8px;
  color: var(--c-text-sub);
  transition: opacity 0.18s ease;
}
.section-more:active { opacity: 0.6; }
.section-more-text { font-size: 12px; font-weight: 600; }
.section-more-arrow {
  width: 6px;
  height: 6px;
  border-top: 1.6px solid var(--c-text-sub);
  border-right: 1.6px solid var(--c-text-sub);
  transform: rotate(45deg);
  margin-left: 1px;
}
</style>
