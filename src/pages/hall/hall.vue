<template>
  <view class="page hall-page">
    <!-- 顶部品牌与问候 -->
    <view class="hall-hero">
      <view class="hero-blob hero-blob--a"></view>
      <view class="hero-blob hero-blob--b"></view>
      <view class="hero-blob hero-blob--c"></view>

      <view class="brand-row">
        <view class="brand">
          <view class="brand-mark">
            <text class="brand-glyph">拾</text>
            <view class="brand-spark"></view>
          </view>
          <view class="brand-texts">
            <text class="brand-name">拾光校园</text>
            <text class="brand-en">SHIGUANG CAMPUS</text>
          </view>
        </view>

        <view v-if="user" class="user-entry" hover-class="tap-pressed" @click="goMy">
          <view class="user-entry-text">
            <text class="user-entry-name">{{ user.name }}</text>
            <text class="user-entry-role">{{ roleLabel }} · 我的</text>
          </view>
          <view class="user-avatar"><text class="user-avatar-text">{{ avatarText }}</text></view>
        </view>
        <view v-else class="login-entry" hover-class="tap-pressed" @click="goLogin">
          <text class="login-entry-text">登录</text>
          <view class="login-entry-arrow"></view>
        </view>
      </view>

      <view class="greet">
        <text class="greet-title">{{ greetTitle }}<text v-if="user" class="greet-emoji">{{ greetEmoji }}</text><text v-else class="greet-star">✦</text></text>
        <text class="greet-sub">{{ greetSub }}</text>
      </view>

      <!-- 搜索栏 -->
      <view class="search-box">
        <view class="search-icon"></view>
        <input
          v-model="keyword"
          class="search-input"
          type="text"
          confirm-type="search"
          placeholder="搜索活动、地点或主办方"
          placeholder-class="input-placeholder"
          @confirm="onSearchConfirm"
        />
        <view v-if="keyword" class="search-clear" hover-class="tap-pressed" @click="clearKeyword">
          <text class="search-clear-x">×</text>
        </view>
      </view>
    </view>

    <!-- 初始骨架屏 -->
    <view v-if="loading" class="hall-skeleton">
      <view class="sk-row">
        <view v-for="(w, i) in skeletonWidths" :key="i" class="sk sk-pill" :style="{ width: w + 'px' }"></view>
      </view>
      <view class="sk sk-banner"></view>
      <view class="sk-head">
        <view class="sk sk-title"></view>
        <view class="sk sk-count"></view>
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

    <!-- 加载出错 -->
    <view v-else-if="loadError" class="empty-card card fade-in">
      <EmptyState
        emoji="😵"
        title="活动加载遇到点问题"
        description="可能是本地数据读取失败，请刷新重试；若仍无法恢复，可重新进入大厅。"
        action-text="重新加载"
        @action="retryLoad"
      />
    </view>

    <template v-else>
      <!-- 分类 tabs -->
      <scroll-view class="cat-scroll" scroll-x :show-scrollbar="false">
        <view class="cat-track">
          <view
            v-for="c in categories"
            :key="c"
            class="cat-tab"
            :class="{ 'is-active': activeCategory === c }"
            hover-class="cat-tab--pressed"
            @click="selectCategory(c)"
          >
            <text class="cat-tab-emoji">{{ categoryEmoji(c) }}</text>
            <text class="cat-tab-label">{{ c }}</text>
            <text class="cat-tab-count">{{ categoryCount(c) }}</text>
          </view>
        </view>
      </scroll-view>

      <!-- 精选轮播（由已发布活动实时衍生） -->
      <view v-if="banners.length" class="featured fade-in">
        <swiper
          class="featured-swiper"
          circular
          :autoplay="banners.length > 1"
          :interval="4800"
          :duration="420"
          :indicator-dots="banners.length > 1"
          indicator-color="rgba(255,255,255,0.42)"
          indicator-active-color="#ffffff"
        >
          <swiper-item v-for="(b, idx) in banners" :key="b.id" class="featured-slide">
            <view class="banner" :style="{ background: b.cover.gradient }" hover-class="banner--pressed" @click="openDetail(b.id)">
              <view class="cover-pattern" :class="'pattern-' + b.cover.pattern"></view>
              <view class="banner-orb banner-orb--a"></view>
              <view class="banner-orb banner-orb--b"></view>

              <view class="banner-top">
                <view class="banner-kicker">
                  <view class="banner-kicker-dot"></view>
                  <text class="banner-kicker-text">{{ b.cover.kicker }}</text>
                </view>
                <text class="banner-index">{{ padIndex(idx + 1) }}/{{ padIndex(banners.length) }}</text>
              </view>

              <text class="banner-title">{{ b.title }}</text>

              <view class="banner-emoji-wrap"><text class="banner-emoji">{{ b.cover.emoji }}</text></view>

              <view class="banner-foot">
                <text class="banner-meta">{{ bannerMeta(b) }}</text>
                <view class="banner-cta">
                  <text>查看详情</text>
                  <view class="banner-cta-arrow"></view>
                </view>
              </view>
            </view>
          </swiper-item>
        </swiper>
      </view>

      <!-- 列表标题与结果计数 -->
      <view class="list-head">
        <view class="list-head-main">
          <view class="list-head-bar"></view>
          <view class="list-head-texts">
            <view class="list-head-title-row">
              <text class="list-head-title">发现活动</text>
              <view class="list-count">
                <text class="list-count-num">{{ filtered.length }}</text>
                <text class="list-count-unit">个活动</text>
              </view>
            </view>
            <text class="list-head-sub">{{ listHint }}</text>
          </view>
        </view>
        <view class="refresh-btn" :class="{ 'is-spinning': refreshing }" hover-class="tap-pressed" @click="manualRefresh">
          <text class="refresh-glyph">↻</text>
        </view>
      </view>

      <!-- 空状态 -->
      <view v-if="publishedList.length === 0" class="empty-card card fade-in">
        <EmptyState
          emoji="🗓️"
          title="暂时还没有活动"
          description="新的校园活动正在筹备中，稍后再来看看吧。"
          action-text="刷新看看"
          @action="manualRefresh"
        />
      </view>
      <view v-else-if="filtered.length === 0" class="empty-card card fade-in">
        <EmptyState
          emoji="🔍"
          title="没有找到相关活动"
          :description="emptyDesc"
          action-text="重置筛选"
          @action="resetFilters"
        />
      </view>

      <!-- 活动列表 -->
      <view v-else class="act-list">
        <view
          v-for="(a, idx) in visibleList"
          :key="refreshTick + '-' + a.id"
          class="act-item"
          :style="{ animationDelay: Math.min(idx, 5) * 0.045 + 's' }"
        >
          <ActivityCard
            :activity="a"
            :favorite="store.isFavorite(a.id)"
            :show-favorite="isStudent"
            @open="onCardOpen"
            @favorite="onCardFavorite"
          />
          <!-- 游客 / 非学生：用自绘入口接管收藏点击，引导登录 -->
          <view v-if="!isStudent" class="fav-cover" hover-class="fav-cover--pressed" @click.stop="onLockedFavorite">
            <text class="fav-cover-heart">♡</text>
          </view>
        </view>
      </view>

      <!-- 加载更多 / 到底提示 -->
      <view v-if="publishedList.length > 0 && filtered.length > 0" class="list-foot">
        <view v-if="hasMore" class="load-more" :class="{ 'is-loading': loadingMore }" hover-class="tap-pressed" @click="loadMore">
          <view v-if="loadingMore" class="load-spinner"></view>
          <text class="load-more-text">{{ loadingMore ? '正在加载更多…' : '加载更多活动' }}</text>
          <text v-if="!loadingMore" class="load-more-count">{{ visibleList.length }} / {{ filtered.length }}</text>
        </view>
        <view v-else class="list-end">
          <view class="list-end-line"></view>
          <text class="list-end-text">已展示全部 {{ filtered.length }} 个活动</text>
          <view class="list-end-line"></view>
        </view>
      </view>
    </template>

    <BottomNav active="hall" />
  </view>
