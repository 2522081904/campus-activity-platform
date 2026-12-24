<template>
  <view class="page favorites-page">
    <AppHeader title="我的收藏" eyebrow="MY FAVORITES">
      <template #right>
        <view v-if="isStudent" class="header-count">
          <text class="header-count-heart">♥</text>
          <text class="header-count-num">{{ totalCount }}</text>
        </view>
      </template>
    </AppHeader>

    <view v-if="loading" class="fav-skeleton">
      <view class="sk sk-hero"></view>
      <view class="sk-row">
        <view class="sk sk-tab"></view>
        <view class="sk sk-tab sk-tab--sm"></view>
      </view>
      <view v-for="n in 2" :key="n" class="sk-card">
        <view class="sk sk-card-cover"></view>
        <view class="sk-card-body">
          <view class="sk sk-line sk-line--tag"></view>
          <view class="sk sk-line sk-line--title"></view>
          <view class="sk sk-line sk-line--sub"></view>
          <view class="sk sk-line sk-line--meta"></view>
          <view class="sk sk-line sk-line--meta2"></view>
        </view>
      </view>
    </view>

    <view v-else-if="loadError" class="empty-card error-card card fade-in">
      <EmptyState
        emoji="😵"
        title="收藏加载遇到点问题"
        description="本地数据可能暂时没有读取成功，请重新加载；若仍无法恢复，可返回登录页重新进入。"
        action-text="重新加载"
        @action="retryLoad"
      />
    </view>

    <view v-else-if="!isStudent" class="guide-wrap">
      <view class="guide-card card fade-in">
        <EmptyState
          :emoji="guide.emoji"
          :title="guide.title"
          :description="guide.description"
          :action-text="guide.actionText"
          @action="handleGuideAction"
        />
      </view>
      <view class="perks-card fade-in">
        <view class="perk">
          <view class="perk-icon perk-icon--pink"><text>♥</text></view>
          <view class="perk-texts">
            <text class="perk-title">收藏心动</text>
            <text class="perk-desc">点亮活动右上角的小爱心，把喜欢的活动收进这里</text>
          </view>
        </view>
        <view class="perk">
          <view class="perk-icon perk-icon--blue"><text>⏰</text></view>
          <view class="perk-texts">
            <text class="perk-title">随时掌握进度</text>
            <text class="perk-desc">名额余量、报名截止时间一目了然，不再错过心动</text>
          </view>
        </view>
        <view class="perk">
          <view class="perk-icon perk-icon--teal"><text>↗</text></view>
          <view class="perk-texts">
            <text class="perk-title">一键前往报名</text>
            <text class="perk-desc">从收藏夹打开活动详情，快速完成报名</text>
          </view>
        </view>
      </view>
      <text class="guide-foot">拾光校园 · 把喜欢留在这里</text>
    </view>

    <template v-else>
      <view class="fav-hero fade-in">
        <view class="fav-hero-orb fav-hero-orb--a"></view>
        <view class="fav-hero-orb fav-hero-orb--b"></view>
        <view class="fav-hero-main">
          <text class="fav-hero-eyebrow">MY COLLECTION</text>
          <view class="fav-hero-title-row">
            <text class="fav-hero-num">{{ totalCount }}</text>
            <text class="fav-hero-title">{{ totalCount > 0 ? '场心动，已为你收好' : '场心动，等你来收藏' }}</text>
          </view>
          <text class="fav-hero-sub">{{ heroSub }}</text>
        </view>
        <view class="fav-hero-badge">
          <text class="fav-hero-heart">♥</text>
          <view class="fav-hero-spark fav-hero-spark--a"></view>
          <view class="fav-hero-spark fav-hero-spark--b"></view>
        </view>
      </view>

      <template v-if="totalCount === 0">
        <view class="empty-card card fade-in">
          <EmptyState
            emoji="🤍"
            title="还没有收藏的活动"
            description="遇到心动的校园活动，点亮右上角的小爱心，就能在这里随时找到它。"
            action-text="去大厅看看"
            @action="goHall"
          />
          <view class="empty-hint-row">
            <view class="empty-hint-dot"></view>
            <text class="empty-hint-text">讲座、演出、志愿与科技活动，总有一场适合你</text>
          </view>
        </view>
      </template>

      <template v-else>
        <view class="filter-row fade-in">
          <view class="filter-tab" :class="{ 'is-active': activeFilter === 'all' }" hover-class="filter-tab--pressed" @click="setFilter('all')">
            <text class="filter-label">全部收藏</text>
            <text class="filter-count">{{ totalCount }}</text>
          </view>
          <view class="filter-tab" :class="{ 'is-active': activeFilter === 'signup' }" hover-class="filter-tab--pressed" @click="setFilter('signup')">
            <text class="filter-label">报名中</text>
            <text class="filter-count">{{ signupCount }}</text>
          </view>
        </view>

        <view v-if="displayList.length === 0" class="empty-card card fade-in">
          <EmptyState
            emoji="⏳"
            title="暂时没有可报名的收藏"
            description="你收藏的活动可能已截止、满员或结束。去大厅看看其他正在报名的精彩活动吧。"
            action-text="查看全部收藏"
            @action="showAll"
          />
          <view class="empty-extra" hover-class="tap-pressed" @click="goHall">
            <text>去大厅逛逛</text>
            <view class="empty-extra-arrow"></view>
          </view>
        </view>

        <view v-else class="fav-list">
          <view
            v-for="(a, idx) in displayList"
            :key="refreshTick + '-' + a.id"
            class="fav-item"
            :style="{ animationDelay: Math.min(idx, 5) * 0.05 + 's' }"
          >
            <ActivityCard
              :activity="a"
              :favorite="store.isFavorite(a.id)"
              show-favorite
              @open="onCardOpen"
              @favorite="onCardFavorite"
            />
          </view>
        </view>

        <view v-if="displayList.length > 0" class="list-end">
          <view class="list-end-line"></view>
          <text class="list-end-text">{{ activeFilter === 'all' ? '已展示全部 ' + totalCount + ' 个收藏' : '共 ' + signupCount + ' 个可报名收藏' }}</text>
          <view class="list-end-line"></view>
        </view>
        <view v-if="displayList.length > 0" class="fav-tip">
          <text class="fav-tip-dot">·</text>
          <text>取消收藏后，可在提示条中点击「撤销」恢复</text>
        </view>
      </template>
    </template>

    <BottomNav active="favorites" />

    <!-- 撤销提示条 -->
    <view v-if="lastRemoved" class="undo-bar fade-only">
      <view class="undo-icon"><text>♥</text></view>
      <text class="undo-text">已取消收藏 · {{ lastRemoved.title }}</text>
      <view class="undo-btn" hover-class="tap-pressed" @click="undoRemove"><text>撤销</text></view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, watch, onUnmounted } from 'vue';
