<template>
  <view class="page page--no-nav detail-page" :class="{ 'has-bar': ready && !!activity }">
    <!-- 本地读取时的极短暂 loading -->
    <view v-if="!ready" class="detail-loading">
      <view class="sk-detail-cover"></view>
      <view class="sk-detail-sheet">
        <view class="skd skd--pill"></view>
        <view class="skd skd--title"></view>
        <view class="skd skd--title skd--short"></view>
        <view class="skd skd--sub"></view>
        <view class="skd skd--panel"></view>
        <view class="skd skd--panel skd--panel2"></view>
      </view>
    </view>

    <!-- 无效 / 已下架 / 非发布 -->
    <view v-else-if="!activity" class="missing-wrap fade-in">
      <view class="missing-nav">
        <view class="circle-back" hover-class="circle-back--pressed" @click="goBack">
          <view class="circle-back-chevron"></view>
        </view>
        <text class="missing-brand">拾光校园 · 活动详情</text>
      </view>
      <view class="missing-card card">
        <EmptyState
          emoji="🔎"
          :title="missingTitle"
          :description="missingDesc"
          action-text="返回活动大厅"
          @action="goHall"
        />
        <view class="missing-tips">
          <view class="missing-tip"><view class="missing-tip-dot"></view><text>活动可能已结束、下架或被主办方移除</text></view>
          <view class="missing-tip"><view class="missing-tip-dot missing-tip-dot--teal"></view><text>大厅里还有更多精彩活动等你发现</text></view>
        </view>
      </view>
    </view>

    <template v-else>
      <!-- 全宽渐变封面 -->
      <view class="detail-cover" :style="{ background: cover.gradient }">
        <view class="cover-pattern" :class="'pattern-' + cover.pattern"></view>
        <view class="cover-ring cover-ring--a"></view>
        <view class="cover-ring cover-ring--b"></view>
        <view class="cover-ring cover-ring--c"></view>
        <view class="cover-glow"></view>

        <view class="cover-nav">
          <view class="circle-back circle-back--glass" hover-class="circle-back--pressed" @click="goBack">
            <view class="circle-back-chevron"></view>
          </view>
          <view class="views-pill">
            <text class="views-pill-eye">👀</text>
            <text class="views-pill-text">{{ viewsText }} 次浏览</text>
          </view>
        </view>

        <view class="poster">
          <view class="poster-main">
            <view class="poster-kicker">
              <view class="poster-kicker-dot"></view>
              <text class="poster-kicker-text">{{ cover.kicker }}</text>
            </view>
            <text class="poster-headline">{{ posterHeadline }}</text>
            <text v-if="posterTagline" class="poster-tagline">{{ posterTagline }}</text>
          </view>
          <view class="poster-emoji-wrap">
            <view class="poster-emoji-ring"></view>
            <text class="poster-emoji">{{ cover.emoji }}</text>
          </view>
        </view>
      </view>

      <!-- 叠压白卡：概览 + 关键信息 + 名额 -->
      <view class="detail-sheet">
        <view class="badge-row">
          <StatusBadge :status="statusText" :tone="statusTone" :text="statusText" size="md" />
          <view class="cat-chip" :style="{ color: cat.color, backgroundColor: cat.soft }">
            <text class="cat-chip-emoji">{{ cat.emoji }}</text>
            <text class="cat-chip-text">{{ activity.category || '活动' }}</text>
          </view>
          <view v-if="activity.tag" class="tag-chip"><text># {{ activity.tag }}</text></view>
        </view>

        <text class="act-title">{{ activity.title }}</text>
        <text v-if="activity.subtitle" class="act-subtitle">{{ activity.subtitle }}</text>

        <!-- 我的报名状态 / 历史提示 -->
        <view v-if="myStrip" class="my-strip" :class="'my-strip--' + myStrip.tone" hover-class="my-strip--pressed" @click="openMy">
          <text class="my-strip-icon">{{ myStrip.icon }}</text>
          <text class="my-strip-text">{{ myStrip.text }}</text>
          <text class="my-strip-arrow">›</text>
        </view>

        <!-- 关键信息 -->
        <view class="info-card">
          <view class="info-row">
            <view class="info-icon info-icon--blue"><text>🕒</text></view>
            <view class="info-content">
              <text class="info-label">活动时间</text>
              <text class="info-value">{{ timeRange }}</text>
            </view>
          </view>
          <view class="info-row">
            <view class="info-icon info-icon--warm"><text>⏰</text></view>
            <view class="info-content">
              <text class="info-label">报名截止</text>
              <view class="info-value-line">
                <text class="info-value">{{ deadlineText }}</text>
                <text v-if="deadlineHint" class="deadline-chip" :class="{ 'is-closed': info.isDeadlinePassed, 'is-urgent': !info.isDeadlinePassed && isTight }">{{ deadlineHint }}</text>
              </view>
            </view>
          </view>
          <view class="info-row">
            <view class="info-icon info-icon--teal"><text>📍</text></view>
            <view class="info-content">
              <text class="info-label">活动地点</text>
              <text class="info-value">{{ activity.location || '地点待公布' }}</text>
            </view>
          </view>
          <view class="info-row">
            <view class="info-icon info-icon--violet"><text>🏛️</text></view>
            <view class="info-content">
              <text class="info-label">主办方</text>
              <text class="info-value">{{ activity.organizer || '主办方待公布' }}</text>
            </view>
          </view>
        </view>

        <!-- 名额进度 -->
        <view class="quota-card">
          <view class="quota-head">
            <view class="quota-head-left">
              <text class="quota-title">报名进度</text>
              <text class="quota-sub">已报名 {{ info.occupied }} / {{ capacity }} 人</text>
            </view>
            <StatusBadge :status="statusText" :tone="statusTone" :text="statusText" />
          </view>
          <view class="quota-main">
            <view class="quota-left">
              <text class="quota-big" :class="{ 'is-full': info.isFull }">{{ info.isFull ? '已满' : info.remaining }}</text>
              <text class="quota-unit">{{ info.isFull ? '名额已全部占满' : '个名额剩余' }}</text>
            </view>
            <text class="quota-percent num">{{ percent }}%</text>
          </view>
          <ProgressBar :value="percent" :tone="progressTone" :height="10" />
          <view class="quota-note" :class="'quota-note--' + quotaNote.tone">
            <text class="quota-note-icon">{{ quotaNote.icon }}</text>
            <text class="quota-note-text">{{ quotaNote.text }}</text>
          </view>
        </view>
      </view>

      <!-- 正文内容 -->
      <view class="detail-body">
        <view class="block-card">
          <view class="block-head">
            <view class="block-bar"></view>
            <text class="block-title">活动介绍</text>
            <text class="block-en">ABOUT</text>
          </view>
          <view v-if="descriptionParas.length" class="about-body">
            <text v-for="(p, i) in descriptionParas" :key="i" class="about-para">{{ p }}</text>
          </view>
          <text v-else class="block-empty">主办方暂未填写活动介绍，更多内容可联系主办方了解。</text>
        </view>

        <view class="block-card">
          <view class="block-head">
            <view class="block-bar block-bar--teal"></view>
            <text class="block-title">活动亮点</text>
            <text class="block-en">HIGHLIGHTS</text>
          </view>
          <view v-if="highlightList.length" class="hl-list">
            <view v-for="(h, i) in highlightList" :key="i" class="hl-item">
              <view class="hl-icon"><text class="hl-icon-text">✦</text></view>
              <text class="hl-text">{{ h }}</text>
            </view>
          </view>
          <text v-else class="block-empty">更多精彩，等你到现场亲自发现。</text>
        </view>

        <view class="block-card">
          <view class="block-head">
            <view class="block-bar block-bar--warm"></view>
            <text class="block-title">报名须知</text>
            <text class="block-en">NOTES</text>
          </view>
          <view v-if="noticeList.length" class="notice-list">
            <view v-for="(n, i) in noticeList" :key="i" class="notice-item">
              <view class="notice-num"><text>{{ numberLabel(i + 1) }}</text></view>
              <text class="notice-text">{{ n }}</text>
            </view>
          </view>
          <text v-else class="block-empty">请按主办方现场安排参加活动，如有疑问可联系主办方。</text>
        </view>

        <view class="org-card">
          <view class="org-top">
            <view class="org-avatar"><text class="org-avatar-text">{{ orgInitial }}</text></view>
            <view class="org-main">
              <text class="org-role">主办方 · ORGANIZER</text>
              <text class="org-name">{{ activity.organizer || '主办方待公布' }}</text>
            </view>
          </view>
          <view class="org-divider"></view>
          <view class="org-info">
            <view class="org-line">
              <text class="org-line-label">👤 面向对象</text>
              <text class="org-line-value">{{ activity.targetAudience || '全体在校师生' }}</text>
            </view>
            <view class="org-line">
              <text class="org-line-label">📞 联系信息</text>
              <text class="org-line-value">{{ activity.contact || '暂无联系方式，请关注主办方后续通知' }}</text>
            </view>
          </view>
        </view>

        <view class="detail-foot">
          <view class="detail-foot-line"></view>
          <text class="detail-foot-text">拾光校园 · 让每一份热爱都有回响</text>
          <view class="detail-foot-line"></view>
        </view>
      </view>

      <!-- 固定底部操作栏 -->
      <view class="action-bar">
        <template v-if="isStudent || !user">
          <view
            class="fav-action"
            :class="{ 'is-active': isFav }"
            hover-class="fav-action--pressed"
            @click="handleFavorite"
          >
            <text class="fav-action-heart">{{ isFav ? '♥' : '♡' }}</text>
            <text class="fav-action-label">{{ isFav ? '已收藏' : '收藏' }}</text>
          </view>
          <view
            class="bar-main"
            :class="{ 'is-disabled': !primary.enabled }"
            :hover-class="primary.enabled ? 'bar-main--pressed' : 'none'"
            @click="handlePrimary"
          >
            <text class="bar-main-text">{{ primary.text }}</text>
            <view v-if="primary.enabled" class="bar-main-arrow"></view>
          </view>
        </template>
        <template v-else>
          <view class="bar-main" hover-class="bar-main--pressed" @click="handlePrimary">
            <text class="bar-main-text">{{ primary.text }}</text>
            <view class="bar-main-arrow"></view>
          </view>
        </template>
      </view>
    </template>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue';