</template>

<script setup>
import { ref, computed, watch, onUnmounted } from 'vue';
import { onLoad, onShow, onUnload, onReachBottom, onPullDownRefresh } from '@dcloudio/uni-app';
import { useAppStore, ROLE_META } from '@/store/app.js';
import { getDayGreeting, formatShortDate } from '@/utils/format.js';
import { ACTIVITY_CATEGORIES, CATEGORY_META } from '@/utils/status.js';
import ActivityCard from '@/components/ActivityCard.vue';
import EmptyState from '@/components/EmptyState.vue';
import BottomNav from '@/components/BottomNav.vue';

const PAGE_SIZE = 6;
const FEATURED_IDS = ['act_singer_final', 'act_open_hackathon', 'act_ai_lecture'];
const FALLBACK_GRADIENT = 'linear-gradient(135deg, #1E3A8A 0%, #2F6BFF 55%, #5EA8FF 100%)';
const skeletonWidths = [76, 68, 72, 66, 70];

const store = useAppStore();
store.init();

const loading = ref(true);
const loadError = ref(false);
const refreshing = ref(false);
const loadingMore = ref(false);
const keyword = ref('');
const activeCategory = ref('全部');
const visibleCount = ref(PAGE_SIZE);
const nowTick = ref(Date.now());
const refreshTick = ref(0);

let skeletonTimer = null;
let loadMoreTimer = null;
let refreshTimer = null;
let alive = true;

