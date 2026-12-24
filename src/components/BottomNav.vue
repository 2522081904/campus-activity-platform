<template>
  <view v-if="items.length > 0" class="bottom-nav-wrap">
    <view class="bottom-nav" :class="{ 'is-center': items.length <= 2 }">
      <view
        v-for="item in items"
        :key="item.key"
        class="nav-item"
        :class="{ 'is-active': active === item.key }"
        hover-class="nav-pressed"
        :hover-stay-time="80"
        @click="go(item)"
      >
        <view class="nav-pill">
          <view class="nav-icon" :class="'ico-' + item.icon"></view>
        </view>
        <text class="nav-label">{{ item.label }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed } from 'vue';
import { useAppStore } from '../store/app.js';

const props = defineProps({
  /** 当前激活的 tab key：hall / favorites / my / workbench / editor / stats / review */
  active: { type: String, default: '' },
});
const emit = defineEmits(['change']);
const store = useAppStore();

const STUDENT_ITEMS = [
  { key: 'hall', label: '活动大厅', icon: 'home', url: '/pages/hall/hall' },
  { key: 'favorites', label: '我的收藏', icon: 'heart', url: '/pages/favorites/favorites' },
  { key: 'my', label: '我的', icon: 'user', url: '/pages/my/my' },
];
const ORGANIZER_ITEMS = [
  { key: 'workbench', label: '工作台', icon: 'board', url: '/pages/organizer/workbench/workbench' },
  { key: 'editor', label: '发布', icon: 'plus', url: '/pages/organizer/editor/editor' },
  { key: 'stats', label: '数据', icon: 'chart', url: '/pages/organizer/stats/stats' },
  { key: 'my', label: '我的', icon: 'user', url: '/pages/my/my' },
];
const ADMIN_ITEMS = [
  { key: 'review', label: '活动审核', icon: 'shield', url: '/pages/admin/review/review' },
  { key: 'my', label: '我的', icon: 'user', url: '/pages/my/my' },
];

const items = computed(() => {
  const role = store.currentUser ? store.currentUser.role : '';
  if (role === 'student') return STUDENT_ITEMS;
  if (role === 'organizer') return ORGANIZER_ITEMS;
  if (role === 'admin') return ADMIN_ITEMS;
  return [];
});

function go(item) {
  if (item.key === props.active) return;
  emit('change', item.key);
  uni.reLaunch({ url: item.url });
}
</script>

<style scoped>
.bottom-nav-wrap {
  position: fixed;
  left: 50%;
  bottom: 0;
  transform: translateX(-50%);
  z-index: 60;
  width: 100%;
  max-width: 460px;
  display: flex;
  justify-content: center;
  padding: 0 14px calc(10px + env(safe-area-inset-bottom));
  box-sizing: border-box;
  pointer-events: none;
}
.bottom-nav {
  pointer-events: auto;
  display: flex;
  align-items: center;
  width: 100%;
  height: 66px;
  padding: 4px 8px;
  border-radius: 25px;
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid rgba(255, 255, 255, 0.95);
  box-shadow: 0 14px 38px rgba(31, 54, 110, 0.18), 0 2px 8px rgba(31, 54, 110, 0.06);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  box-sizing: border-box;
}
.bottom-nav.is-center { width: auto; min-width: 224px; padding: 4px 14px; gap: 10px; }
.nav-item {
  flex: 1;
  min-width: 0;
  height: 56px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  color: #8792A6;
  border-radius: 18px;
  transition: color 0.22s ease, transform 0.18s ease, opacity 0.18s ease;
  -webkit-tap-highlight-color: transparent;
  cursor: pointer;
}
.is-center .nav-item { flex: none; width: 92px; }
.nav-item.is-active { color: #2F6BFF; }
.nav-pressed { transform: scale(0.94); opacity: 0.85; }
.nav-pill {
  width: 44px;
  height: 28px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.25s ease, transform 0.25s cubic-bezier(0.22, 0.8, 0.24, 1), box-shadow 0.25s ease;
}
.is-active .nav-pill {
  background: linear-gradient(135deg, #E4EEFF 0%, #DDF8F3 100%);
  box-shadow: 0 4px 10px rgba(47, 107, 255, 0.12);
  transform: translateY(-1px);
}
.nav-label {
  font-size: 11px;
  font-weight: 600;
  line-height: 1.25;
  letter-spacing: 0.2px;
  white-space: nowrap;
}
.is-active .nav-label { font-weight: 800; }

/* ---------------- 纯 CSS 线性图标 ---------------- */
.nav-icon { position: relative; display: block; width: 18px; height: 18px; color: currentColor; }
.ico-home { width: 17px; height: 14px; margin-top: 4px; border: 2px solid currentColor; border-top: 0; border-radius: 2px 2px 4px 4px; }
.ico-home::before {
  content: '';
  position: absolute;
  width: 11px;
  height: 11px;
  top: -6.5px;
  left: 1px;
  border-left: 2px solid currentColor;
  border-top: 2px solid currentColor;
  border-radius: 2px 0 0 0;
  transform: rotate(45deg);
}
.ico-heart {
  width: 13px;
  height: 13px;
  margin-top: 1px;
  background: currentColor;
  border-radius: 0 0 2px 0;
  transform: rotate(-45deg);
}
.ico-heart::before, .ico-heart::after { content: ''; position: absolute; width: 13px; height: 13px; border-radius: 50%; background: currentColor; }
.ico-heart::before { top: -6.5px; left: 0; }
.ico-heart::after { top: 0; left: 6.5px; }
.ico-user::before {
  content: '';
  position: absolute;
  top: 1px;
  left: 5.5px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
}
.ico-user::after {
  content: '';
  position: absolute;
  bottom: 1px;
  left: 2px;
  width: 14px;
  height: 8px;
  border-radius: 8px 8px 3px 3px;
  background: currentColor;
}
.ico-board { width: 19px; height: 14px; margin-top: 4px; border: 2px solid currentColor; border-radius: 4px; }
.ico-board::before {
  content: '';
  position: absolute;
  top: -6px;
  left: 2px;
  width: 9px;
  height: 5px;
  border: 2px solid currentColor;
  border-bottom: 0;
  border-radius: 4px 4px 0 0;
}
.ico-plus::before, .ico-plus::after { content: ''; position: absolute; background: currentColor; border-radius: 6px; }
.ico-plus::before { width: 16px; height: 2.4px; top: 7.8px; left: 1px; }
.ico-plus::after { width: 2.4px; height: 16px; top: 1px; left: 7.8px; }
.ico-chart {
  width: 18px;
  height: 17px;
  border-bottom: 2px solid currentColor;
  background-image: linear-gradient(currentColor, currentColor);
  background-repeat: no-repeat;
  background-position: 7px 100%;
  background-size: 4px 9px;
}
.ico-chart::before, .ico-chart::after { content: ''; position: absolute; bottom: 0; width: 4px; background: currentColor; border-radius: 2px 2px 0 0; }
.ico-chart::before { left: 1px; height: 6px; }
.ico-chart::after { right: 1px; height: 12px; }
.ico-shield { width: 17px; height: 19px; border: 2.1px solid currentColor; border-radius: 4px 4px 8px 8px; }
.ico-shield::after {
  content: '';
  position: absolute;
  top: 3px;
  left: 2px;
  width: 7px;
  height: 4px;
  border-left: 2px solid currentColor;
  border-bottom: 2px solid currentColor;
  transform: rotate(-45deg);
}
</style>