import { onLoad, onShow } from '@dcloudio/uni-app';
import { useAppStore, ROLE_HOME } from '@/store/app.js';
import { formatDateTime, formatDateTimeRange, formatNumber, relativeDeadline } from '@/utils/format.js';
import { CATEGORY_META, isOccupyingStatus } from '@/utils/status.js';
import StatusBadge from '@/components/StatusBadge.vue';
import ProgressBar from '@/components/ProgressBar.vue';
import EmptyState from '@/components/EmptyState.vue';

const DEFAULT_GRADIENT = 'linear-gradient(135deg, #1E3A8A 0%, #2F6BFF 55%, #5EA8FF 100%)';
const EMPTY_INFO = {
  occupied: 0, remaining: 0, isFull: true, isDeadlinePassed: true, isEnded: false, isStarted: false,
  canSignup: false, stateLabel: '', stateTone: 'muted',
};

const store = useAppStore();
store.init();

const ready = ref(false);
const id = ref('');
const nowTick = ref(Date.now());
let counted = false;

// ------------------------------------------------------------------ 基础数据
const activity = computed(() => {
  if (!id.value) return null;
  const act = store.getActivity(id.value);
  return act && act.status === 'published' ? act : null;
});

const user = computed(() => store.currentUser);
const role = computed(() => (user.value ? user.value.role : 'guest'));
const isStudent = computed(() => role.value === 'student');
const isFav = computed(() => (activity.value ? store.isFavorite(activity.value.id) : false));

