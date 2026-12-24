<template>
  <view
    class="activity-card"
    :class="{ 'is-compact': compact, 'is-clickable': clickable }"
    :hover-class="clickable ? 'card-hover' : 'none'"
    :hover-stay-time="80"
    @click="handleOpen"
  >
    <view class="card-cover" :style="coverStyle">
      <view class="cover-pattern" :class="'pattern-' + (cover.pattern || 'glow')"></view>
      <view class="cover-halo"></view>
      <view class="cover-top">
        <view class="cover-kicker">
          <view class="kicker-dot"></view>
          <text class="kicker-text">{{ cover.kicker || 'SHIGUANG CAMPUS' }}</text>
        </view>
        <view v-if="showFavorite" class="fav-btn" :class="{ 'is-active': isFav }" hover-class="fav-pressed" @click.stop="handleFavorite">
          <text class="fav-heart">{{ isFav ? '♥' : '♡' }}</text>
        </view>
      </view>
      <text class="cover-emoji">{{ cover.emoji || '✨' }}</text>
      <view v-if="showStatus" class="cover-status">
        <StatusBadge :status="info.stateLabel" :tone="info.stateTone" :text="info.stateLabel" />
      </view>
    </view>

    <view class="card-body">
      <view class="cat-row">
        <view class="cat-pill" :style="{ color: cat.color, backgroundColor: cat.soft }">
          <text class="cat-emoji">{{ cat.emoji }}</text>
          <text class="cat-name">{{ activity.category || '活动' }}</text>
        </view>
        <text v-if="activity.tag" class="card-tag">· {{ activity.tag }}</text>
      </view>

      <text class="card-title">{{ activity.title }}</text>
      <text v-if="!compact && activity.subtitle" class="card-subtitle">{{ activity.subtitle }}</text>

      <view class="card-meta">
        <view class="meta-row">
          <view class="meta-bullet meta-bullet--time"></view>
          <text class="meta-text">{{ timeText }}</text>
        </view>
        <view class="meta-row">
          <view class="meta-bullet meta-bullet--loc"></view>
          <text class="meta-text">{{ activity.location }}</text>
        </view>
      </view>

      <view class="card-footer">
        <view class="foot-top">
          <view class="org-line">
            <view class="org-avatar">{{ orgInitial }}</view>
            <text class="org-name">{{ activity.organizer }}</text>
          </view>
          <text class="deadline-text" :class="deadlineClass">{{ deadlineText }}</text>
        </view>
        <view class="progress-line">
          <view class="progress-track" :class="'tone-' + progressTone">
            <view class="progress-fill" :style="{ width: percent + '%' }"></view>
          </view>
          <text class="progress-count num">已报名 {{ occupiedText }}/{{ activity.capacity || 0 }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed } from 'vue';
import { useAppStore } from '../store/app.js';
import { formatDateTimeRange, relativeDeadline, formatNumber } from '../utils/format.js';
import { CATEGORY_META } from '../utils/status.js';
import StatusBadge from './StatusBadge.vue';

const props = defineProps({
  activity: { type: Object, required: true },
  /** 不传时自动读取 store.isFavorite；工作台等非学生场景可显式传 false / showFavorite=false */
  favorite: { type: Boolean, default: undefined },
  compact: { type: Boolean, default: false },
  showFavorite: { type: Boolean, default: true },
  showStatus: { type: Boolean, default: true },
  /** 是否允许点击卡片跳转详情；false 时仅展示（仍会 emit open） */
  clickable: { type: Boolean, default: true },
});
const emit = defineEmits(['open', 'favorite']);
const store = useAppStore();

const cover = computed(() => props.activity.cover || {});
const coverStyle = computed(() => ({ background: (cover.value && cover.value.gradient) || 'linear-gradient(135deg, #1E3A8A 0%, #2F6BFF 55%, #5EA8FF 100%)' }));
const cat = computed(() => CATEGORY_META[props.activity.category] || CATEGORY_META['全部']);
const info = computed(() => store.getRemaining(props.activity));
const isFav = computed(() => (props.favorite === undefined || props.favorite === null ? store.isFavorite(props.activity.id) : !!props.favorite));
const timeText = computed(() => formatDateTimeRange(props.activity.startTime, props.activity.endTime));
const occupiedText = computed(() => formatNumber(info.value.occupied));
const orgInitial = computed(() => {
  const name = props.activity.organizer || '拾';
  return String(name).replace(/^[^\u4e00-\u9fa5A-Za-z0-9]+/, '').slice(0, 1) || '拾';
});
const percent = computed(() => {
  const cap = Number(props.activity.capacity) || 0;
  if (cap <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((info.value.occupied / cap) * 100)));
});
const progressTone = computed(() => {
  const i = info.value;
  if (i.isFull || i.stateTone === 'danger') return 'danger';
  if (i.stateTone === 'warning') return 'warning';
  if (i.isEnded || i.isDeadlinePassed || i.isStarted) return 'muted';
  return 'primary';
});
const deadlineText = computed(() => {
  const i = info.value;
  const a = props.activity;
  if (a.status !== 'published') return i.stateLabel;
  if (i.isEnded) return '活动已结束';
  if (i.isDeadlinePassed) return i.isStarted ? '活动进行中' : '报名已截止';
  if (i.isFull) return '名额已满';
  if (i.isStarted) return '活动进行中';
  return relativeDeadline(a.registrationDeadline, Date.now());
});
const deadlineClass = computed(() => {
  const i = info.value;
  if (i.isEnded || i.isDeadlinePassed || i.isStarted) return 'is-closed';
  if (i.isFull) return 'is-full';
  if (i.stateTone === 'warning') return 'is-urgent';
  return '';
});

