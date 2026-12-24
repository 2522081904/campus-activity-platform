<template>
  <view class="page my-page">
    <!-- 角色主题头部 -->
    <view class="my-hero" :class="'hero--' + role">
      <view class="hero-orb hero-orb--a"></view>
      <view class="hero-orb hero-orb--b"></view>
      <view class="hero-orb hero-orb--c"></view>
      <view class="hero-pattern"></view>

      <view class="hero-top">
        <view class="hero-eyebrow">
          <text class="hero-en">MY SPACE</text>
          <text class="hero-cn">个人中心</text>
        </view>
        <view class="hero-greet">
          <text>{{ greeting }}</text>
          <text class="hero-greet-emoji">{{ greetingEmoji }}</text>
        </view>
      </view>

      <view v-if="user" class="profile">
        <view class="avatar-wrap">
          <view class="avatar">{{ avatarText }}</view>
          <view class="avatar-badge"><text>{{ roleEmoji }}</text></view>
        </view>
        <view class="profile-info">
          <view class="profile-name-row">
            <text class="profile-name">{{ user.name }}</text>
            <view class="profile-role-pill">{{ roleLabel }}</view>
          </view>
          <text class="profile-sub">{{ user.subtitle }}</text>
          <view v-if="isStudent" class="profile-chips">
            <text class="profile-chip">学号 {{ user.studentId }}</text>
            <text class="profile-chip">{{ user.className }}</text>
          </view>
          <view v-else-if="isOrganizer" class="profile-chips">
            <text class="profile-chip">{{ user.organization }}</text>
          </view>
          <view v-else class="profile-chips">
            <text class="profile-chip">院系活动审核 · 守护每一份校园精彩</text>
          </view>
        </view>
      </view>

      <view v-else class="profile">
        <view class="avatar-wrap">
          <view class="avatar avatar--guest">拾</view>
        </view>
        <view class="profile-info">
          <view class="profile-name-row">
            <text class="profile-name">欢迎来到拾光校园</text>
          </view>
          <text class="profile-sub">登录后即可报名活动、收藏心动的瞬间，开启你的校园拾光之旅。</text>
        </view>
      </view>
    </view>

    <!-- 数据概览（按角色展示） -->
    <view v-if="isStudent" class="stats-card card fade-in">
      <view class="stat-item">
        <text class="stat-num num stat-num--primary">{{ studentStats.signed }}</text>
        <text class="stat-label">已报名</text>
      </view>
      <view class="stat-divider"></view>
      <view class="stat-item">
        <text class="stat-num num">{{ studentStats.upcoming }}</text>
        <text class="stat-label">待签到</text>
      </view>
      <view class="stat-divider"></view>
      <view class="stat-item">
        <text class="stat-num num stat-num--accent">{{ studentStats.favorites }}</text>
        <text class="stat-label">我的收藏</text>
      </view>
    </view>

    <view v-else-if="isOrganizer" class="stats-card card fade-in">
      <view class="stat-item">
        <text class="stat-num num stat-num--primary">{{ overview.activityCount }}</text>
        <text class="stat-label">我的活动</text>
      </view>
      <view class="stat-divider"></view>
      <view class="stat-item">
        <text class="stat-num num stat-num--warn">{{ overview.pendingCount }}</text>
        <text class="stat-label">待审核报名</text>
      </view>
      <view class="stat-divider"></view>
      <view class="stat-item">
        <text class="stat-num num stat-num--accent">{{ overviewPercent }}<text class="stat-unit">%</text></text>
        <text class="stat-label">平均签到率</text>
      </view>
    </view>

    <view v-else-if="isAdmin" class="stats-card card fade-in">
      <view class="stat-item">
        <text class="stat-num num stat-num--primary">{{ adminSummary.total }}</text>
        <text class="stat-label">全部活动</text>
      </view>
      <view class="stat-divider"></view>
      <view class="stat-item">
        <text class="stat-num num stat-num--warn">{{ adminSummary.pending }}</text>
        <text class="stat-label">待审核活动</text>
      </view>
      <view class="stat-divider"></view>
      <view class="stat-item">
        <text class="stat-num num stat-num--accent">{{ adminSummary.published }}</text>
        <text class="stat-label">已发布活动</text>
      </view>
    </view>

    <!-- 游客引导 -->
    <view v-if="!user" class="guest-cta fade-in">
      <view class="btn btn-primary btn-block btn-lg" hover-class="btn-pressed" @click="goLogin">
        <text>去登录 · 选择演示身份</text>
      </view>
      <view class="guest-perks card">
        <view class="perk-row"><view class="perk-dot"></view><text class="perk-text"><text class="perk-strong">学生</text>：浏览活动、一键报名、收藏与签到</text></view>
        <view class="perk-row"><view class="perk-dot perk-dot--teal"></view><text class="perk-text"><text class="perk-strong">组织者</text>：发布活动、报名审核、数据统计与现场签到</text></view>
        <view class="perk-row"><view class="perk-dot perk-dot--violet"></view><text class="perk-text"><text class="perk-strong">院系管理员</text>：审核活动、把关内容与发布流程</text></view>
      </view>
    </view>

    <!-- 学生：我的报名 -->
    <template v-if="isStudent">
      <SectionTitle title="我的报名" :subtitle="'共 ' + myRegs.length + ' 条记录 · 有效 ' + studentStats.signed + ' 条'" />
      <view class="filter-row">
        <view
          v-for="f in filterList"
          :key="f.key"
          class="filter-chip"
          :class="{ 'is-active': activeFilter === f.key }"
          hover-class="tap-pressed"
          @click="activeFilter = f.key"
        >
          <text>{{ f.label }}</text>
          <text class="filter-count">{{ f.count }}</text>
        </view>
      </view>

      <view v-if="filteredRegs.length === 0" class="card empty-card fade-in">
        <EmptyState
          emoji="🎈"
          :title="activeFilter === 'all' ? '还没有报名任何活动' : '这个分类下暂时没有记录'"
          :description="activeFilter === 'all' ? '去活动大厅逛逛吧，讲座、演出、志愿与科技活动都在等你。' : '换个筛选条件看看，或者去大厅发现新的心动活动。'"
          :action-text="activeFilter === 'all' ? '去活动大厅看看' : '查看全部报名'"
          @action="handleEmptyAction"
        />
      </view>

      <view v-else class="reg-list">
        <view
          v-for="(item, idx) in filteredRegs"
          :key="item.reg.id"
          class="reg-card card fade-in"
          :style="{ animationDelay: Math.min(idx, 6) * 0.05 + 's' }"
          hover-class="card-pressed"
          :hover-stay-time="70"
          @click="openActivity(item.activity.id)"
        >
          <view class="reg-top">
            <view class="reg-thumb" :style="coverStyleOf(item.activity)">
              <view class="reg-thumb-pattern" :class="'pattern-' + coverPatternOf(item.activity)"></view>
              <text class="reg-thumb-emoji">{{ coverEmojiOf(item.activity) }}</text>
            </view>
            <view class="reg-main">
              <text class="reg-title">{{ item.activity.title }}</text>
              <view class="reg-meta">
                <text class="reg-cat">{{ item.activity.category }}</text>
                <text class="reg-time">{{ formatDateTimeRange(item.activity.startTime, item.activity.endTime) }}</text>
              </view>
              <text class="reg-loc">{{ item.activity.location }}</text>
            </view>
            <view class="reg-badge">
              <StatusBadge :status="item.reg.status" type="registration" />
            </view>
          </view>

          <!-- 按报名状态给出说明 -->
          <view v-if="item.reg.status === 'approved'" class="reg-note note--approved">
            <template v-if="isActivityEnded(item.activity)">
              <text class="note-text">活动已结束，本次报名未签到</text>
            </template>
            <template v-else>
              <text class="note-text">报名已通过，请准时到场参加</text>
              <view class="code-strip">
                <view class="code-left">
                  <text class="code-label">现场签到码</text>
                  <text class="code-hint">签到时向工作人员出示</text>
                </view>
                <text class="code-num">{{ item.reg.checkinCode || '——' }}</text>
              </view>
            </template>
          </view>
          <view v-else-if="item.reg.status === 'pending'" class="reg-note note--pending">
            <text class="note-text">报名信息已提交，正在等待组织者审核。通过后可在这里查看签到码，请留意活动通知。</text>
          </view>
          <view v-else-if="item.reg.status === 'checked_in'" class="reg-note note--checked">
            <text class="note-text">已签到 · {{ formatDateTime(item.reg.checkedInAt, 'MM月DD日 HH:mm') }}，感谢你的到场参与！</text>
          </view>
          <view v-else-if="item.reg.status === 'rejected'" class="reg-note note--rejected">
            <text class="note-text">很遗憾，本次报名未通过审核。原因：{{ item.reg.reviewReason || '报名信息未通过审核' }}</text>
          </view>
          <view v-else class="reg-note note--cancelled">
            <text class="note-text">已取消报名，名额已释放{{ item.reg.cancelledAt ? '（' + formatDateTime(item.reg.cancelledAt, 'MM月DD日 HH:mm') + '）' : '' }}，如仍在报名期内可重新报名。</text>
          </view>

          <view class="reg-foot">
            <view v-if="canCancel(item)" class="reg-btn reg-btn--cancel" hover-class="tap-pressed" @click.stop="handleCancel(item)">
              <text>取消报名</text>
            </view>
            <view class="reg-btn reg-btn--link" hover-class="tap-pressed" @click.stop="openActivity(item.activity.id)">
              <text>查看详情</text>
              <text class="link-arrow">›</text>
            </view>
          </view>
        </view>
      </view>
    </template>

    <!-- 组织者：快捷入口 -->
    <template v-else-if="isOrganizer">
      <SectionTitle title="组织者快捷入口" subtitle="从策划发布到现场签到，一站式管理" />
      <view class="entry-list">
        <view
          v-for="entry in organizerEntries"
          :key="entry.key"
          class="entry-card card"
          hover-class="card-pressed"
          :hover-stay-time="70"
          @click="goPage(entry.url)"
        >
          <view class="entry-icon" :style="{ backgroundColor: entry.soft, color: entry.color }">
            <text class="entry-emoji">{{ entry.emoji }}</text>
          </view>
          <view class="entry-info">
            <view class="entry-title-line">
              <text class="entry-title">{{ entry.title }}</text>
              <view v-if="entry.badge" class="entry-badge" :style="{ backgroundColor: entry.badgeBg || '#FFF1E5', color: entry.badgeColor || '#C2410C' }">
                <text>{{ entry.badge }}</text>
              </view>
            </view>
            <text class="entry-desc">{{ entry.desc }}</text>
          </view>
          <view class="entry-arrow"></view>
        </view>
      </view>
    </template>

    <!-- 管理员：审核台 -->
    <template v-else-if="isAdmin">
      <SectionTitle title="院系审核台" subtitle="把好活动上架前的最后一关" />
      <view class="admin-entry card" hover-class="card-pressed" :hover-stay-time="70" @click="goPage('/pages/admin/review/review')">
        <view class="admin-illustration">
          <view class="admin-illustration-glow"></view>
          <text class="admin-emoji">🛡️</text>
        </view>
        <view class="admin-info">
          <view class="entry-title-line">
            <text class="entry-title">活动审核中心</text>
            <view v-if="adminSummary.pending > 0" class="entry-badge entry-badge--violet">
              <text>{{ adminSummary.pending }} 个待审核</text>
            </view>
          </view>
          <text class="entry-desc">审核组织者提交的活动方案，通过后由组织者上架发布；如有问题可填写原因驳回。</text>
        </view>
        <view class="entry-arrow"></view>
      </view>
      <view class="flow-strip card">
        <view class="flow-step">
          <view class="flow-dot flow-dot--blue"><text>1</text></view>
          <text class="flow-title">组织者提交</text>
          <text class="flow-desc">填写方案并提交审核</text>
        </view>
        <view class="flow-line"></view>
        <view class="flow-step">
          <view class="flow-dot flow-dot--violet"><text>2</text></view>
          <text class="flow-title">院系审核</text>
          <text class="flow-desc">管理员通过或驳回</text>
        </view>
        <view class="flow-line"></view>
        <view class="flow-step">
          <view class="flow-dot flow-dot--teal"><text>3</text></view>
          <text class="flow-title">上架发布</text>
          <text class="flow-desc">组织者发布，学生报名</text>
        </view>
      </view>
    </template>

    <!-- 设置与关于 -->
    <SectionTitle title="设置与关于" />
    <view class="settings-card card">
      <view v-if="user" class="setting-row" hover-class="setting-row--pressed" @click="handleLogout">
        <view class="setting-icon setting-icon--warm"><text>🚪</text></view>
        <view class="setting-texts">
          <text class="setting-label">退出 / 切换演示账号</text>
          <text class="setting-hint">返回登录页，可重新选择学生、组织者或管理员</text>
        </view>
        <view class="setting-arrow"></view>
      </view>
      <view class="setting-row" hover-class="setting-row--pressed" @click="handleReset">
        <view class="setting-icon setting-icon--blue"><text>♻️</text></view>
        <view class="setting-texts">
          <text class="setting-label">重置演示数据</text>
          <text class="setting-hint">清空本机改动，恢复初始种子数据并退出登录</text>
        </view>
        <view class="setting-arrow"></view>
      </view>
      <view class="setting-row" hover-class="setting-row--pressed" @click="showAbout">
        <view class="setting-icon setting-icon--teal"><text>✦</text></view>
        <view class="setting-texts">
          <text class="setting-label">关于拾光校园</text>
          <text class="setting-hint">校园活动服务平台 · Campus Activity Platform</text>
        </view>
        <view class="setting-arrow"></view>
      </view>
    </view>

    <view class="my-footer">
      <text class="my-footer-brand">拾光校园 · SHIGUANG CAMPUS</text>
      <text class="my-footer-slogan">把每一场校园活动，装进你的口袋</text>
      <text class="my-footer-ver">Campus Activity Platform · v1.0.0 · uni-app Vue 3</text>
    </view>

    <BottomNav active="my" />
  </view>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useAppStore, ROLE_META } from '@/store/app.js';