const cover = computed(() => {
  const c = (activity.value && activity.value.cover) || {};
  return {
    gradient: c.gradient || DEFAULT_GRADIENT,
    emoji: c.emoji || '✨',
    kicker: c.kicker || 'SHIGUANG CAMPUS · 校园活动',
    pattern: c.pattern || 'glow',
    accent: c.accent || '#BBD8FF',
  };
});

const posterHeadline = computed(() => {
  const head = String(cover.value.kicker || '').split('·')[0].trim();
  return head || 'SHIGUANG CAMPUS';
});
const posterTagline = computed(() => {
  const tail = String(cover.value.kicker || '').split('·').slice(1).join('·').trim();
  return tail || '';
});

const cat = computed(() => CATEGORY_META[activity.value ? activity.value.category : ''] || CATEGORY_META['全部']);
const viewsText = computed(() => formatNumber(activity.value ? activity.value.views : 0));

const capacity = computed(() => {
  const act = activity.value;
  return act ? Math.max(0, Number(act.capacity) || 0) : 0;
});

const info = computed(() => {
  nowTick.value;
  return activity.value ? store.getRemaining(activity.value) : EMPTY_INFO;
});

const percent = computed(() => {
  const cap = capacity.value;
  if (cap <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((info.value.occupied / cap) * 100)));
});

// 名额紧张：剩余名额 ≤ 总名额的 20%（已满单独处理）
const isTight = computed(() => {
  const cap = capacity.value;
  const rem = info.value.remaining;
  return cap > 0 && rem > 0 && rem / cap <= 0.2;
});

const statusText = computed(() => {
  const i = info.value;
  if (i.canSignup && isTight.value) return '名额紧张';
  return i.stateLabel || '暂不可报名';
});
const statusTone = computed(() => {
  const i = info.value;
  if (i.canSignup && isTight.value) return 'warning';
  return i.stateTone || 'muted';
});

const progressTone = computed(() => {
  const i = info.value;
  if (i.isEnded) return 'muted';
  if (i.isFull) return 'danger';
  if (i.canSignup && isTight.value) return 'warning';
  if (!i.canSignup) return 'muted';
  return 'primary';
});

const timeRange = computed(() => (activity.value ? formatDateTimeRange(activity.value.startTime, activity.value.endTime) : ''));
const deadlineText = computed(() => (activity.value ? formatDateTime(activity.value.registrationDeadline, 'YYYY年MM月DD日 HH:mm') : ''));
const deadlineHint = computed(() => {
  if (!activity.value) return '';
  return relativeDeadline(activity.value.registrationDeadline, nowTick.value);
});

const quotaNote = computed(() => {
  if (!activity.value) return { tone: 'muted', icon: 'ℹ️', text: '' };
  const i = info.value;
  if (i.isEnded) return { tone: 'muted', icon: '🌙', text: '活动已结束，感谢每一位参与的同学。' };
  if (i.isStarted) return { tone: 'info', icon: '🎬', text: '活动正在进行中，不再接受新的报名。' };
  if (i.isDeadlinePassed) return { tone: 'muted', icon: '⏳', text: '报名已截止，不再接受新的报名，可以看看大厅里的其他活动。' };
  if (i.isFull) return { tone: 'danger', icon: '🔒', text: '名额已满，可关注主办方的后续活动，或联系主办方咨询。' };
  if (isTight.value) return { tone: 'warning', icon: '🔥', text: '名额紧张，仅剩 ' + i.remaining + ' 个名额，心动就抓紧时间报名吧！' };
  return { tone: 'normal', icon: '✨', text: '报名进行中，截止前都可以提交报名，期待在现场见到你。' };
});

function normalizeList(val) {
  if (Array.isArray(val)) {
    return val.map((s) => String(s === null || s === undefined ? '' : s).trim()).filter(Boolean);
  }
  if (typeof val === 'string') {
    return val.split(/\r?\n+/).map((s) => s.replace(/^[\s•·\-*]+/, '').trim()).filter(Boolean);
  }
  return [];
}
const descriptionParas = computed(() => normalizeList(activity.value ? activity.value.description : []));
const highlightList = computed(() => normalizeList(activity.value ? activity.value.highlights : []));
const noticeList = computed(() => normalizeList(activity.value ? activity.value.notices : []));

const orgInitial = computed(() => {
  const name = activity.value && activity.value.organizer ? String(activity.value.organizer) : '';
  const cleaned = name.replace(/^[^\u4e00-\u9fa5A-Za-z0-9]+/, '');
  return cleaned.slice(0, 1) || '拾';
});

function numberLabel(n) {
  return n < 10 ? '0' + n : String(n);
}

// ------------------------------------------------------------------ 我的报名
const myRegs = computed(() => {
  const u = user.value;
  if (!u || u.role !== 'student' || !activity.value) return [];
  return (store.registrations || [])
    .filter((r) => r.activityId === activity.value.id && r.userId === u.id)
    .slice()
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
});
const occupyingReg = computed(() => myRegs.value.find((r) => isOccupyingStatus(r.status)) || null);
const hasHistory = computed(() => myRegs.value.length > 0);