import { onLoad, onShow, onUnload } from '@dcloudio/uni-app';
import { useAppStore, ROLE_META } from '@/store/app.js';
import AppHeader from '@/components/AppHeader.vue';
import EmptyState from '@/components/EmptyState.vue';
import ActivityCard from '@/components/ActivityCard.vue';
import BottomNav from '@/components/BottomNav.vue';

const store = useAppStore();
store.init();

const loading = ref(true);
const loadError = ref(false);
const activeFilter = ref('all');
const nowTick = ref(Date.now());
const refreshTick = ref(0);
const lastRemoved = ref(null);

let skeletonTimer = null;
let undoTimer = null;
let alive = true;

const user = computed(() => store.currentUser);
const role = computed(() => (user.value ? user.value.role : 'guest'));
const isStudent = computed(() => role.value === 'student');
const roleLabel = computed(() => {
  const meta = ROLE_META[role.value];
  return meta ? meta.label : '当前';
});

// 仅展示仍存在且已发布的活动，失效 / 下架 / 删除的收藏 id 自动过滤
const favoriteActivities = computed(() => {
  nowTick.value;
  const ids = Array.isArray(store.favorites) ? store.favorites : [];
  const list = [];
  ids.forEach((fid) => {
    const act = store.getActivity(fid);
    if (act && act.status === 'published') list.push(act);
  });
  return list;
});

const signupActivities = computed(() => {
  nowTick.value;
  return favoriteActivities.value.filter((a) => store.getRemaining(a).canSignup);
});