import { formatDateTime, formatDateTimeRange, getDayGreeting } from '@/utils/format.js';
import { isOccupyingStatus } from '@/utils/status.js';
import BottomNav from '@/components/BottomNav.vue';
import StatusBadge from '@/components/StatusBadge.vue';
import SectionTitle from '@/components/SectionTitle.vue';
import EmptyState from '@/components/EmptyState.vue';

const store = useAppStore();
store.init();

const activeFilter = ref('all');

const user = computed(() => store.currentUser);
const role = computed(() => (user.value ? user.value.role : 'guest'));
const roleMeta = computed(() => ROLE_META[role.value] || { label: '游客', emoji: '👋' });
const roleLabel = computed(() => roleMeta.value.label);
const roleEmoji = computed(() => roleMeta.value.emoji);
const isStudent = computed(() => role.value === 'student');
const isOrganizer = computed(() => role.value === 'organizer');
const isAdmin = computed(() => role.value === 'admin');
const avatarText = computed(() => {
  if (!user.value) return '拾';
  return user.value.avatarText || String(user.value.name || '拾').slice(0, 1);
});

const greeting = computed(() => {
  const hello = getDayGreeting(Date.now());
  return user.value ? hello + '，' + user.value.name : hello + '，同学';
});
const greetingEmoji = computed(() => {
  const h = new Date().getHours();
  if (h >= 5 && h < 11) return '☀️';
  if (h >= 11 && h < 14) return '🌤️';
  if (h >= 14 && h < 18) return '🍵';
  return '🌙';
});