// ------------------------------------------------------------------ 用户与问候
const user = computed(() => store.currentUser);
const role = computed(() => (user.value ? user.value.role : 'guest'));
const isStudent = computed(() => role.value === 'student');
const roleLabel = computed(() => {
  const meta = ROLE_META[role.value];
  return meta ? meta.label : '游客';
});
const avatarText = computed(() => {
  if (!user.value) return '拾';
  return user.value.avatarText || String(user.value.name || '拾').slice(0, 1);
});

// ------------------------------------------------------------------ 活动数据
const publishedList = computed(() => (store.activities || []).filter((a) => a && a.status === 'published'));

const categories = computed(() => {
  const found = {};
  publishedList.value.forEach((a) => {
    if (a.category) found[a.category] = true;
  });
  const ordered = ACTIVITY_CATEGORIES.filter((c) => found[c]);
  Object.keys(found).forEach((c) => {
    if (ordered.indexOf(c) === -1) ordered.push(c);
  });
  return ['全部'].concat(ordered);
});

const categoryCounts = computed(() => {
  const map = { 全部: publishedList.value.length };
  publishedList.value.forEach((a) => {
    const key = a.category || '其他';
    map[key] = (map[key] || 0) + 1;
  });
  return map;
});

function categoryEmoji(c) {
  const meta = CATEGORY_META[c];
  return meta ? meta.emoji : '✨';
}
function categoryCount(c) {
  return categoryCounts.value[c] || 0;
}

const openCount = computed(() => {
  nowTick.value;
  return publishedList.value.filter((a) => store.getRemaining(a).canSignup).length;
});

const greetTitle = computed(() => {
  if (!user.value) return '发现校园里的好活动';
  return getDayGreeting(nowTick.value) + '，' + user.value.name;
});
const greetEmoji = computed(() => {
  const h = new Date(nowTick.value).getHours();
  if (h >= 5 && h < 9) return '🌅';
  if (h >= 9 && h < 12) return '☀️';
  if (h >= 12 && h < 14) return '🌤️';
  if (h >= 14 && h < 18) return '☕';
  return '🌙';
});
const greetSub = computed(() => {
  const n = openCount.value;
  if (role.value === 'student') {
    return n > 0 ? '今天有 ' + n + ' 场活动可报名，去遇见新的心动吧' : '活动正在筹备中，先去收藏喜欢的活动吧';
  }
  if (role.value === 'guest') {
    return n > 0 ? '今日 ' + n + ' 场活动可报名 · 登录后收藏与报名' : '活动正在筹备中 · 登录后不错过每一场精彩';
  }
  return n > 0 ? '校园里正在报名 ' + n + ' 场活动，看看同学们的手气' : '校园里暂时没有开放报名的活动';
});

// ------------------------------------------------------------------ 精选轮播
const banners = computed(() => {
  const list = publishedList.value;
  const picked = [];
  FEATURED_IDS.forEach((fid) => {
    const found = list.find((a) => a.id === fid);
    if (found && picked.indexOf(found) === -1) picked.push(found);
  });
  list.forEach((a) => {
    if (picked.length < 3 && picked.indexOf(a) === -1) picked.push(a);
  });
  return picked.slice(0, 3).map((a) => {
    const c = a.cover || {};
    return {
      id: a.id,
      title: a.title || '校园活动',
      startTime: a.startTime,
      location: a.location,
      category: a.category,
      cover: {
        gradient: c.gradient || FALLBACK_GRADIENT,
        emoji: c.emoji || '✨',
        kicker: c.kicker || 'SHIGUANG CAMPUS · 校园活动',
        pattern: c.pattern || 'glow',
      },
    };
  });
});

function shortPlace(loc) {
  const text = String(loc || '').trim();
  if (!text) return '';
  const parts = text.split('·');
  return String(parts[parts.length - 1] || text).trim();
}
function bannerMeta(b) {
  const date = formatShortDate(b.startTime, true);
  const place = shortPlace(b.location);
  return [date, place].filter(Boolean).join(' · ') || (b.category || '校园活动');
}
function padIndex(n) {
  return n < 10 ? '0' + n : String(n);
}

// ------------------------------------------------------------------ 筛选与分页
const keywordClean = computed(() => keyword.value.trim());

const filtered = computed(() => {
  const kw = keywordClean.value.toLowerCase();
  const cat = activeCategory.value;
  return publishedList.value.filter((a) => {
    if (cat && cat !== '全部' && a.category !== cat) return false;
    if (!kw) return true;
    const haystack = [a.title, a.subtitle, a.location, a.organizer, a.tag, a.category, a.description, a.highlights, a.targetAudience]
      .map((v) => (Array.isArray(v) ? v.join(' ') : String(v || '')))
      .join(' ')
      .toLowerCase();
    return haystack.indexOf(kw) !== -1;
  });
});