const totalCount = computed(() => favoriteActivities.value.length);
const signupCount = computed(() => signupActivities.value.length);
const displayList = computed(() => (activeFilter.value === 'signup' ? signupActivities.value : favoriteActivities.value));

const heroSub = computed(() => {
  if (totalCount.value === 0) return '去大厅点亮小爱心，把喜欢的活动收进这里';
  if (signupCount.value > 0) return '其中 ' + signupCount.value + ' 场正在报名，别错过心动时刻';
  return '收藏的活动暂未开放报名，去大厅发现更多精彩吧';
});

const guide = computed(() => {
  if (!user.value) {
    return {
      emoji: '💙',
      title: '登录后收藏心动的活动',
      description: '登录学生演示账号，点亮活动右上角的小爱心，把喜欢的校园活动都收进这里，随时回来看看。',
      actionText: '去登录',
    };
  }
  return {
    emoji: '🎓',
    title: '收藏夹是学生的专属空间',
    description: '当前登录的是' + roleLabel.value + '账号。切换到学生账号后，即可收藏活动并在这里随时查看。',
    actionText: '切换为学生账号',
  };
});

watch(isStudent, (val) => {
  if (!val) {
    clearUndo();
    lastRemoved.value = null;
  }
});

watch(totalCount, (n) => {
  if (n === 0) activeFilter.value = 'all';
});

// ------------------------------------------------------------------ 交互
function setFilter(key) {
  if (activeFilter.value === key) return;
  activeFilter.value = key;
}
function showAll() {
  activeFilter.value = 'all';
}
function goHall() {
  uni.reLaunch({ url: '/pages/hall/hall' });
}
function goLogin() {
  uni.navigateTo({
    url: '/pages/login/login',
    fail: () => { uni.reLaunch({ url: '/pages/login/login' }); },
  });
}
function handleGuideAction() {
  if (!user.value) {
    goLogin();
    return;
  }
  uni.reLaunch({ url: '/pages/login/login' });
}
function onCardOpen() {
  // ActivityCard 内部已完成详情跳转，这里无需重复 navigateTo
}

function clearUndo() {
  if (undoTimer) {
    clearTimeout(undoTimer);
    undoTimer = null;
  }
}
function onCardFavorite(id, favorited) {
  if (!id) return;
  nowTick.value = Date.now();
  if (favorited) {
    // 重新收藏（例如撤销后再次点击）无需提示条
    return;
  }
  const act = store.getActivity(id);
  lastRemoved.value = { id, title: act ? act.title || '校园活动' : '该活动' };
  clearUndo();
  undoTimer = setTimeout(() => {
    undoTimer = null;
    lastRemoved.value = null;
  }, 4500);
}
async function undoRemove() {
  const item = lastRemoved.value;
  clearUndo();
  lastRemoved.value = null;
  if (!item) return;
  if (!store.getActivity(item.id)) {
    uni.showToast({ title: '活动已不存在，无法恢复收藏', icon: 'none' });
    return;
  }
  try {
    if (!store.isFavorite(item.id)) await store.toggleFavorite(item.id);
  } catch (err) {
    // 下方统一反馈
  }
  if (store.isFavorite(item.id)) {
    uni.showToast({ title: '已恢复收藏', icon: 'none' });
  } else {
    uni.showToast({ title: '恢复收藏失败，请重试', icon: 'none' });
  }
  nowTick.value = Date.now();
}

// ------------------------------------------------------------------ 生命周期
function clearTimers() {
  if (skeletonTimer) { clearTimeout(skeletonTimer); skeletonTimer = null; }
  if (undoTimer) { clearTimeout(undoTimer); undoTimer = null; }
}

function startSkeleton(delay) {
  if (skeletonTimer) clearTimeout(skeletonTimer);
  skeletonTimer = setTimeout(() => {
    skeletonTimer = null;
    if (!alive) return;
    loading.value = false;
  }, delay);
}

function retryLoad() {
  if (loading.value) return;
  loadError.value = false;
  loading.value = true;
  try {
    store.init();
    nowTick.value = Date.now();
  } catch (err) {
    loadError.value = true;
  }
  refreshTick.value += 1;
  startSkeleton(380);
}

onLoad(() => {
  alive = true;
  loading.value = true;
  loadError.value = false;
  try {
    store.init();
  } catch (err) {
    loadError.value = true;
  }
  nowTick.value = Date.now();
  refreshTick.value += 1;
  startSkeleton(380);
});