// ---------------------------------------------------------------- 学生
const myRegs = computed(() => {
  const u = user.value;
  if (!u || u.role !== 'student') return [];
  const list = [];
  (store.registrations || []).forEach((reg) => {
    if (reg.userId !== u.id) return;
    const activity = store.getActivity(reg.activityId);
    if (activity) list.push({ reg, activity });
  });
  list.sort((a, b) => new Date(b.reg.createdAt).getTime() - new Date(a.reg.createdAt).getTime());
  return list;
});

const studentStats = computed(() => {
  const valid = myRegs.value.filter((item) => isOccupyingStatus(item.reg.status));
  const now = Date.now();
  const upcoming = valid.filter((item) => item.reg.status === 'approved' && !item.reg.checkedIn && new Date(item.activity.endTime).getTime() > now);
  const favCount = (store.favorites || []).filter((id) => store.activities.some((a) => a.id === id)).length;
  return { signed: valid.length, upcoming: upcoming.length, favorites: favCount };
});

const filterList = computed(() => {
  const all = myRegs.value;
  const count = (key) => all.filter((item) => item.reg.status === key).length;
  return [
    { key: 'all', label: '全部', count: all.length },
    { key: 'pending', label: '待审核', count: count('pending') },
    { key: 'approved', label: '已通过', count: count('approved') },
    { key: 'checked_in', label: '已签到', count: count('checked_in') },
  ];
});