const myStrip = computed(() => {
  const act = activity.value;
  if (!act) return null;
  const active = occupyingReg.value;
  if (active) {
    const meta = store.getRegistrationStatusMeta(active.status);
    const label = meta && meta.label ? meta.label : '已报名';
    let extra = '';
    if (active.status === 'pending') extra = ' · 等待组织者审核，请留意通知';
    else if (active.status === 'approved') extra = ' · 报名成功，记得准时参加';
    else if (active.status === 'checked_in') extra = ' · 已签到，感谢参与';
    return { tone: 'active', icon: '🎟️', text: '你已报名此活动（' + label + '）' + extra };
  }
  const last = myRegs.value.length ? myRegs.value[0] : null;
  if (!last) return null;
  if (last.status === 'cancelled' && info.value.canSignup) {
    return { tone: 'muted', icon: '↩️', text: '你曾取消过本次报名，截止前仍可重新报名。' };
  }
  if (last.status === 'rejected') {
    if (info.value.canSignup) return { tone: 'muted', icon: '💡', text: '上次报名未通过，如仍符合条件可以重新报名。' };
    return { tone: 'muted', icon: '💬', text: '很遗憾，上次报名未通过，可联系主办方了解详情。' };
  }
  return null;
});

// 底部主按钮：游客登录 / 学生报名状态机 / 组织者与管理员回工作台
const primary = computed(() => {
  if (!activity.value) return { text: '', enabled: false, action: 'none' };
  if (role.value === 'organizer') return { text: '返回工作台', enabled: true, action: 'home' };
  if (role.value === 'admin') return { text: '前往审核中心', enabled: true, action: 'home' };
  if (!user.value) return { text: '登录后报名', enabled: true, action: 'login' };
  if (occupyingReg.value) return { text: '查看我的报名', enabled: true, action: 'my' };
  const i = info.value;
  let reason = '';
  if (i.isEnded) reason = '活动已结束';
  else if (i.isDeadlinePassed) reason = i.isStarted ? '活动进行中' : '报名已截止';
  else if (i.isFull) reason = '名额已满';
  else if (i.isStarted) reason = '活动已开始';
  else if (!i.canSignup) reason = '暂不可报名';
  if (reason) return { text: reason, enabled: false, action: 'none' };
  return { text: hasHistory.value ? '重新报名' : '立即报名', enabled: true, action: 'signup' };
});

const missingTitle = computed(() => (id.value ? '活动不存在或已下架' : '未找到这场活动'));
const missingDesc = computed(() => {
  if (id.value) return '这场活动可能已被主办方下架、删除，或尚未正式发布。去大厅看看其他精彩活动吧。';
  return '没有找到对应的活动信息，可能是链接不完整。返回大厅重新选择你感兴趣的活动吧。';
});

// ------------------------------------------------------------------ 交互
function goHall() {
  uni.reLaunch({ url: '/pages/hall/hall' });
}
function goBack() {
  try {
    const pages = typeof getCurrentPages === 'function' ? getCurrentPages() : [];
    if (pages && pages.length > 1) {
      uni.navigateBack({
        delta: 1,
        fail: () => { uni.reLaunch({ url: '/pages/hall/hall' }); },
      });
      return;
    }
  } catch (err) {
    // 忽略：回退到大厅
  }
  uni.reLaunch({ url: '/pages/hall/hall' });
}
function goLoginPage() {
  uni.navigateTo({
    url: '/pages/login/login',
    fail: () => { uni.reLaunch({ url: '/pages/login/login' }); },
  });
}
function openMy() {
  uni.reLaunch({ url: '/pages/my/my' });
}
function promptLogin() {
  uni.showModal({
    title: '登录后即可收藏',
    content: '登录学生账号，收藏心仪活动并在线报名，不错过每一场校园精彩。',
    confirmText: '去登录',
    cancelText: '再看看',
    confirmColor: '#2F6BFF',
    success: (res) => {
      if (res && res.confirm) goLoginPage();
    },
  });
}
async function handleFavorite() {
  if (!activity.value) return;
  const u = store.currentUser;
  if (!u) {
    promptLogin();
    return;
  }
  if (u.role !== 'student') {
    uni.showToast({ title: '仅学生账号可以收藏活动', icon: 'none' });
    return;
  }
  const before = store.isFavorite(activity.value.id);
  await store.toggleFavorite(activity.value.id);
  const after = store.isFavorite(activity.value.id);
  if (after === before) {
    uni.showToast({ title: '操作未生效，请稍后再试', icon: 'none' });
    return;
  }
  uni.showToast({ title: after ? '已收藏，可在「我的收藏」查看' : '已取消收藏', icon: 'none' });
}
function handlePrimary() {
  const act = activity.value;
  if (!act) return;
  const p = primary.value;
  if (p.action === 'home') {
    const home = role.value === 'admin' ? ROLE_HOME.admin : ROLE_HOME.organizer;
    uni.reLaunch({ url: home || '/pages/hall/hall' });
    return;
  }
  if (p.action === 'login') {
    goLoginPage();
    return;
  }
  if (p.action === 'my') {
    openMy();
    return;
  }
  if (p.action === 'signup') {
    uni.navigateTo({ url: '/pages/signup/signup?id=' + encodeURIComponent(act.id) });
    return;
  }
  if (!p.enabled) {
    uni.showToast({ title: p.text || '当前暂不可报名', icon: 'none' });
  }
}

// ------------------------------------------------------------------ 生命周期
onLoad((options) => {
  ready.value = false;
  counted = false;
  try {
    store.init();
    const raw = options && options.id ? String(options.id) : '';
    let decoded = raw;
    try {
      decoded = decodeURIComponent(raw);
    } catch (err) {
      decoded = raw;
    }
    id.value = decoded;
    nowTick.value = Date.now();
    const act = decoded ? store.getActivity(decoded) : null;
    if (act && act.status === 'published' && !counted) {
      counted = true;
      store.incrementViews(decoded);
    }
  } catch (err) {
    // 本地数据读取失败时落到友好空状态
  }
  ready.value = true;
});