function handleOpen() {
  emit('open', props.activity.id);
  if (!props.clickable) return;
  if (props.activity && props.activity.id) {
    uni.navigateTo({ url: '/pages/activity/detail?id=' + encodeURIComponent(props.activity.id) });
  }
}

async function handleFavorite() {
  const u = store.currentUser;
  if (!u) {
    uni.showToast({ title: '登录后即可收藏心仪活动', icon: 'none' });
    return;
  }
  if (u.role !== 'student') {
    uni.showToast({ title: '仅学生账号可以收藏活动', icon: 'none' });
    return;
  }
  const now = await store.toggleFavorite(props.activity.id);
  emit('favorite', props.activity.id, now);
  uni.showToast({ title: now ? '已收藏，可在「我的收藏」查看' : '已取消收藏', icon: 'none' });
}
</script>

<style scoped>
.activity-card {
  position: relative;
  width: 100%;
  background: #FFFFFF;
  border-radius: 22px;
  overflow: hidden;
  box-shadow: 0 10px 30px rgba(37, 70, 140, 0.09), 0 1px 2px rgba(37, 70, 140, 0.04);
  border: 1px solid rgba(226, 232, 240, 0.55);
  transition: transform 0.22s cubic-bezier(0.22, 0.8, 0.24, 1), box-shadow 0.22s ease, opacity 0.2s ease;
  box-sizing: border-box;
}
.card-hover {
  transform: scale(0.985);
  opacity: 0.95;
  box-shadow: 0 4px 14px rgba(37, 70, 140, 0.08);
}
.card-cover {
  position: relative;
  height: 134px;
  overflow: hidden;
  background: #1E3A8A;
}
.cover-halo {
  position: absolute;
  right: -26px;
  bottom: -44px;
  width: 150px;
  height: 150px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.28) 0%, rgba(255, 255, 255, 0.04) 55%, rgba(255, 255, 255, 0) 72%);
  pointer-events: none;
}
.cover-top {
  position: absolute;
  top: 12px;
  left: 13px;
  right: 12px;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.cover-kicker {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  max-width: 76%;
  height: 25px;
  padding: 0 10px;
  border-radius: 999px;
  background: rgba(10, 18, 40, 0.24);
  border: 1px solid rgba(255, 255, 255, 0.2);
}
.kicker-dot { width: 5px; height: 5px; border-radius: 50%; background: #FFE38A; flex-shrink: 0; box-shadow: 0 0 6px rgba(255, 227, 138, 0.8); }
.kicker-text {
  color: rgba(255, 255, 255, 0.94);
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 1px;
  line-height: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.fav-btn {
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 4px 12px rgba(10, 18, 40, 0.16);
  transition: transform 0.18s ease, background 0.2s ease;
}
.fav-pressed { transform: scale(0.88); }
.fav-heart { font-size: 18px; line-height: 1; color: #7C8799; margin-top: -1px; }
.fav-btn.is-active .fav-heart { color: #E11D48; animation: sgHeartPop 0.34s ease; }
@keyframes sgHeartPop {
  0% { transform: scale(0.6); }
  60% { transform: scale(1.25); }
  100% { transform: scale(1); }
}
.cover-emoji {
  position: absolute;
  right: 18px;
  bottom: -5px;
  z-index: 1;
  font-size: 60px;
  line-height: 1.15;
  transform: rotate(-6deg);
  filter: drop-shadow(0 8px 12px rgba(10, 18, 40, 0.22));
  pointer-events: none;
}
.cover-status { position: absolute; left: 13px; bottom: 12px; z-index: 2; }
.cover-status :deep(.status-badge) { box-shadow: 0 4px 12px rgba(10, 18, 40, 0.12); }

.card-body { padding: 13px 16px 15px; background: #FFFFFF; }
.cat-row { display: flex; align-items: center; gap: 7px; min-width: 0; }
.cat-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 22px;
  padding: 0 8px;
  border-radius: 7px;
  flex-shrink: 0;
  line-height: 1;
}
.cat-emoji { font-size: 11px; line-height: 1; }
.cat-name { font-size: 11px; font-weight: 700; letter-spacing: 0.2px; line-height: 1; }
.card-tag { font-size: 11px; color: var(--c-text-weak); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.card-title {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  margin-top: 8px;
  font-size: 18px;
  font-weight: 800;
  line-height: 1.38;
  letter-spacing: 0.1px;
  color: var(--c-text-strong);
  word-break: break-all;
}
.card-subtitle {
  display: block;
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.55;
  color: var(--c-text-weak);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.card-meta { margin-top: 10px; }
.meta-row { display: flex; align-items: center; gap: 7px; min-width: 0; margin-top: 4px; }
.meta-row:first-child { margin-top: 0; }
.meta-bullet { width: 5px; height: 5px; border-radius: 50%; flex-shrink: 0; margin: 0 2px; }
.meta-bullet--time { background: var(--c-primary); box-shadow: 0 0 0 2.5px rgba(47, 107, 255, 0.12); }
.meta-bullet--loc { background: #0FA99A; box-shadow: 0 0 0 2.5px rgba(15, 169, 154, 0.12); }
.meta-text { flex: 1; min-width: 0; font-size: 12.5px; color: var(--c-text-sub); line-height: 1.55; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.card-footer { margin-top: 11px; padding-top: 10px; border-top: 1px dashed rgba(220, 226, 234, 0.9); }
.foot-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.org-line { display: flex; align-items: center; gap: 6px; min-width: 0; flex: 1; }
.org-avatar {
  width: 19px;
  height: 19px;
  flex-shrink: 0;
  border-radius: 50%;
  background: linear-gradient(135deg, #E4EEFF 0%, #DDF8F3 100%);
  color: #2F6BFF;
  font-size: 10px;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
}
.org-name { flex: 1; min-width: 0; font-size: 11.5px; font-weight: 600; color: var(--c-text-sub); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.deadline-text { flex-shrink: 0; font-size: 11px; font-weight: 700; color: var(--c-primary-dark); white-space: nowrap; line-height: 1.4; }
.deadline-text.is-urgent { color: #C2410C; }
.deadline-text.is-full { color: var(--c-danger); }
.deadline-text.is-closed { color: var(--c-text-weak); }
.progress-line { display: flex; align-items: center; gap: 9px; margin-top: 8px; }
.progress-track { flex: 1; height: 6px; border-radius: 999px; background: #EDF1F8; overflow: hidden; }
.progress-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #2F6BFF 0%, #5BA8FF 100%);
  transform-origin: left center;
  animation: sgCardBar 0.75s cubic-bezier(0.22, 0.8, 0.24, 1) both;
  transition: width 0.5s ease;
}
@keyframes sgCardBar {
  from { transform: scaleX(0); }
  to { transform: scaleX(1); }
}
.tone-primary .progress-fill { background: linear-gradient(90deg, #2F6BFF 0%, #5BA8FF 100%); }
.tone-warning .progress-fill { background: linear-gradient(90deg, #F59E0B 0%, #FBBF24 100%); }
.tone-danger .progress-fill { background: linear-gradient(90deg, #E11D48 0%, #FB7185 100%); }
.tone-muted .progress-fill { background: linear-gradient(90deg, #A3ADBD 0%, #CBD5E1 100%); }
.progress-count { flex-shrink: 0; font-size: 11px; font-weight: 700; color: var(--c-text-sub); line-height: 1.3; }

/* 紧凑模式：用于工作台预览、收藏等更密集的列表 */
.is-compact .card-cover { height: 98px; }
.is-compact .cover-top { top: 10px; left: 12px; right: 10px; }
.is-compact .cover-emoji { font-size: 46px; right: 14px; bottom: -4px; }
.is-compact .cover-status { left: 12px; bottom: 9px; }
.is-compact .fav-btn { width: 30px; height: 30px; }
.is-compact .fav-heart { font-size: 16px; }
.is-compact .card-body { padding: 11px 14px 13px; }
.is-compact .card-title { font-size: 16px; margin-top: 6px; line-height: 1.4; }
.is-compact .card-meta { margin-top: 7px; }
.is-compact .meta-text { font-size: 12px; }
.is-compact .card-footer { margin-top: 9px; padding-top: 8px; }
.is-compact .progress-line { margin-top: 6px; }
</style>