const filteredRegs = computed(() => {
  if (activeFilter.value === 'all') return myRegs.value;
  return myRegs.value.filter((item) => item.reg.status === activeFilter.value);
});

function isActivityEnded(activity) {
  return Date.now() >= new Date(activity.endTime).getTime();
}
function canCancel(item) {
  const reg = item.reg;
  const act = item.activity;
  if (!reg || !act) return false;
  if (reg.status !== 'pending' && reg.status !== 'approved') return false;
  if (reg.checkedIn) return false;
  const deadline = new Date(act.registrationDeadline).getTime();
  return Number.isFinite(deadline) && Date.now() < deadline;
}

function confirmDialog(options) {
  return new Promise((resolve) => {
    try {
      uni.showModal({
        ...options,
        success: (res) => resolve(res || { confirm: false }),
        fail: () => resolve({ confirm: false }),
      });
    } catch (err) {
      resolve({ confirm: false });
    }
  });
}

async function handleCancel(item) {
  const res = await confirmDialog({
    title: '取消报名',
    content: '确定要取消「' + item.activity.title + '」的报名吗？取消后名额将立即释放，如仍在报名期内可以重新报名。',
    confirmText: '确认取消',
    confirmColor: '#E11D48',
    cancelText: '再想想',
  });
  if (!res.confirm) return;
  const result = await store.cancelRegistration(item.reg.id);
  uni.showToast({ title: (result && result.message) || '操作完成', icon: 'none' });
}

function handleEmptyAction() {
  if (activeFilter.value !== 'all') {
    activeFilter.value = 'all';
    return;
  }
  goHall();
}

function coverStyleOf(activity) {
  const cover = activity && activity.cover ? activity.cover : {};
  return { background: cover.gradient || 'linear-gradient(135deg, #1E3A8A 0%, #2F6BFF 55%, #5EA8FF 100%)' };
}
function coverEmojiOf(activity) {
  return (activity && activity.cover && activity.cover.emoji) || '✨';
}
function coverPatternOf(activity) {
  return (activity && activity.cover && activity.cover.pattern) || 'glow';
}

function openActivity(id) {
  if (!id) return;
  uni.navigateTo({ url: '/pages/activity/detail?id=' + encodeURIComponent(id) });
}
function goHall() {
  uni.reLaunch({ url: '/pages/hall/hall' });
}
function goLogin() {
  uni.reLaunch({ url: '/pages/login/login' });
}
function goPage(url) {
  uni.reLaunch({ url });
}

// ---------------------------------------------------------------- 组织者 / 管理员
const overview = computed(() => {
  if (!isOrganizer.value) return { activityCount: 0, pendingCount: 0, avgCheckinRate: 0 };
  return store.organizerOverview();
});
const overviewPercent = computed(() => Math.round((overview.value.avgCheckinRate || 0) * 100));