const visibleList = computed(() => filtered.value.slice(0, visibleCount.value));
const hasMore = computed(() => visibleCount.value < filtered.value.length);

const listHint = computed(() => {
  const kw = keywordClean.value;
  if (kw && activeCategory.value !== '全部') return '在「' + activeCategory.value + '」中搜索“' + kw + '”';
  if (kw) return '搜索“' + kw + '”的结果';
  if (activeCategory.value !== '全部') return '「' + activeCategory.value + '」分类下的已发布活动';
  return '每一场校园精彩，都在这里等你发现';
});

const emptyDesc = computed(() => {
  const kw = keywordClean.value;
  if (kw) return '没有找到与“' + kw + '”相关的活动，换个关键词或分类试试吧。';
  return '这个分类下暂时还没有发布的活动，去看看其他分类吧。';
});

watch([keyword, activeCategory], () => {
  visibleCount.value = PAGE_SIZE;
  if (loadMoreTimer) {
    clearTimeout(loadMoreTimer);
    loadMoreTimer = null;
  }
  loadingMore.value = false;
});

watch(publishedList, (list) => {
  if (activeCategory.value !== '全部' && !list.some((a) => a.category === activeCategory.value)) {
    activeCategory.value = '全部';
  }
});

function selectCategory(c) {
  if (activeCategory.value === c) return;
  activeCategory.value = c;
}
function clearKeyword() {
  keyword.value = '';
}
function resetFilters() {
  keyword.value = '';
  activeCategory.value = '全部';
  visibleCount.value = PAGE_SIZE;
}
function onSearchConfirm() {
  visibleCount.value = PAGE_SIZE;
  const kw = keywordClean.value;
  if (!kw) return;
  const n = filtered.value.length;
  uni.showToast({ title: n > 0 ? '找到 ' + n + ' 个相关活动' : '没有找到相关活动，换个关键词试试', icon: 'none' });
}

function loadMore() {
  if (loading.value || loadError.value || loadingMore.value || !hasMore.value) return;
  loadingMore.value = true;
  if (loadMoreTimer) clearTimeout(loadMoreTimer);
  loadMoreTimer = setTimeout(() => {
    loadMoreTimer = null;
    if (!alive) return;
    visibleCount.value += PAGE_SIZE;
    loadingMore.value = false;
  }, 320);
}

// ------------------------------------------------------------------ 刷新
function doRefresh(word) {
  if (refreshTimer) clearTimeout(refreshTimer);
  refreshing.value = true;
  refreshTick.value += 1;
  nowTick.value = Date.now();
  visibleCount.value = PAGE_SIZE;
  if (loadMoreTimer) {
    clearTimeout(loadMoreTimer);
    loadMoreTimer = null;
    loadingMore.value = false;
  }
  refreshTimer = setTimeout(() => {
    refreshTimer = null;
    refreshing.value = false;
    const n = filtered.value.length;
    const message = n > 0 ? word + '，共 ' + n + ' 个活动' : word + '，暂无匹配活动';
    try {
      uni.stopPullDownRefresh();
    } catch (err) {
      // 忽略：非下拉触发时部分端无下拉实例
    }
    uni.showToast({ title: message, icon: 'none' });
  }, 520);
}
function manualRefresh() {
  if (refreshing.value || loading.value) return;
  doRefresh('刷新成功');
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
    loading.value = false;
    return;
  }
  if (skeletonTimer) clearTimeout(skeletonTimer);
  skeletonTimer = setTimeout(() => {
    skeletonTimer = null;
    loading.value = false;
  }, 440);
}

// ------------------------------------------------------------------ 交互跳转
function goLogin() {
  uni.navigateTo({
    url: '/pages/login/login',
    fail: () => {
      uni.reLaunch({ url: '/pages/login/login' });
    },
  });
}
function goMy() {
  uni.reLaunch({ url: '/pages/my/my' });
}
function openDetail(id) {
  if (!id) return;
  uni.navigateTo({ url: '/pages/activity/detail?id=' + encodeURIComponent(id) });
}
function promptLogin() {
  uni.showModal({
    title: '登录后收藏心仪活动',
    content: '登录学生账号，把心动的校园活动收进「我的收藏」，随时都能找到它。',
    confirmText: '去登录',
    cancelText: '再看看',
    confirmColor: '#2F6BFF',
    success: (res) => {
      if (res && res.confirm) goLogin();
    },
  });
}
function onLockedFavorite() {
  if (!user.value) {
    promptLogin();
    return;
  }
  uni.showToast({ title: '仅学生账号可以收藏活动', icon: 'none' });
}
function onCardOpen() {
  // ActivityCard 内部已完成详情跳转，这里无需重复 navigateTo
}
function onCardFavorite(id, favorited) {
  // 学生点击由 ActivityCard 完成 toggleFavorite 并 Toast；心形由 store 响应式驱动
  if (!id) return;
  nowTick.value = Date.now();
}