onShow(() => {
  nowTick.value = Date.now();
});
</script>

<style scoped>
.detail-page { background: var(--c-bg); }
.detail-page.has-bar { padding-bottom: calc(112px + env(safe-area-inset-bottom)); }

/* ---------------- loading 骨架 ---------------- */
.detail-loading { margin: 0 calc(-1 * var(--page-pad)); min-height: 100vh; background: var(--c-bg); }
.sk-detail-cover {
  height: 292px; padding-top: calc(env(safe-area-inset-top) + 14px);
  background: linear-gradient(135deg, #DDE6F4 0%, #E6EEF8 55%, #DEEAF2 100%);
  animation: skDetailPulse 1.25s ease-in-out infinite;
}
.sk-detail-sheet {
  position: relative; z-index: 2; margin: -38px var(--page-pad) 0; padding: 20px 16px;
  background: #FFFFFF; border-radius: 30px 30px 26px 26px;
  box-shadow: 0 10px 26px rgba(37, 70, 140, 0.06);
  animation: skDetailPulse 1.25s ease-in-out infinite;
}
.skd { background: #E7EDF6; border-radius: 10px; animation: skDetailPulse 1.25s ease-in-out infinite; }
.skd--pill { width: 74px; height: 26px; border-radius: 999px; }
.skd--title { width: 92%; height: 22px; margin-top: 16px; border-radius: 8px; }
.skd--short { width: 64%; margin-top: 9px; }
.skd--sub { width: 78%; height: 12px; margin-top: 12px; border-radius: 7px; }
.skd--panel { width: 100%; height: 152px; margin-top: 18px; border-radius: 20px; }
.skd--panel2 { height: 118px; margin-top: 12px; }
@keyframes skDetailPulse {
  0%, 100% { opacity: 0.55; }
  50% { opacity: 1; }
}

/* ---------------- 无效 / 已下架 ---------------- */
.missing-wrap { padding-top: calc(env(safe-area-inset-top) + 8px); }
.missing-nav { display: flex; align-items: center; gap: 10px; }
.missing-brand { font-size: 13px; font-weight: 800; color: #24324A; letter-spacing: 0.3px; }
.missing-card {
  margin-top: 18px; padding: 18px 8px 22px; border-radius: 28px;
  background: #FFFFFF; border: 1px solid rgba(226, 232, 240, 0.6);
  box-shadow: 0 14px 36px rgba(37, 70, 140, 0.08);
  overflow: hidden;
}
.missing-tips { margin: 6px 14px 0; padding: 12px 14px; background: #F7F9FD; border-radius: 14px; border: 1px solid #EDF1F8; }
.missing-tip { display: flex; align-items: flex-start; gap: 8px; font-size: 11.5px; line-height: 1.6; color: #6B778C; }
.missing-tip + .missing-tip { margin-top: 6px; }
.missing-tip-dot { width: 5px; height: 5px; border-radius: 50%; background: #2F6BFF; flex-shrink: 0; margin-top: 6px; }
.missing-tip-dot--teal { background: #0FA99A; }

/* ---------------- 渐变封面 ---------------- */
.detail-cover {
  position: relative; overflow: hidden;
  margin: 0 calc(-1 * var(--page-pad));
  padding: calc(env(safe-area-inset-top) + 14px) var(--page-pad) 66px;
  min-height: 318px; box-sizing: border-box;
}
.detail-cover .cover-pattern { opacity: 0.92; }
.cover-glow {
  position: absolute; width: 280px; height: 280px; right: -70px; bottom: -100px; border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.26) 0%, rgba(255, 255, 255, 0) 68%);
  pointer-events: none;
}
.cover-ring { position: absolute; border-radius: 50%; border: 1px solid rgba(255, 255, 255, 0.14); pointer-events: none; }
.cover-ring--a { width: 260px; height: 260px; top: -92px; right: -104px; }
.cover-ring--b { width: 180px; height: 180px; left: -76px; top: 136px; }
.cover-ring--c { width: 86px; height: 86px; right: 38%; top: 28px; background: rgba(255, 255, 255, 0.06); border-color: rgba(255, 255, 255, 0.12); }

.cover-nav { position: relative; z-index: 4; display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.circle-back {
  width: 40px; height: 40px; flex-shrink: 0; border-radius: 50%;
  background: #FFFFFF; border: 1px solid rgba(226, 232, 240, 0.8);
  box-shadow: 0 6px 16px rgba(15, 23, 42, 0.16);
  display: flex; align-items: center; justify-content: center;
  transition: transform 0.18s ease, opacity 0.18s ease;
  -webkit-tap-highlight-color: transparent;
}
.circle-back--glass {
  background: rgba(255, 255, 255, 0.22); border: 1px solid rgba(255, 255, 255, 0.36);
  box-shadow: 0 6px 18px rgba(10, 18, 40, 0.16);
  backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
}
.circle-back--pressed { transform: scale(0.92); opacity: 0.88; }
.circle-back-chevron {
  width: 9px; height: 9px; margin-left: 3px; border-radius: 1px;
  border-left: 2px solid #1E293B; border-bottom: 2px solid #1E293B;
  transform: rotate(45deg);
}
.circle-back--glass .circle-back-chevron { border-color: #FFFFFF; }
.views-pill {
  display: flex; align-items: center; gap: 5px; height: 28px; padding: 0 11px; border-radius: 999px;
  background: rgba(10, 18, 40, 0.2); border: 1px solid rgba(255, 255, 255, 0.22);
  backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
}
.views-pill-eye { font-size: 11px; line-height: 1; }
.views-pill-text { font-size: 10.5px; font-weight: 700; line-height: 1; color: rgba(255, 255, 255, 0.94); letter-spacing: 0.2px; }

.poster { position: relative; z-index: 3; display: flex; align-items: flex-end; justify-content: space-between; gap: 10px; margin-top: 24px; min-height: 156px; }
.poster-main { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: flex-start; padding-bottom: 4px; }
.poster-kicker {
  display: inline-flex; align-items: center; gap: 6px; align-self: flex-start;
  max-width: 100%; height: 26px; padding: 0 11px; border-radius: 999px;
  background: rgba(10, 18, 40, 0.22); border: 1px solid rgba(255, 255, 255, 0.2);
  box-sizing: border-box;
}
.poster-kicker-dot { width: 5px; height: 5px; flex-shrink: 0; border-radius: 50%; background: #FFE38A; box-shadow: 0 0 6px rgba(255, 227, 138, 0.8); }
.poster-kicker-text { font-size: 10px; font-weight: 800; letter-spacing: 1.2px; line-height: 1; color: rgba(255, 255, 255, 0.95); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.poster-headline {
  display: block; margin-top: 12px;
  font-size: 30px; font-weight: 900; line-height: 1.1; letter-spacing: 0.4px; color: #FFFFFF;
  text-shadow: 0 4px 18px rgba(10, 18, 40, 0.22);
  overflow-wrap: break-word; word-break: break-word;
}
.poster-tagline { display: block; margin-top: 8px; font-size: 12.5px; font-weight: 700; letter-spacing: 2px; line-height: 1.4; color: rgba(255, 255, 255, 0.84); }
.poster-emoji-wrap {
  position: relative; flex-shrink: 0; width: 116px; height: 116px; margin-right: 2px; border-radius: 50%;
  background: radial-gradient(circle at 32% 28%, rgba(255, 255, 255, 0.34), rgba(255, 255, 255, 0.07) 72%);
  border: 1px solid rgba(255, 255, 255, 0.24);
  box-shadow: 0 16px 32px rgba(10, 18, 40, 0.2);
  display: flex; align-items: center; justify-content: center;
  transform: rotate(4deg);
}
.poster-emoji-ring { position: absolute; width: 138px; height: 138px; top: -12px; left: -12px; border-radius: 50%; border: 1px dashed rgba(255, 255, 255, 0.22); pointer-events: none; }
.poster-emoji { font-size: 66px; line-height: 1; transform: rotate(-4deg); filter: drop-shadow(0 8px 12px rgba(10, 18, 40, 0.24)); }

/* ---------------- 叠压白卡 ---------------- */
.detail-sheet {
  position: relative; z-index: 5;
  margin: -38px calc(-1 * var(--page-pad)) 0;
  padding: 20px var(--page-pad) 20px;
  background: #FFFFFF; border-radius: 30px 30px 28px 28px;
  box-shadow: 0 -12px 34px rgba(15, 23, 42, 0.1);
}
.badge-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.cat-chip { display: inline-flex; align-items: center; gap: 4px; height: 28px; padding: 0 10px; border-radius: 9px; font-size: 12px; font-weight: 700; line-height: 1; }
.cat-chip-emoji { font-size: 12px; line-height: 1; }
.cat-chip-text { line-height: 1; }
.tag-chip { display: inline-flex; align-items: center; height: 28px; padding: 0 10px; border-radius: 9px; background: #F3F6FB; color: #5B6B85; font-size: 11.5px; font-weight: 700; line-height: 1; }

.act-title { display: block; margin-top: 14px; font-size: 24px; font-weight: 900; line-height: 1.38; letter-spacing: 0.2px; color: #0F172A; word-break: break-word; }
.act-subtitle { display: block; margin-top: 9px; font-size: 13.5px; line-height: 1.72; color: #5B6472; word-break: break-word; }

.my-strip { display: flex; align-items: center; gap: 7px; margin-top: 14px; padding: 10px 12px; border-radius: 14px; transition: opacity 0.18s ease; }
.my-strip--active { background: #EEF7F2; border: 1px solid #D6EFE0; }
.my-strip--muted { background: #F4F6FB; border: 1px solid #E6EAF2; }
.my-strip--pressed { opacity: 0.85; }
.my-strip-icon { font-size: 14px; line-height: 1.4; flex-shrink: 0; }
.my-strip-text { flex: 1; min-width: 0; font-size: 12px; font-weight: 600; line-height: 1.55; }
.my-strip--active .my-strip-text { color: #1D6B45; }
.my-strip--muted .my-strip-text { color: #64708A; }
.my-strip-arrow { flex-shrink: 0; font-size: 18px; line-height: 1; opacity: 0.55; color: inherit; }

.info-card { margin-top: 16px; padding: 2px 14px; background: #F7F9FD; border: 1px solid #EDF1F8; border-radius: 20px; }
.info-row { display: flex; align-items: flex-start; gap: 11px; padding: 11px 0; }
.info-row + .info-row { border-top: 1px solid rgba(226, 232, 240, 0.75); }
.info-icon { width: 32px; height: 32px; flex-shrink: 0; margin-top: 1px; border-radius: 11px; display: flex; align-items: center; justify-content: center; font-size: 14px; line-height: 1; }
.info-icon--blue { background: #E9F1FF; }
.info-icon--warm { background: #FFF3E3; }
.info-icon--teal { background: #E3F8F5; }
.info-icon--violet { background: #F0ECFF; }
.info-content { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.info-label { display: block; font-size: 10.5px; font-weight: 600; letter-spacing: 0.4px; line-height: 1.42; color: #8A94A6; }
.info-value { display: block; margin-top: 2px; font-size: 13px; font-weight: 700; line-height: 1.56; color: #1E293B; word-break: break-word; }
.info-value-line { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; margin-top: 2px; }
.info-value-line .info-value { margin-top: 0; }
.deadline-chip { display: inline-flex; align-items: center; height: 20px; padding: 0 7px; border-radius: 6px; background: #FFF4E3; color: #C2410C; font-size: 10px; font-weight: 700; line-height: 1; white-space: nowrap; }
.deadline-chip.is-urgent { background: #FFEDE6; color: #C2410C; }
.deadline-chip.is-closed { background: #EEF1F6; color: #6B778C; }

.quota-card { margin-top: 12px; padding: 15px 15px 14px; border-radius: 20px; background: linear-gradient(135deg, #F2F7FF 0%, #F0FAF8 100%); border: 1px solid #E3EEFB; }
.quota-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.quota-head-left { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.quota-title { display: block; font-size: 12.5px; font-weight: 800; line-height: 1.4; color: #24324A; letter-spacing: 0.2px; }
.quota-sub { display: block; margin-top: 2px; font-size: 11px; line-height: 1.5; color: #7B8AA1; }
.quota-main { display: flex; align-items: flex-end; justify-content: space-between; gap: 8px; margin: 10px 0 10px; }
.quota-left { display: flex; align-items: baseline; flex-wrap: wrap; min-width: 0; }
.quota-big { font-size: 32px; font-weight: 900; line-height: 1.1; letter-spacing: -0.5px; color: #1F4FD8; font-variant-numeric: tabular-nums; }
.quota-big.is-full { font-size: 25px; color: #E11D48; letter-spacing: 0.5px; }
.quota-unit { font-size: 11.5px; font-weight: 600; line-height: 1.6; color: #5B6B85; margin-left: 6px; }
.quota-percent { flex-shrink: 0; font-size: 12px; font-weight: 800; line-height: 1.3; color: #1F4FD8; background: #FFFFFF; padding: 3px 9px; border-radius: 999px; box-shadow: 0 2px 6px rgba(47, 107, 255, 0.08); }
.quota-note { display: flex; align-items: flex-start; gap: 6px; margin-top: 11px; padding: 8px 10px; border-radius: 11px; background: rgba(255, 255, 255, 0.72); }
.quota-note-icon { flex-shrink: 0; font-size: 12px; line-height: 1.55; }
.quota-note-text { flex: 1; min-width: 0; font-size: 11px; font-weight: 600; line-height: 1.6; color: #4E617C; }
.quota-note--normal .quota-note-text { color: #4E617C; }
.quota-note--warning { background: #FFF5E5; }
.quota-note--warning .quota-note-text { color: #B45309; }
.quota-note--danger { background: #FFE8EE; }
.quota-note--danger .quota-note-text { color: #BE123C; }
.quota-note--muted { background: #EEF2F8; }
.quota-note--muted .quota-note-text { color: #64748B; }
.quota-note--info { background: #E3F4FF; }
.quota-note--info .quota-note-text { color: #0369A1; }

/* ---------------- 正文 ---------------- */
.detail-body { padding-top: 14px; display: flex; flex-direction: column; }
.block-card {
  margin-top: 14px; padding: 16px 16px 17px;
  background: #FFFFFF; border-radius: 22px;
  border: 1px solid rgba(226, 232, 240, 0.65);
  box-shadow: 0 8px 24px rgba(37, 70, 140, 0.06);
}
.detail-body > .block-card:first-child { margin-top: 0; }
.block-head { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
.block-bar { width: 4px; height: 16px; flex-shrink: 0; border-radius: 4px; background: linear-gradient(180deg, #2F6BFF 0%, #0FA99A 100%); }
.block-bar--teal { background: linear-gradient(180deg, #0FA99A 0%, #5BC0B5 100%); }
.block-bar--warm { background: linear-gradient(180deg, #F97316 0%, #FBBF24 100%); }
.block-title { font-size: 16.5px; font-weight: 800; line-height: 1.35; letter-spacing: 0.1px; color: #0F172A; }
.block-en { margin-left: auto; font-size: 9px; font-weight: 800; letter-spacing: 1.5px; line-height: 1.4; color: #A3AEC0; }
.block-empty { display: block; font-size: 13px; line-height: 1.75; color: #8A94A6; }

.about-body { display: flex; flex-direction: column; }
.about-para { display: block; font-size: 14px; line-height: 1.86; letter-spacing: 0.2px; color: #3F4B5F; text-align: justify; word-break: break-word; }
.about-para + .about-para { margin-top: 11px; }

.hl-list { display: flex; flex-direction: column; }
.hl-item { display: flex; align-items: flex-start; gap: 9px; padding: 10px 11px; border-radius: 14px; background: linear-gradient(135deg, #F5F9FF 0%, #F4FBF9 100%); border: 1px solid #EAF2FB; }
.hl-item + .hl-item { margin-top: 8px; }
.hl-icon { width: 22px; height: 22px; flex-shrink: 0; margin-top: 1px; border-radius: 8px; background: linear-gradient(135deg, #2F6BFF 0%, #0FA99A 100%); display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(47, 107, 255, 0.18); }
.hl-icon-text { color: #FFFFFF; font-size: 11px; line-height: 1; }
.hl-text { flex: 1; min-width: 0; font-size: 13px; font-weight: 600; line-height: 1.65; color: #2B3A52; word-break: break-word; }

.notice-list { display: flex; flex-direction: column; }
.notice-item { display: flex; align-items: flex-start; gap: 9px; }
.notice-item + .notice-item { margin-top: 10px; }
.notice-num { width: 22px; height: 22px; flex-shrink: 0; margin-top: 1px; border-radius: 50%; background: #FFF3E3; color: #C2670E; font-size: 10px; font-weight: 800; line-height: 1; display: flex; align-items: center; justify-content: center; font-variant-numeric: tabular-nums; }
.notice-text { flex: 1; min-width: 0; font-size: 13px; line-height: 1.72; color: #4B586E; word-break: break-word; }

.org-card {
  margin-top: 14px; padding: 16px; border-radius: 22px;
  background: linear-gradient(140deg, #FFFFFF 0%, #F8FBFF 100%);
  border: 1px solid rgba(226, 232, 240, 0.7);
  box-shadow: 0 8px 24px rgba(37, 70, 140, 0.06);
}
.org-top { display: flex; align-items: center; gap: 12px; }
.org-avatar { width: 46px; height: 46px; flex-shrink: 0; border-radius: 15px; background: linear-gradient(135deg, #E4EEFF 0%, #DDF8F3 100%); display: flex; align-items: center; justify-content: center; box-shadow: inset 0 0 0 1px rgba(47, 107, 255, 0.08); }
.org-avatar-text { font-size: 18px; font-weight: 900; line-height: 1; color: #2F6BFF; }
.org-main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.org-role { display: block; font-size: 9.5px; font-weight: 800; letter-spacing: 1px; line-height: 1.4; color: #8A94A6; }
.org-name { display: block; margin-top: 2px; font-size: 14px; font-weight: 800; line-height: 1.5; color: #0F172A; word-break: break-word; }
.org-divider { height: 1px; background: rgba(226, 232, 240, 0.75); margin: 13px 0 12px; }
.org-info { display: flex; flex-direction: column; }
.org-line { display: flex; align-items: flex-start; gap: 8px; }
.org-line + .org-line { margin-top: 8px; }
.org-line-label { flex-shrink: 0; width: 82px; font-size: 11.5px; font-weight: 700; line-height: 1.65; color: #7B8AA1; white-space: nowrap; }
.org-line-value { flex: 1; min-width: 0; font-size: 12.5px; line-height: 1.65; color: #3F4B5F; word-break: break-word; }

.detail-foot { margin-top: 22px; display: flex; align-items: center; justify-content: center; gap: 10px; padding-bottom: 4px; }
.detail-foot-line { width: 26px; height: 1px; background: linear-gradient(90deg, rgba(196, 206, 222, 0), #CBD5E1); }
.detail-foot-line:last-child { transform: scaleX(-1); }
.detail-foot-text { font-size: 10.5px; line-height: 1.5; color: #A0ABBD; letter-spacing: 0.3px; white-space: nowrap; }

/* ---------------- 固定底部操作栏 ---------------- */
.action-bar {
  position: fixed; left: 50%; bottom: 0; transform: translateX(-50%); z-index: 60;
  width: 100%; max-width: var(--app-width);
  display: flex; align-items: center; gap: 10px;
  padding: 10px var(--page-pad) calc(10px + env(safe-area-inset-bottom));
  background: rgba(255, 255, 255, 0.95);
  border-top: 1px solid rgba(226, 232, 240, 0.75);
  box-shadow: 0 -10px 30px rgba(31, 54, 110, 0.08);
  backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
  box-sizing: border-box;
}
.fav-action {
  width: 92px; height: 52px; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center; gap: 5px;
  border-radius: 16px; background: #F7F9FD; border: 1px solid #E3E9F3;
  transition: transform 0.18s ease, opacity 0.18s ease, background 0.2s ease, border-color 0.2s ease;
  -webkit-tap-highlight-color: transparent;
}
.fav-action-heart { font-size: 18px; line-height: 1; color: #8290A6; }
.fav-action-label { font-size: 12.5px; font-weight: 700; line-height: 1; color: #6B778C; }
.fav-action.is-active { background: #FFF1F5; border-color: #FFD3DE; }
.fav-action.is-active .fav-action-heart { color: #E11D48; }
.fav-action.is-active .fav-action-label { color: #BE123C; }
.fav-action--pressed { transform: scale(0.95); opacity: 0.88; }

.bar-main {
  flex: 1; min-width: 0; height: 52px; box-sizing: border-box;
  display: flex; align-items: center; justify-content: center; gap: 6px;
  padding: 0 12px; border-radius: 16px;
  background: linear-gradient(135deg, #2F6BFF 0%, #4F8BFF 100%);
  color: #FFFFFF; box-shadow: 0 10px 24px rgba(47, 107, 255, 0.28);
  transition: transform 0.18s ease, opacity 0.18s ease;
  -webkit-tap-highlight-color: transparent;
}
.bar-main-text { font-size: 15px; font-weight: 800; line-height: 1.2; letter-spacing: 0.3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bar-main-arrow { width: 7px; height: 7px; flex-shrink: 0; margin-left: 1px; border-top: 2px solid currentColor; border-right: 2px solid currentColor; transform: rotate(45deg); }
.bar-main--pressed { transform: scale(0.975); opacity: 0.92; }
.bar-main.is-disabled { background: #E8EDF5; color: #8A94A6; box-shadow: none; }

@media (max-width: 360px) {
  .poster { min-height: 148px; margin-top: 18px; }
  .poster-headline { font-size: 26px; }
  .poster-emoji-wrap { width: 96px; height: 96px; }
  .poster-emoji { font-size: 54px; }
  .poster-emoji-ring { width: 114px; height: 114px; top: -10px; left: -10px; }
  .act-title { font-size: 22px; }
  .quota-big { font-size: 28px; }
  .org-line-label { width: 78px; }
  .fav-action { width: 86px; }
}
</style>