const organizerEntries = computed(() => {
  const pending = overview.value.pendingCount || 0;
  return [
    { key: 'workbench', title: '组织者工作台', desc: '管理活动、查看状态并执行上架 / 下架', emoji: '📋', color: '#2F6BFF', soft: '#EAF1FF', url: '/pages/organizer/workbench/workbench', badge: '' },
    { key: 'editor', title: '发布活动', desc: '创建活动草稿，填写信息后提交审核', emoji: '✏️', color: '#7C5CFC', soft: '#F0ECFF', url: '/pages/organizer/editor/editor', badge: '新建', badgeBg: '#F0ECFF', badgeColor: '#5B3FD6' },
    { key: 'audit', title: '报名审核', desc: '审核学生报名申请，通过或驳回', emoji: '✅', color: '#0B9A8C', soft: '#E3F8F5', url: '/pages/organizer/audit/audit', badge: pending > 0 ? pending + ' 条待审核' : '', badgeBg: '#FFF1E5', badgeColor: '#C2410C' },
    { key: 'stats', title: '数据统计', desc: '查看报名进度、签到率与活动数据', emoji: '📊', color: '#0284C7', soft: '#E3F4FF', url: '/pages/organizer/stats/stats', badge: '' },
    { key: 'checkin', title: '现场签到', desc: '核对签到码，为学生办理入场与撤销', emoji: '📍', color: '#EA7317', soft: '#FFF1E5', url: '/pages/organizer/checkin/checkin', badge: '' },
  ];
});

const adminSummary = computed(() => {
  const acts = store.activities || [];
  return {
    total: acts.length,
    pending: acts.filter((a) => a.status === 'pending_review').length,
    published: acts.filter((a) => a.status === 'published').length,
  };
});

async function handleLogout() {
  const res = await confirmDialog({
    title: '退出登录',
    content: '退出后将返回登录页，你可以重新选择演示身份。本机上的活动与报名数据不会被清除。',
    confirmText: '退出登录',
    confirmColor: '#E11D48',
    cancelText: '取消',
  });
  if (!res.confirm) return;
  await store.logout();
  uni.reLaunch({ url: '/pages/login/login' });
}

async function handleReset() {
  const res = await confirmDialog({
    title: '重置演示数据',
    content: '将清空本机上的全部改动（新增活动、报名记录、收藏、登录状态等），恢复为初始演示数据。此操作不可撤销。',
    confirmText: '确认重置',
    confirmColor: '#E11D48',
    cancelText: '取消',
  });
  if (!res.confirm) return;
  await store.resetDemoData();
  uni.showToast({ title: '演示数据已重置', icon: 'none' });
  uni.reLaunch({ url: '/pages/login/login' });
}

function showAbout() {
  uni.showModal({
    title: '关于拾光校园',
    content: '校园活动服务平台（Campus Activity Platform）\n拾光校园前端演示版基于 uni-app + Vue 3 + Pinia，一套代码同时构建 H5 与微信小程序。\n所有数据仅保存在本机，用于课程实训演示。',
    showCancel: false,
    confirmText: '知道了',
    confirmColor: '#2F6BFF',
  });
}
</script>

<style scoped>
.my-page { padding-top: 0; padding-left: 0; padding-right: 0; padding-bottom: calc(var(--nav-space) + env(safe-area-inset-bottom)); background: var(--c-bg); }
.my-page :deep(.section-title), .my-page :deep(.entry-list), .my-page :deep(.settings-card), .my-page :deep(.my-footer), .my-page :deep(.reg-list), .my-page :deep(.filter-row), .my-page :deep(.empty-card), .my-page :deep(.admin-entry), .my-page :deep(.flow-strip), .my-page :deep(.guest-cta) { margin-left: var(--page-pad); margin-right: var(--page-pad); }

