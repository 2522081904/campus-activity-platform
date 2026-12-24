<template>
  <view class="empty-state">
    <view class="empty-art">
      <view class="empty-art-glow"></view>
      <text class="empty-emoji">{{ emoji }}</text>
      <view class="empty-dot empty-dot--a"></view>
      <view class="empty-dot empty-dot--b"></view>
      <view class="empty-dot empty-dot--c"></view>
    </view>
    <text class="empty-title">{{ title }}</text>
    <text v-if="description" class="empty-desc">{{ description }}</text>
    <view v-if="actionText" class="btn btn-primary btn-sm empty-action" hover-class="btn-pressed" @click="$emit('action')">{{ actionText }}</view>
  </view>
</template>

<script setup>
defineProps({
  emoji: { type: String, default: '✨' },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  actionText: { type: String, default: '' },
});
defineEmits(['action']);
</script>

<style scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 34px 20px 30px;
}
.empty-art {
  position: relative;
  width: 96px;
  height: 96px;
  border-radius: 50%;
  background: linear-gradient(145deg, #EEF4FF 0%, #E4F8F5 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 18px;
}
.empty-art-glow {
  position: absolute;
  width: 64px;
  height: 20px;
  bottom: 12px;
  border-radius: 50%;
  background: rgba(47, 107, 255, 0.12);
  filter: blur(4px);
}
.empty-emoji { font-size: 42px; line-height: 1; position: relative; z-index: 1; }
.empty-dot { position: absolute; border-radius: 50%; }
.empty-dot--a { width: 9px; height: 9px; top: 11px; right: 12px; background: #9FBFFF; }
.empty-dot--b { width: 6px; height: 6px; bottom: 18px; left: 9px; background: #8EDDD3; }
.empty-dot--c { width: 4px; height: 4px; top: 22px; left: 15px; background: #FFD08A; }
.empty-title {
  font-size: 16px;
  font-weight: 800;
  color: var(--c-text-strong);
  line-height: 1.45;
}
.empty-desc {
  display: block;
  margin-top: 7px;
  max-width: 260px;
  font-size: 13px;
  line-height: 1.7;
  color: var(--c-text-weak);
}
.empty-action { margin-top: 18px; min-width: 140px; min-height: 40px; border-radius: 12px; }
</style>