// ------------------------------------------------------------------ 生命周期
function clearTimers() {
  if (skeletonTimer) { clearTimeout(skeletonTimer); skeletonTimer = null; }
  if (loadMoreTimer) { clearTimeout(loadMoreTimer); loadMoreTimer = null; }
  if (refreshTimer) { clearTimeout(refreshTimer); refreshTimer = null; }
}

onLoad(() => {
  alive = true;
  try {
    store.init();
  } catch (err) {
    loadError.value = true;
  }
  nowTick.value = Date.now();
  clearTimers();
  skeletonTimer = setTimeout(() => {
    skeletonTimer = null;
    if (alive) loading.value = false;
  }, 460);
});

onShow(() => {
  nowTick.value = Date.now();
});

onReachBottom(() => {
  loadMore();
});

onPullDownRefresh(() => {
  if (loading.value) {
    // 首屏骨架期间直接结束下拉，避免重复叠加状态
    try { uni.stopPullDownRefresh(); } catch (err) {}
    return;
  }
  doRefresh('刷新完成');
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
.hall-page {
  background: linear-gradient(180deg, #E9F1FF 0px, #F1F5FD 232px, #F5F7FB 400px);
  padding-bottom: calc(var(--nav-space) + 6px);
}

/* ---------------- 顶部问候区 ---------------- */
.hall-hero {
  position: relative;
  overflow: hidden;
  margin: 0 calc(-1 * var(--page-pad));
  padding: calc(env(safe-area-inset-top) + 16px) var(--page-pad) 4px;
}
.hero-blob { position: absolute; border-radius: 50%; pointer-events: none; }
.hero-blob--a {
  width: 220px; height: 220px; top: -86px; right: -78px;
  background: radial-gradient(circle, rgba(64, 128, 255, 0.24) 0%, rgba(64, 128, 255, 0) 70%);
}
.hero-blob--b {
  width: 170px; height: 170px; top: 56px; left: -86px;
  background: radial-gradient(circle, rgba(24, 190, 172, 0.18) 0%, rgba(24, 190, 172, 0) 70%);
}
.hero-blob--c {
  width: 128px; height: 128px; top: 88px; right: 34px;
  background: radial-gradient(circle, rgba(255, 186, 104, 0.24) 0%, rgba(255, 186, 104, 0) 70%);
}
.brand-row { position: relative; z-index: 1; display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.brand { display: flex; align-items: center; gap: 10px; min-width: 0; }
.brand-mark {
  position: relative; width: 38px; height: 38px; flex-shrink: 0; border-radius: 12px;
  background: linear-gradient(140deg, #2F6BFF 0%, #4F8BFF 48%, #18B7A6 100%);
  box-shadow: 0 8px 18px rgba(47, 107, 255, 0.28);
  display: flex; align-items: center; justify-content: center;
}
.brand-glyph { color: #FFFFFF; font-size: 20px; font-weight: 900; line-height: 1; transform: translateY(-1px); }
.brand-spark { position: absolute; top: 6px; right: 6px; width: 5px; height: 5px; border-radius: 50%; background: #FFE38A; box-shadow: 0 0 8px rgba(255, 227, 138, 0.9); }
.brand-texts { display: flex; flex-direction: column; min-width: 0; }
.brand-name { display: block; font-size: 19px; font-weight: 900; color: #0F172A; line-height: 1.25; letter-spacing: 0.3px; }
.brand-en { display: block; font-size: 8.5px; font-weight: 800; color: #6E7DA0; letter-spacing: 1.65px; line-height: 1.4; margin-top: 1px; }

.user-entry {
  display: flex; align-items: center; gap: 8px; flex-shrink: 0;
  padding: 4px 5px 4px 11px; border-radius: 999px;
  background: rgba(255, 255, 255, 0.8); border: 1px solid rgba(255, 255, 255, 0.95);
  box-shadow: 0 6px 16px rgba(37, 70, 140, 0.08);
  transition: transform 0.18s ease, opacity 0.18s ease;
}
.user-entry-text { display: flex; flex-direction: column; align-items: flex-end; min-width: 0; }
.user-entry-name { font-size: 12.5px; font-weight: 800; color: #24324A; line-height: 1.3; max-width: 96px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.user-entry-role { font-size: 9.5px; font-weight: 600; color: #7C8AA3; line-height: 1.4; margin-top: 1px; white-space: nowrap; }
.user-avatar {
  width: 32px; height: 32px; flex-shrink: 0; border-radius: 50%;
  background: linear-gradient(140deg, #2F6BFF 0%, #4F8BFF 52%, #18B7A6 100%);
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 4px 10px rgba(47, 107, 255, 0.24);
}
.user-avatar-text { color: #FFFFFF; font-size: 13px; font-weight: 800; line-height: 1; }

.login-entry {
  display: flex; align-items: center; gap: 5px; flex-shrink: 0; height: 38px; padding: 0 13px 0 15px;
  border-radius: 999px; background: #FFFFFF; border: 1px solid rgba(47, 107, 255, 0.12);
  box-shadow: 0 6px 16px rgba(47, 107, 255, 0.16);
  transition: transform 0.18s ease, opacity 0.18s ease;
}
.login-entry-text { font-size: 13px; font-weight: 800; color: #1F4FD8; line-height: 1; letter-spacing: 0.3px; }
.login-entry-arrow { width: 6px; height: 6px; border-top: 1.7px solid #1F4FD8; border-right: 1.7px solid #1F4FD8; transform: rotate(45deg); margin-left: 1px; }

.greet { position: relative; z-index: 1; margin-top: 22px; display: flex; flex-direction: column; }
.greet-title { font-size: 26px; font-weight: 900; color: #0F172A; line-height: 1.3; letter-spacing: 0.2px; }
.greet-emoji { font-size: 20px; margin-left: 3px; font-weight: 400; }
.greet-star { font-size: 20px; color: #F59E0B; margin-left: 5px; font-weight: 400; }
.greet-sub { display: block; margin-top: 6px; font-size: 12.5px; line-height: 1.6; color: #5B6B85; max-width: 320px; }

.search-box {
  position: relative; z-index: 1; margin-top: 16px;
  display: flex; align-items: center; gap: 9px; height: 50px; padding: 0 8px 0 15px;
  background: #FFFFFF; border-radius: 16px; border: 1px solid rgba(255, 255, 255, 0.96);
  box-shadow: 0 10px 26px rgba(37, 70, 140, 0.09), 0 1px 2px rgba(37, 70, 140, 0.04);
}
.search-icon { position: relative; width: 15px; height: 15px; flex-shrink: 0; border: 2px solid #7A8AA5; border-radius: 50%; box-sizing: border-box; }
.search-icon::after { content: ''; position: absolute; right: -7px; bottom: -3px; width: 8px; height: 2px; background: #7A8AA5; border-radius: 2px; transform: rotate(45deg); }
.search-input { flex: 1; min-width: 0; height: 48px; padding: 0 2px; font-size: 14px; color: #0F172A; background: transparent; }
.search-clear { width: 28px; height: 28px; flex-shrink: 0; border-radius: 50%; background: #EEF2F8; display: flex; align-items: center; justify-content: center; transition: transform 0.18s ease, opacity 0.18s ease; }
.search-clear-x { font-size: 18px; line-height: 1; color: #6B778C; margin-top: -1px; }

/* ---------------- 骨架屏 ---------------- */
.hall-skeleton { padding-top: 16px; }
.sk { background: #E3EAF5; border-radius: 10px; animation: skPulse 1.25s ease-in-out infinite; }
.sk-row { display: flex; align-items: center; gap: 8px; overflow: hidden; margin-bottom: 16px; padding: 4px 0 7px; }
.sk-pill { height: 36px; border-radius: 999px; flex-shrink: 0; }
.sk-banner { height: 178px; border-radius: 24px; background: linear-gradient(125deg, #DCE6F5 0%, #EAF0F9 50%, #D9E9F2 100%); margin-bottom: 20px; }
.sk-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.sk-title { width: 108px; height: 22px; border-radius: 8px; }
.sk-count { width: 34px; height: 34px; border-radius: 12px; }
.sk-card { background: #FFFFFF; border-radius: 22px; overflow: hidden; box-shadow: 0 10px 30px rgba(37, 70, 140, 0.06); margin-bottom: 14px; }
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

/* ---------------- 分类 tabs ---------------- */
.cat-scroll { width: auto; margin: 12px calc(-1 * var(--page-pad)) 0; white-space: nowrap; }
.cat-track { display: inline-block; padding: 4px var(--page-pad) 8px; white-space: nowrap; }
.cat-tab {
  display: inline-flex; align-items: center; vertical-align: middle; gap: 5px;
  height: 38px; padding: 0 12px 0 13px; margin-right: 8px; border-radius: 999px;
  background: #FFFFFF; border: 1px solid rgba(226, 232, 240, 0.86);
  box-shadow: 0 2px 8px rgba(37, 70, 140, 0.04);
  color: #5B6472; font-size: 13px; font-weight: 700; line-height: 1;
  transition: transform 0.18s ease, background 0.2s ease, color 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
  -webkit-tap-highlight-color: transparent;
}
.cat-tab.is-active {
  background: linear-gradient(135deg, #2F6BFF 0%, #4F8BFF 100%);
  color: #FFFFFF; border-color: transparent;
  box-shadow: 0 8px 16px rgba(47, 107, 255, 0.26);
}
.cat-tab--pressed { transform: scale(0.95); opacity: 0.88; }
.cat-tab-emoji { font-size: 12px; line-height: 1; }
.cat-tab-label { line-height: 1; }
.cat-tab-count {
  min-width: 17px; height: 17px; padding: 0 4px; margin-left: 1px; border-radius: 999px;
  background: #F0F3F9; color: #7C879C;
  font-size: 10px; font-weight: 800; line-height: 17px; text-align: center;
  font-variant-numeric: tabular-nums;
}
.cat-tab.is-active .cat-tab-count { background: rgba(255, 255, 255, 0.24); color: #FFFFFF; }

/* ---------------- 精选轮播 ---------------- */
.featured { margin-top: 4px; }
.featured-swiper { width: 100%; height: 178px; }
.featured-slide { height: 178px; }
.banner {
  position: relative; width: 100%; height: 178px; overflow: hidden;
  padding: 15px 16px 22px; border-radius: 24px;
  display: flex; flex-direction: column;
  box-shadow: 0 12px 26px rgba(31, 54, 110, 0.2);
  transition: transform 0.2s ease, opacity 0.2s ease;
  box-sizing: border-box;
}
.banner--pressed { transform: scale(0.985); opacity: 0.96; }
.banner-orb { position: absolute; border-radius: 50%; pointer-events: none; }
.banner-orb--a { width: 190px; height: 190px; right: -54px; bottom: -86px; background: radial-gradient(circle, rgba(255, 255, 255, 0.22) 0%, rgba(255, 255, 255, 0) 70%); }
.banner-orb--b { width: 96px; height: 96px; left: -34px; top: 36px; border: 1px solid rgba(255, 255, 255, 0.12); }
.banner-top { position: relative; z-index: 2; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.banner-kicker {
  display: flex; align-items: center; gap: 6px; min-width: 0; max-width: 72%;
  height: 24px; padding: 0 10px; border-radius: 999px;
  background: rgba(10, 18, 40, 0.22); border: 1px solid rgba(255, 255, 255, 0.2);
  box-sizing: border-box;
}
.banner-kicker-dot { width: 5px; height: 5px; flex-shrink: 0; border-radius: 50%; background: #FFE38A; box-shadow: 0 0 6px rgba(255, 227, 138, 0.8); }
.banner-kicker-text { font-size: 9.5px; font-weight: 800; letter-spacing: 0.9px; line-height: 1; color: rgba(255, 255, 255, 0.94); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.banner-index { flex-shrink: 0; font-size: 10px; font-weight: 800; letter-spacing: 1px; line-height: 1; color: rgba(255, 255, 255, 0.82); font-variant-numeric: tabular-nums; }
.banner-title {
  position: relative; z-index: 2; margin-top: 9px;
  max-width: calc(100% - 92px);
  font-size: 19px; font-weight: 800; line-height: 1.32; letter-spacing: 0.2px; color: #FFFFFF;
  display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden;
  text-shadow: 0 2px 10px rgba(10, 18, 40, 0.16);
}
.banner-foot { position: relative; z-index: 2; margin-top: auto; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.banner-meta { flex: 1; min-width: 0; font-size: 11px; font-weight: 600; line-height: 1.4; color: rgba(255, 255, 255, 0.86); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.banner-cta {
  flex-shrink: 0; display: flex; align-items: center; gap: 4px;
  height: 26px; padding: 0 10px; border-radius: 999px;
  background: rgba(255, 255, 255, 0.2); border: 1px solid rgba(255, 255, 255, 0.28);
  color: #FFFFFF; font-size: 11px; font-weight: 700; line-height: 1;
}
.banner-cta-arrow { width: 5px; height: 5px; border-top: 1.6px solid #FFFFFF; border-right: 1.6px solid #FFFFFF; transform: rotate(45deg); margin-top: -1px; }
.banner-emoji-wrap {
  position: absolute; right: 13px; top: 44px; z-index: 1;
  width: 82px; height: 82px; border-radius: 50%;
  background: radial-gradient(circle at 32% 28%, rgba(255, 255, 255, 0.32), rgba(255, 255, 255, 0.08) 70%);
  border: 1px solid rgba(255, 255, 255, 0.24);
  box-shadow: 0 10px 24px rgba(10, 18, 40, 0.16);
  display: flex; align-items: center; justify-content: center;
  transform: rotate(5deg);
}
.banner-emoji { font-size: 46px; line-height: 1; transform: rotate(-5deg); filter: drop-shadow(0 6px 10px rgba(10, 18, 40, 0.2)); }

/* ---------------- 列表标题 ---------------- */
.list-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 18px 0 13px; }
.list-head-main { display: flex; align-items: flex-start; gap: 9px; flex: 1; min-width: 0; }
.list-head-bar { width: 4px; height: 19px; margin-top: 4px; flex-shrink: 0; border-radius: 4px; background: linear-gradient(180deg, #2F6BFF 0%, #0FA99A 100%); }
.list-head-texts { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.list-head-title-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.list-head-title { font-size: 20px; font-weight: 800; color: #0F172A; line-height: 1.3; letter-spacing: 0.1px; }
.list-count { display: inline-flex; align-items: center; gap: 3px; height: 22px; padding: 0 8px; border-radius: 999px; background: #EAF1FF; color: #1F4FD8; }
.list-count-num { font-size: 12px; font-weight: 800; line-height: 1; font-variant-numeric: tabular-nums; }
.list-count-unit { font-size: 10px; font-weight: 700; line-height: 1; }
.list-head-sub { display: block; margin-top: 3px; font-size: 11.5px; line-height: 1.5; color: #8A94A6; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.refresh-btn {
  flex-shrink: 0; width: 34px; height: 34px; margin-top: 1px; border-radius: 12px;
  background: #FFFFFF; border: 1px solid rgba(226, 232, 240, 0.9);
  box-shadow: 0 4px 12px rgba(37, 70, 140, 0.06);
  display: flex; align-items: center; justify-content: center;
  transition: transform 0.18s ease, opacity 0.18s ease;
}
.refresh-glyph { display: inline-block; font-size: 18px; font-weight: 700; line-height: 1; color: #2F6BFF; }
.refresh-btn.is-spinning .refresh-glyph { animation: hallSpin 0.7s linear infinite; }
@keyframes hallSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

/* ---------------- 空状态 ---------------- */
.empty-card { padding: 6px 4px; border-radius: 24px; background: #FFFFFF; border: 1px solid rgba(226, 232, 240, 0.6); box-shadow: 0 10px 30px rgba(37, 70, 140, 0.07); }

/* ---------------- 活动卡片列表 ---------------- */
.act-list { display: flex; flex-direction: column; }
.act-item { position: relative; margin-bottom: 14px; border-radius: 22px; animation: hallCardIn 0.5s cubic-bezier(0.22, 0.8, 0.24, 1) both; }
.act-item:last-child { margin-bottom: 0; }
@keyframes hallCardIn {
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: translateY(0); }
}
.fav-cover {
  position: absolute; top: 12px; right: 12px; z-index: 5;
  width: 34px; height: 34px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 4px 12px rgba(10, 18, 40, 0.16);
  transition: transform 0.18s ease, opacity 0.18s ease;
}
.fav-cover--pressed { transform: scale(0.88); opacity: 0.9; }
.fav-cover-heart { font-size: 18px; line-height: 1; color: #7C8799; margin-top: -1px; }

/* ---------------- 加载更多 ---------------- */
.list-foot { padding: 20px 0 8px; display: flex; justify-content: center; }
.load-more {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  min-height: 44px; padding: 0 20px; border-radius: 999px;
  background: #FFFFFF; border: 1px solid rgba(226, 232, 240, 0.9);
  box-shadow: 0 6px 16px rgba(37, 70, 140, 0.06);
  color: #5B6472; font-size: 13px; font-weight: 700;
  transition: transform 0.18s ease, opacity 0.18s ease;
}
.load-more.is-loading { opacity: 0.8; }
.load-more-text { line-height: 1; }
.load-more-count { font-size: 11px; font-weight: 600; line-height: 1; color: #8A94A6; font-variant-numeric: tabular-nums; }
.load-spinner { width: 14px; height: 14px; border-radius: 50%; border: 2px solid rgba(47, 107, 255, 0.2); border-top-color: #2F6BFF; box-sizing: border-box; animation: hallSpin 0.8s linear infinite; }
.list-end { display: flex; align-items: center; justify-content: center; gap: 10px; width: 100%; padding: 4px 0; }
.list-end-line { width: 26px; height: 1px; background: linear-gradient(90deg, rgba(196, 206, 222, 0), #C9D3E2); }
.list-end-line:last-child { transform: scaleX(-1); }
.list-end-text { font-size: 11px; line-height: 1.5; color: #98A3B5; letter-spacing: 0.3px; white-space: nowrap; }

@media (max-width: 350px) {
  .greet-title { font-size: 24px; }
  .banner-title { font-size: 17px; }
  .banner-emoji-wrap { width: 74px; height: 74px; right: 12px; top: 48px; }
  .banner-emoji { font-size: 40px; }
}
</style>