onShow(() => {
  nowTick.value = Date.now();
  if (loading.value === false) refreshTick.value += 1;
});

onUnload(() => {
  alive = false;
  clearTimers();
});
onUnmounted(() => {
  alive = false;
  clearTimers();
});
</script>

<style scoped>
.favorites-page {
  background: linear-gradient(180deg, #EAF1FF 0px, #F2F6FD 214px, #F5F7FB 384px);
  padding-bottom: calc(var(--nav-space) + 8px);
}
.header-count {
  display: inline-flex; align-items: center; gap: 4px; height: 30px; padding: 0 11px;
  border-radius: 999px; background: #FFFFFF; border: 1px solid rgba(226, 232, 240, 0.9);
  box-shadow: 0 4px 12px rgba(37, 70, 140, 0.06);
}
.header-count-heart { font-size: 12px; line-height: 1; color: #E11D48; }
.header-count-num { font-size: 12.5px; font-weight: 800; line-height: 1; color: #24324A; font-variant-numeric: tabular-nums; }

/* ---------------- 骨架 ---------------- */
.fav-skeleton { padding-top: 4px; }
.sk { background: #E4EBF5; border-radius: 12px; animation: skPulse 1.25s ease-in-out infinite; }
.sk-hero { height: 104px; border-radius: 24px; background: linear-gradient(125deg, #DDE8F6 0%, #E8F1F9 55%, #DDEDF0 100%); }
.sk-row { display: flex; align-items: center; gap: 8px; margin-top: 14px; }
.sk-tab { width: 98px; height: 36px; border-radius: 999px; }
.sk-tab--sm { width: 84px; }
.sk-card { margin-top: 14px; background: #FFFFFF; border-radius: 22px; overflow: hidden; box-shadow: 0 10px 30px rgba(37, 70, 140, 0.06); }
.sk-card-cover { height: 134px; border-radius: 0; background: linear-gradient(125deg, #DDE7F4 0%, #EEF3FA 100%); }
.sk-card-body { padding: 14px 16px 17px; }
.sk-line { height: 12px; margin-top: 10px; border-radius: 8px; }
.sk-line--tag { width: 72px; height: 20px; margin-top: 0; border-radius: 7px; }
.sk-line--title { width: 86%; height: 18px; margin-top: 11px; }
.sk-line--sub { width: 62%; }
.sk-line--meta { width: 48%; height: 11px; margin-top: 15px; }
.sk-line--meta2 { width: 56%; height: 11px; margin-top: 8px; }
@keyframes skPulse {
  0%, 100% { opacity: 0.55; }
  50% { opacity: 1; }
}

/* ---------------- 通用卡片 ---------------- */
.empty-card {
  margin-top: 14px; padding: 6px 6px 16px; border-radius: 24px;
  background: #FFFFFF; border: 1px solid rgba(226, 232, 240, 0.6);
  box-shadow: 0 10px 30px rgba(37, 70, 140, 0.07);
}
.error-card { margin-top: 6px; }
.empty-hint-row { display: flex; align-items: center; justify-content: center; gap: 6px; margin: -2px 16px 0; padding: 10px 12px; border-radius: 13px; background: #F7F9FD; border: 1px solid #EDF1F8; }
.empty-hint-dot { width: 5px; height: 5px; flex-shrink: 0; border-radius: 50%; background: #2F6BFF; }
.empty-hint-text { font-size: 11px; line-height: 1.55; color: #7B879B; text-align: center; }
.empty-extra { display: flex; align-items: center; justify-content: center; gap: 4px; height: 38px; margin-top: -8px; color: #2F6BFF; font-size: 12px; font-weight: 700; line-height: 1; transition: opacity 0.18s ease; }
.empty-extra-arrow { width: 5px; height: 5px; border-top: 1.6px solid #2F6BFF; border-right: 1.6px solid #2F6BFF; transform: rotate(45deg); }

/* ---------------- 登录引导 ---------------- */
.guide-wrap { padding-top: 6px; }
.guide-card { padding: 14px 8px 18px; border-radius: 26px; background: #FFFFFF; border: 1px solid rgba(226, 232, 240, 0.65); box-shadow: 0 12px 32px rgba(37, 70, 140, 0.08); }
.perks-card { margin-top: 12px; padding: 16px 15px 15px; border-radius: 22px; background: #FFFFFF; border: 1px solid rgba(226, 232, 240, 0.65); box-shadow: 0 8px 24px rgba(37, 70, 140, 0.05); }
.perk { display: flex; align-items: center; gap: 11px; }
.perk + .perk { margin-top: 14px; }
.perk-icon { width: 38px; height: 38px; flex-shrink: 0; border-radius: 13px; display: flex; align-items: center; justify-content: center; font-size: 17px; line-height: 1; }
.perk-icon--pink { background: #FFF1F5; color: #E11D48; font-size: 18px; }
.perk-icon--blue { background: #EAF1FF; color: #2F6BFF; }
.perk-icon--teal { background: #E3F8F5; color: #0FA99A; font-weight: 800; font-size: 19px; }
.perk-texts { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.perk-title { display: block; font-size: 13px; font-weight: 800; line-height: 1.4; color: #24324A; }
.perk-desc { display: block; margin-top: 2px; font-size: 11px; line-height: 1.55; color: #7B879B; }
.guide-foot { display: block; margin-top: 18px; text-align: center; font-size: 10.5px; line-height: 1.5; color: #A0ABBD; letter-spacing: 0.3px; }

/* ---------------- 学生：头部摘要 ---------------- */
.fav-hero {
  position: relative; overflow: hidden; display: flex; align-items: center; justify-content: space-between; gap: 12px;
  margin-top: 4px; padding: 17px 16px; border-radius: 24px;
  background: linear-gradient(135deg, #E6EFFF 0%, #EFF5FF 46%, #E7FAF5 100%);
  border: 1px solid rgba(255, 255, 255, 0.92);
  box-shadow: 0 10px 28px rgba(37, 70, 140, 0.08);
}
.fav-hero-orb { position: absolute; border-radius: 50%; pointer-events: none; }
.fav-hero-orb--a { width: 150px; height: 150px; right: -48px; top: -62px; background: radial-gradient(circle, rgba(255, 255, 255, 0.8) 0%, rgba(255, 255, 255, 0) 70%); }
.fav-hero-orb--b { width: 116px; height: 116px; left: -44px; bottom: -62px; background: radial-gradient(circle, rgba(47, 107, 255, 0.12) 0%, rgba(47, 107, 255, 0) 70%); }
.fav-hero-main { position: relative; z-index: 1; flex: 1; min-width: 0; display: flex; flex-direction: column; }
.fav-hero-eyebrow { font-size: 9px; font-weight: 800; letter-spacing: 1.5px; line-height: 1.4; color: #2F6BFF; }
.fav-hero-title-row { display: flex; align-items: baseline; flex-wrap: wrap; gap: 2px 6px; margin-top: 5px; }
.fav-hero-num { font-size: 30px; font-weight: 900; line-height: 1.1; letter-spacing: -0.5px; color: #0F172A; font-variant-numeric: tabular-nums; }
.fav-hero-title { font-size: 15px; font-weight: 800; line-height: 1.4; letter-spacing: 0.2px; color: #1E2D48; }
.fav-hero-sub { display: block; margin-top: 6px; font-size: 11.5px; line-height: 1.6; color: #5B6B85; }
.fav-hero-badge {
  position: relative; z-index: 1; width: 64px; height: 64px; flex-shrink: 0; border-radius: 50%;
  background: rgba(255, 255, 255, 0.82); display: flex; align-items: center; justify-content: center;
  box-shadow: 0 10px 22px rgba(225, 29, 72, 0.12), inset 0 0 0 1px rgba(255, 255, 255, 0.9);
}
.fav-hero-heart { font-size: 28px; line-height: 1; color: #F05273; text-shadow: 0 4px 10px rgba(240, 82, 115, 0.3); margin-top: -2px; }
.fav-hero-spark { position: absolute; border-radius: 50%; }
.fav-hero-spark--a { width: 7px; height: 7px; top: 9px; right: 8px; background: #FFC94D; opacity: 0.9; }
.fav-hero-spark--b { width: 5px; height: 5px; bottom: 12px; left: 7px; background: #7DD8CC; }

/* ---------------- 筛选 tabs ---------------- */
.filter-row { display: flex; align-items: center; gap: 8px; margin-top: 14px; }
.filter-tab {
  display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 12px 0 13px; border-radius: 999px;
  background: #FFFFFF; border: 1px solid rgba(226, 232, 240, 0.9);
  box-shadow: 0 2px 8px rgba(37, 70, 140, 0.04);
  color: #5B6472; font-size: 12.5px; font-weight: 700; line-height: 1;
  transition: transform 0.18s ease, background 0.2s ease, color 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
  -webkit-tap-highlight-color: transparent;
}
.filter-tab.is-active { background: linear-gradient(135deg, #2F6BFF 0%, #4F8BFF 100%); color: #FFFFFF; border-color: transparent; box-shadow: 0 7px 15px rgba(47, 107, 255, 0.24); }
.filter-tab--pressed { transform: scale(0.95); opacity: 0.88; }
.filter-label { line-height: 1; }
.filter-count { min-width: 18px; height: 18px; padding: 0 5px; box-sizing: border-box; border-radius: 999px; background: #EEF2F8; color: #7C879C; font-size: 10px; font-weight: 800; line-height: 18px; text-align: center; font-variant-numeric: tabular-nums; }
.filter-tab.is-active .filter-count { background: rgba(255, 255, 255, 0.24); color: #FFFFFF; }

/* ---------------- 收藏列表 ---------------- */
.fav-list { display: flex; flex-direction: column; margin-top: 14px; }
.fav-item { margin-bottom: 14px; border-radius: 22px; animation: favCardIn 0.48s cubic-bezier(0.22, 0.8, 0.24, 1) both; }
.fav-item:last-child { margin-bottom: 0; }
@keyframes favCardIn {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}
.list-end { display: flex; align-items: center; justify-content: center; gap: 10px; margin-top: 18px; padding: 0 4px; }
.list-end-line { width: 24px; height: 1px; background: linear-gradient(90deg, rgba(196, 206, 222, 0), #C9D3E2); }
.list-end-line:last-child { transform: scaleX(-1); }
.list-end-text { font-size: 10.5px; line-height: 1.5; letter-spacing: 0.3px; color: #98A3B5; white-space: nowrap; }
.fav-tip { display: flex; align-items: center; justify-content: center; gap: 4px; margin-top: 10px; font-size: 10.5px; line-height: 1.5; color: #A3AEC0; }
.fav-tip-dot { font-size: 13px; line-height: 1; }

/* ---------------- 撤销提示条 ---------------- */
.undo-bar {
  position: fixed; left: 50%; bottom: calc(96px + env(safe-area-inset-bottom)); transform: translateX(-50%);
  z-index: 80; width: calc(100% - 40px); max-width: 420px; height: 48px; box-sizing: border-box;
  display: flex; align-items: center; gap: 8px; padding: 0 8px 0 11px; border-radius: 16px;
  background: #172033; color: #FFFFFF;
  box-shadow: 0 14px 32px rgba(15, 23, 42, 0.28);
  pointer-events: auto;
}
.undo-icon { width: 24px; height: 24px; flex-shrink: 0; border-radius: 50%; background: rgba(255, 255, 255, 0.12); display: flex; align-items: center; justify-content: center; }
.undo-icon text { color: #FF8FA8; font-size: 12px; line-height: 1; }
.undo-text { flex: 1; min-width: 0; font-size: 12px; font-weight: 600; line-height: 1.4; color: rgba(255, 255, 255, 0.92); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.undo-btn { flex-shrink: 0; height: 34px; padding: 0 14px; border-radius: 11px; background: rgba(255, 255, 255, 0.12); color: #8FB8FF; display: flex; align-items: center; justify-content: center; transition: transform 0.18s ease, opacity 0.18s ease; }
.undo-btn text { font-size: 12.5px; font-weight: 800; line-height: 1; letter-spacing: 0.3px; }

@media (max-width: 350px) {
  .fav-hero-num { font-size: 27px; }
  .fav-hero-title { font-size: 14px; }
  .fav-hero-badge { width: 56px; height: 56px; }
  .fav-hero-heart { font-size: 24px; }
  .filter-tab { padding: 0 10px 0 11px; font-size: 12px; }
}
</style>