/* 头部 */
.my-hero {
  position: relative;
  margin: 0;
  padding: calc(env(safe-area-inset-top) + 18px) var(--page-pad) 34px;
  border-radius: 0 0 32px 32px;
  overflow: hidden;
  color: #FFFFFF;
}
.hero--student, .hero--guest { background: linear-gradient(135deg, #1B47D6 0%, #2F6BFF 46%, #2BA6EE 100%); }
.hero--organizer { background: linear-gradient(135deg, #075E57 0%, #0D9E90 50%, #34C6B2 100%); }
.hero--admin { background: linear-gradient(135deg, #3E2BC2 0%, #6653F2 48%, #9675FF 100%); }
.hero-orb { position: absolute; border-radius: 50%; pointer-events: none; }
.hero-orb--a { width: 210px; height: 210px; right: -70px; top: -100px; background: radial-gradient(circle at 35% 35%, rgba(255, 255, 255, 0.24), rgba(255, 255, 255, 0) 68%); }
.hero-orb--b { width: 150px; height: 150px; right: 40px; bottom: -84px; background: radial-gradient(circle, rgba(255, 255, 255, 0.14), rgba(255, 255, 255, 0) 70%); }
.hero-orb--c { width: 100px; height: 100px; left: -46px; top: 66px; background: radial-gradient(circle, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0) 70%); }
.hero-pattern { position: absolute; right: 0; top: 0; width: 220px; height: 100%; background-image: radial-gradient(rgba(255, 255, 255, 0.2) 1.3px, transparent 1.4px); background-size: 15px 15px; opacity: 0.55; pointer-events: none; -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000000 100%); mask-image: linear-gradient(90deg, transparent 0%, #000000 100%); }
.hero-top { position: relative; z-index: 1; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.hero-eyebrow { display: flex; align-items: center; gap: 7px; }
.hero-en { font-size: 9.5px; font-weight: 800; letter-spacing: 1.8px; color: rgba(255, 255, 255, 0.82); line-height: 1.4; }
.hero-cn { font-size: 11.5px; font-weight: 600; color: rgba(255, 255, 255, 0.82); line-height: 1.4; padding-left: 7px; border-left: 1px solid rgba(255, 255, 255, 0.34); }
.hero-greet { display: flex; align-items: center; gap: 4px; font-size: 11.5px; font-weight: 600; color: rgba(255, 255, 255, 0.88); line-height: 1.4; white-space: nowrap; }
.hero-greet-emoji { font-size: 13px; line-height: 1; }
.profile { position: relative; z-index: 1; display: flex; align-items: center; gap: 14px; margin-top: 18px; }
.avatar-wrap { position: relative; flex-shrink: 0; width: 66px; height: 66px; }
.avatar {
  width: 64px;
  height: 64px;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.2);
  border: 1.5px solid rgba(255, 255, 255, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  font-weight: 800;
  color: #FFFFFF;
  line-height: 1;
  letter-spacing: 0;
  box-shadow: 0 10px 24px rgba(8, 20, 60, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.25);
  box-sizing: border-box;
}
.avatar-badge {
  position: absolute;
  right: -4px;
  bottom: -4px;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: #FFFFFF;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  line-height: 1;
  box-shadow: 0 4px 10px rgba(8, 20, 60, 0.2);
}
.profile-info { flex: 1; min-width: 0; }
.profile-name-row { display: flex; align-items: center; flex-wrap: wrap; gap: 7px; }
.profile-name { font-size: 23px; font-weight: 800; color: #FFFFFF; line-height: 1.3; letter-spacing: 0.3px; }
.profile-role-pill { display: inline-flex; align-items: center; height: 22px; padding: 0 9px; border-radius: 999px; background: rgba(255, 255, 255, 0.2); border: 1px solid rgba(255, 255, 255, 0.28); font-size: 10.5px; font-weight: 700; line-height: 1; color: #FFFFFF; white-space: nowrap; }
.profile-sub { display: block; margin-top: 4px; font-size: 12px; line-height: 1.55; color: rgba(255, 255, 255, 0.85); }
.profile-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.profile-chip { display: inline-flex; align-items: center; height: 22px; padding: 0 8px; border-radius: 7px; background: rgba(255, 255, 255, 0.15); font-size: 10px; font-weight: 600; color: rgba(255, 255, 255, 0.92); line-height: 1; white-space: nowrap; letter-spacing: 0.2px; }

/* 概览统计卡（悬浮在头部下方） */
.stats-card {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  margin: -22px var(--page-pad) 0;
  padding: 14px 6px;
  border-radius: 20px;
  background: #FFFFFF;
  box-shadow: 0 12px 30px rgba(31, 54, 110, 0.12), 0 2px 4px rgba(31, 54, 110, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.9);
}
.stat-item { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; min-width: 0; }
.stat-num { font-size: 24px; font-weight: 800; color: var(--c-text-strong); line-height: 1.25; letter-spacing: -0.3px; }
.stat-num--primary { color: var(--c-primary); }
.stat-num--accent { color: #0B9A8C; }
.stat-num--warn { color: #D97706; }
.stat-unit { font-size: 12px; font-weight: 700; margin-left: 1px; opacity: 0.75; }
.stat-label { font-size: 11.5px; font-weight: 600; color: var(--c-text-weak); line-height: 1.4; white-space: nowrap; }
.stat-divider { width: 1px; height: 28px; background: var(--c-line); flex-shrink: 0; }

/* 学生筛选 */
.filter-row { display: flex; align-items: center; gap: 8px; margin-top: -2px; margin-bottom: 13px; }
.filter-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 32px;
  padding: 0 12px;
  border-radius: 999px;
  background: #FFFFFF;
  border: 1px solid var(--c-line);
  font-size: 12px;
  font-weight: 600;
  color: var(--c-text-sub);
  line-height: 1;
  white-space: nowrap;
  transition: transform 0.18s ease, background 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
}
.filter-chip.is-active { background: linear-gradient(135deg, #2F6BFF 0%, #4F8BFF 100%); color: #FFFFFF; border-color: transparent; box-shadow: 0 6px 14px rgba(47, 107, 255, 0.24); font-weight: 700; }
.filter-count { font-size: 10px; font-weight: 700; opacity: 0.7; font-variant-numeric: tabular-nums; }
.empty-card { padding: 4px 0 8px; margin-top: 2px; border-radius: 22px; }

/* 报名卡片 */
.reg-list { margin-top: 2px; }
.reg-card {
  padding: 14px 14px 12px;
  margin-bottom: 12px;
  border-radius: 21px;
  background: #FFFFFF;
  box-shadow: 0 8px 24px rgba(37, 70, 140, 0.07), 0 1px 2px rgba(37, 70, 140, 0.03);
  border: 1px solid rgba(226, 232, 240, 0.6);
  transition: transform 0.2s ease, opacity 0.2s ease;
}
.reg-top { display: flex; align-items: flex-start; gap: 10px; }
.reg-thumb { position: relative; width: 58px; height: 58px; border-radius: 15px; overflow: hidden; flex-shrink: 0; box-shadow: 0 4px 10px rgba(31, 54, 110, 0.12); }
.reg-thumb-pattern { position: absolute; left: 0; top: 0; width: 100%; height: 100%; opacity: 0.9; }
.reg-thumb-emoji { position: absolute; right: 4px; bottom: -1px; font-size: 27px; line-height: 1.2; transform: rotate(-6deg); filter: drop-shadow(0 3px 5px rgba(0, 0, 0, 0.22)); }
.reg-main { flex: 1; min-width: 0; }
.reg-title { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; font-size: 15px; font-weight: 800; color: var(--c-text-strong); line-height: 1.42; letter-spacing: 0.1px; word-break: break-all; }
.reg-meta { display: flex; align-items: center; gap: 6px; margin-top: 5px; min-width: 0; }
.reg-cat { flex-shrink: 0; display: inline-flex; align-items: center; height: 18px; padding: 0 5px; border-radius: 5px; background: var(--c-primary-soft); color: var(--c-primary-dark); font-size: 9.5px; font-weight: 700; line-height: 1; }
.reg-time { flex: 1; min-width: 0; font-size: 11px; color: var(--c-text-sub); line-height: 1.5; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.reg-loc { display: block; margin-top: 4px; font-size: 11px; color: var(--c-text-weak); line-height: 1.5; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.reg-badge { flex-shrink: 0; margin-left: 1px; margin-top: 1px; }

.reg-note { margin-top: 11px; padding: 9px 11px; border-radius: 13px; font-size: 11.5px; line-height: 1.65; }
.note-text { display: block; }
.note--approved { background: #F0FBF4; color: #1B7A43; }
.note--pending { background: #FFF8EC; color: #9A5B08; }
.note--checked { background: #EAF1FF; color: #1F4FD8; }
.note--rejected { background: #FFF1F3; color: #BE123C; }
.note--cancelled { background: #F3F5F8; color: #5B6472; }
.code-strip { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 8px; padding: 8px 11px; border-radius: 11px; background: #FFFFFF; border: 1px dashed rgba(22, 163, 74, 0.35); }
.code-left { display: flex; flex-direction: column; min-width: 0; }
.code-label { font-size: 11px; font-weight: 700; color: #15803D; line-height: 1.4; }
.code-hint { font-size: 10px; color: #6E9B80; line-height: 1.4; margin-top: 1px; }
.code-num { flex-shrink: 0; font-size: 21px; font-weight: 800; letter-spacing: 2px; color: #15803D; line-height: 1; font-variant-numeric: tabular-nums; }

.reg-foot { display: flex; align-items: center; justify-content: flex-end; gap: 8px; margin-top: 11px; padding-top: 10px; border-top: 1px dashed rgba(220, 226, 234, 0.9); }
.reg-btn { display: inline-flex; align-items: center; justify-content: center; height: 32px; padding: 0 13px; border-radius: 10px; font-size: 12px; font-weight: 700; line-height: 1; white-space: nowrap; transition: transform 0.18s ease, opacity 0.18s ease; }
.reg-btn--cancel { color: var(--c-danger); background: var(--c-danger-soft); }
.reg-btn--link { color: var(--c-primary-dark); background: var(--c-primary-soft); }
.link-arrow { font-size: 15px; line-height: 1; margin-left: 2px; margin-top: -1px; }

/* 组织者入口 */
.entry-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 13px 14px;
  margin-bottom: 10px;
  border-radius: 19px;
  background: #FFFFFF;
  box-shadow: 0 6px 20px rgba(37, 70, 140, 0.06), 0 1px 2px rgba(37, 70, 140, 0.03);
  border: 1px solid rgba(226, 232, 240, 0.6);
  transition: transform 0.2s ease, opacity 0.2s ease;
}
.entry-icon { width: 44px; height: 44px; border-radius: 14px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.entry-emoji { font-size: 22px; line-height: 1; }
.entry-info { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.entry-title-line { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
.entry-title { font-size: 15px; font-weight: 800; color: var(--c-text-strong); line-height: 1.4; letter-spacing: 0.1px; }
.entry-desc { display: block; margin-top: 2px; font-size: 11.5px; color: var(--c-text-weak); line-height: 1.55; }
.entry-badge { display: inline-flex; align-items: center; height: 20px; padding: 0 7px; border-radius: 6px; background: #FFF1E5; color: #C2410C; font-size: 10px; font-weight: 700; line-height: 1; white-space: nowrap; }
.entry-badge--violet { background: #F0ECFF; color: #5B3FD6; }
.entry-arrow { width: 7px; height: 7px; border-top: 1.8px solid #B3BDCC; border-right: 1.8px solid #B3BDCC; transform: rotate(45deg); flex-shrink: 0; margin-right: 3px; }

/* 管理员 */
.admin-entry {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 15px 14px;
  margin-bottom: 11px;
  border-radius: 21px;
  background: linear-gradient(135deg, #FFFFFF 0%, #F7F4FF 100%);
  box-shadow: 0 8px 24px rgba(73, 53, 160, 0.08), 0 1px 2px rgba(73, 53, 160, 0.03);
  border: 1px solid rgba(226, 232, 240, 0.7);
  transition: transform 0.2s ease, opacity 0.2s ease;
}
.admin-illustration { position: relative; width: 48px; height: 48px; border-radius: 16px; background: linear-gradient(135deg, #EFEAFF 0%, #E6F4FF 100%); display: flex; align-items: center; justify-content: center; flex-shrink: 0; overflow: hidden; }
.admin-illustration-glow { position: absolute; width: 36px; height: 36px; border-radius: 50%; background: rgba(124, 92, 252, 0.2); filter: blur(6px); }
.admin-emoji { position: relative; z-index: 1; font-size: 25px; line-height: 1; }
.admin-info { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.flow-strip { display: flex; align-items: flex-start; justify-content: space-between; padding: 14px 8px 13px; margin-bottom: 2px; border-radius: 20px; background: #FFFFFF; }
.flow-step { flex: 1; display: flex; flex-direction: column; align-items: center; text-align: center; min-width: 0; padding: 0 2px; }
.flow-dot { width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 800; line-height: 1; margin-bottom: 6px; }
.flow-dot--blue { background: #EAF1FF; color: #2F6BFF; }
.flow-dot--violet { background: #F0ECFF; color: #6D4DE8; }
.flow-dot--teal { background: #E3F8F5; color: #0B9A8C; }
.flow-title { font-size: 11.5px; font-weight: 700; color: var(--c-text); line-height: 1.4; white-space: nowrap; }
.flow-desc { margin-top: 2px; font-size: 10px; color: var(--c-text-weak); line-height: 1.45; }
.flow-line { width: 14px; height: 1px; background: #D5DEEA; margin-top: 12px; flex-shrink: 0; }

/* 游客 */
.guest-cta { margin-top: 18px; }
.guest-perks { margin-top: 14px; padding: 15px 16px; border-radius: 20px; background: #FFFFFF; }
.perk-row { display: flex; align-items: flex-start; gap: 8px; margin-top: 8px; }
.perk-row:first-child { margin-top: 0; }
.perk-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--c-primary); margin-top: 7px; flex-shrink: 0; }
.perk-dot--teal { background: #0FA99A; }
.perk-dot--violet { background: #7C5CFC; }
.perk-text { flex: 1; font-size: 12.5px; color: var(--c-text-sub); line-height: 1.65; }
.perk-strong { font-weight: 800; color: var(--c-text-strong); }

/* 设置 */
.settings-card { padding: 2px 14px; border-radius: 21px; background: #FFFFFF; }
.setting-row { display: flex; align-items: center; gap: 11px; padding: 13px 0; border-bottom: 1px solid rgba(230, 234, 242, 0.8); transition: opacity 0.18s ease; }
.setting-row:last-child { border-bottom: 0; }
.setting-row--pressed { opacity: 0.6; }
.setting-icon { width: 34px; height: 34px; border-radius: 11px; display: flex; align-items: center; justify-content: center; font-size: 16px; line-height: 1; flex-shrink: 0; }
.setting-icon--warm { background: #FFF1E5; }
.setting-icon--blue { background: #EAF1FF; }
.setting-icon--teal { background: #E3F8F5; color: #0B9A8C; }
.setting-texts { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.setting-label { font-size: 14px; font-weight: 700; color: var(--c-text); line-height: 1.45; }
.setting-hint { display: block; margin-top: 2px; font-size: 10.5px; color: var(--c-text-weak); line-height: 1.5; }
.setting-arrow { width: 6px; height: 6px; border-top: 1.6px solid #B3BDCC; border-right: 1.6px solid #B3BDCC; transform: rotate(45deg); flex-shrink: 0; margin-right: 2px; }

.my-footer { display: flex; flex-direction: column; align-items: center; padding: 26px 0 6px; text-align: center; }
.my-footer-brand { font-size: 10px; font-weight: 800; letter-spacing: 1.8px; color: #9AA6B8; line-height: 1.5; }
.my-footer-slogan { margin-top: 4px; font-size: 11px; color: #9AA6B8; letter-spacing: 0.4px; line-height: 1.6; }
.my-footer-ver { margin-top: 2px; font-size: 9px; color: #B3BDCC; letter-spacing: 0.3px; line-height: 1.6; }

@media (max-width: 350px) {
  .profile-name { font-size: 21px; }
  .reg-thumb { width: 52px; height: 52px; border-radius: 14px; }
  .reg-thumb-emoji { font-size: 24px; }
  .reg-card { padding-left: 12px; padding-right: 12px; }
  .filter-chip { padding: 0 9px; font-size: 11.5px; height: 31px; }
  .filter-row { gap: 6px; }
  .stat-num { font-size: 22px; }
}
</style>
