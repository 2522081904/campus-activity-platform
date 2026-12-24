<template>
  <view class="app-header" :class="{ 'is-transparent': transparent, 'is-dark': tone === 'dark', 'is-static': !sticky }">
    <view class="header-left">
      <view v-if="showBack" class="back-btn" hover-class="tap-pressed" @click="handleBack">
        <view class="back-chevron"></view>
      </view>
      <view v-else class="brand-mark">
        <text class="brand-glyph">拾</text>
        <view class="brand-spark"></view>
      </view>
      <view class="header-titles">
        <text v-if="displayEyebrow" class="header-eyebrow">{{ displayEyebrow }}</text>
        <text class="header-title">{{ displayTitle }}</text>
        <text v-if="subtitle" class="header-subtitle">{{ subtitle }}</text>
      </view>
    </view>
    <view class="header-right">
      <slot name="right"></slot>
    </view>
  </view>
</template>

<script setup>
import { computed } from 'vue';
import { useAppStore } from '../store/app.js';
import { ROLE_HOME } from '../data/users.js';

const props = defineProps({
  /** 标题；不传时显示品牌名“拾光校园” */
  title: { type: String, default: '' },
  /** 标题上方的小字（英文 eyebrow），不传且无 title 时默认 SHIGUANG CAMPUS */
  eyebrow: { type: String, default: '' },
  subtitle: { type: String, default: '' },
  showBack: { type: Boolean, default: false },
  transparent: { type: Boolean, default: false },
  /** 'light'（浅底深字）或 'dark'（深底浅字，用于渐变封面上的透明头部） */
  tone: { type: String, default: 'light' },
  sticky: { type: Boolean, default: true },
});
const emit = defineEmits(['back']);
const store = useAppStore();

const displayTitle = computed(() => props.title || '拾光校园');
const displayEyebrow = computed(() => props.eyebrow || (props.title ? '' : 'SHIGUANG CAMPUS'));

function goFallback() {
  const role = store.currentUser ? store.currentUser.role : '';
  uni.reLaunch({ url: ROLE_HOME[role] || '/pages/login/login' });
}
function handleBack() {
  emit('back');
  try {
    const pages = typeof getCurrentPages === 'function' ? getCurrentPages() : [];
    if (pages && pages.length > 1) {
      uni.navigateBack({ delta: 1, fail: goFallback });
    } else {
      goFallback();
    }
  } catch (err) {
    goFallback();
  }
}
</script>

<style scoped>
.app-header {
  position: sticky;
  top: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 0 calc(-1 * var(--page-pad));
  padding: calc(env(safe-area-inset-top) + 14px) var(--page-pad) 12px;
  background: rgba(245, 247, 251, 0.9);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
}
.app-header.is-static { position: relative; }
.app-header.is-transparent { background: transparent; backdrop-filter: none; -webkit-backdrop-filter: none; }
.header-left { display: flex; align-items: center; gap: 11px; min-width: 0; flex: 1; }
.header-right { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
.brand-mark {
  position: relative;
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  border-radius: 13px;
  background: linear-gradient(140deg, #2F6BFF 0%, #4F8BFF 48%, #18B7A6 100%);
  box-shadow: 0 8px 18px rgba(47, 107, 255, 0.28);
  display: flex;
  align-items: center;
  justify-content: center;
}
.brand-glyph { color: #FFFFFF; font-size: 21px; font-weight: 900; line-height: 1; transform: translateY(-1px); }
.brand-spark {
  position: absolute;
  top: 6px;
  right: 6px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #FFE38A;
  box-shadow: 0 0 8px rgba(255, 227, 138, 0.9);
}
.header-titles { display: flex; flex-direction: column; min-width: 0; justify-content: center; }
.header-eyebrow {
  display: block;
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 1.7px;
  color: var(--c-primary);
  line-height: 1.3;
  margin-bottom: 2px;
}
.header-title {
  display: block;
  font-size: 21px;
  font-weight: 800;
  color: var(--c-text-strong);
  line-height: 1.25;
  letter-spacing: -0.2px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.header-subtitle {
  display: block;
  font-size: 12px;
  color: var(--c-text-weak);
  line-height: 1.45;
  margin-top: 2px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.back-btn {
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  border-radius: 50%;
  background: #FFFFFF;
  border: 1px solid rgba(226, 232, 240, 0.8);
  box-shadow: var(--shadow-sm);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.18s ease, opacity 0.18s ease;
}
.back-chevron {
  width: 9px;
  height: 9px;
  border-left: 2px solid var(--c-text-strong);
  border-bottom: 2px solid var(--c-text-strong);
  transform: rotate(45deg);
  margin-left: 3px;
  border-radius: 1px;
}
.app-header.is-dark .header-title { color: #FFFFFF; }
.app-header.is-dark .header-eyebrow { color: rgba(255, 255, 255, 0.78); }
.app-header.is-dark .header-subtitle { color: rgba(255, 255, 255, 0.78); }
</style>
