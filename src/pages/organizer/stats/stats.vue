<template>
  <view class="page stats-page">
    <!-- 身份校验中 / 未授权时的过渡态 -->
    <view v-if="!ready" class="guard-screen">
      <view class="guard-spinner"></view>
      <text class="guard-title">正在加载数据看板</text>
      <text class="guard-desc">正在核验组织者身份，请稍候…</text>
    </view>

    <template v-else>
      <AppHeader eyebrow="SHIGUANG · DATA INSIGHT" title="数据看板" :subtitle="headerSubtitle">
        <template #right>
          <view class="header-avatar">
            <text class="header-avatar-text">{{ avatarText }}</text>
          </view>
        </template>
      </AppHeader>

      <!-- 顶部汇总 Hero -->
      <view class="hero fade-up">
        <view class="hero-grid"></view>
        <view class="hero-orb hero-orb--a"></view>
        <view class="hero-orb hero-orb--b"></view>
        <view class="hero-top">
          <view class="hero-badge">
            <view class="hero-badge-dot"></view>
            <text class="hero-badge-text">ORGANIZER INSIGHT</text>
          </view>
          <text class="hero-date">{{ todayText }}</text>
        </view>
        <view class="hero-main">
          <view class="hero-main-left">
            <text class="hero-label">平均签到率</text>
            <view class="hero-rate-row">
              <text class="hero-rate num">{{ avgPct }}</text>
              <text class="hero-rate-unit">%</text>
            </view>
            <text class="hero-rate-hint">{{ rateHint }}</text>
          </view>
          <view class="hero-emblem">
            <view class="emblem-ring"></view>
            <text class="emblem-emoji">📈</text>
          </view>
        </view>
        <text class="hero-identity">{{ identityText }}</text>
        <view class="hero-foot">
          <view class="hero-foot-item">
            <text class="hero-foot-num num">{{ formatNumber(overview.totalValid) }}</text>
            <text class="hero-foot-label">累计有效报名</text>
          </view>
          <view class="hero-foot-sep"></view>
          <view class="hero-foot-item">
            <text class="hero-foot-num num">{{ overview.activityCount }}</text>
            <text class="hero-foot-label">活动总数</text>
          </view>
          <view class="hero-foot-sep"></view>
          <view class="hero-foot-item">
            <text class="hero-foot-num num">{{ overview.totalCheckedIn }}</text>
            <text class="hero-foot-label">累计签到</text>
          </view>
        </view>
      </view>

      <!-- KPI 小卡 -->
      <view class="kpi-grid">
        <view
          v-for="(k, idx) in kpis"
          :key="k.key"
          class="kpi-card card fade-up"
          :style="{ animationDelay: 0.06 + idx * 0.05 + 's' }"
        >
          <view class="kpi-top">
            <view class="kpi-icon" :class="'kpi-icon--' + k.tone">
              <text>{{ k.emoji }}</text>
            </view>
            <view class="kpi-trend"><text>{{ k.tag }}</text></view>
          </view>
          <text class="kpi-value num">{{ k.value }}</text>
          <text class="kpi-label">{{ k.label }}</text>
          <text class="kpi-hint">{{ k.hint }}</text>
        </view>
      </view>

      <!-- 单场活动分析 -->
      <SectionTitle title="单场活动分析" subtitle="切换活动，查看名额、审核与到场表现" />

      <view v-if="activityStats.length === 0" class="card empty-card fade-up">
        <EmptyState
          emoji="📊"
          title="还没有可分析的活动"
          description="发布第一场活动并开始收集报名后，这里会自动生成数据看板。"
          action-text="去发布活动"
          @action="goEditor"
        />
      </view>

      <template v-else>
        <scroll-view class="act-scroll" scroll-x :show-scrollbar="false">
          <view class="act-chips">
            <view
              v-for="item in activityStats"
              :key="item.act.id"
              class="act-chip"
              :class="{ 'is-active': item.act.id === selectedId }"
              hover-class="chip-pressed"
              :hover-stay-time="60"
              @click="selectActivity(item.act.id)"
            >
              <text class="act-chip-emoji">{{ categoryEmoji(item.act) }}</text>
              <text class="act-chip-text">{{ truncate(item.act.title || '未命名活动', 9) }}</text>
            </view>
          </view>
        </scroll-view>

        <view v-if="selectedActivity" class="selected-card card fade-up">
          <view class="selected-head">
            <view class="selected-cover" :style="{ backgroundImage: selectedCover.gradient }">
              <view class="cover-pattern" :class="'pattern-' + selectedCover.pattern"></view>
              <text class="selected-cover-emoji">{{ selectedCover.emoji }}</text>
            </view>
            <view class="selected-info">
              <view class="selected-tags">
                <view class="cat-pill" :style="{ backgroundColor: selectedCat.soft, color: selectedCat.color }">
                  <text>{{ selectedCat.emoji }} {{ selectedActivity.category || '活动' }}</text>
                </view>
                <StatusBadge type="activity" :status="selectedActivity.status" size="sm" />
              </view>
              <text class="selected-title clamp-2">{{ selectedActivity.title || '未命名活动' }}</text>
              <text class="selected-meta">🕘 {{ timeRangeOf(selectedActivity) }}</text>
              <text class="selected-meta">📍 {{ selectedActivity.location || '地点待定' }}</text>
            </view>
          </view>

          <view class="selected-kpis">
            <view v-for="m in singleMetrics" :key="m.key" class="metric-cell">
              <text class="metric-value num" :class="'metric-value--' + m.tone">{{ m.value }}</text>
              <text class="metric-label">{{ m.label }}</text>
              <text v-if="m.hint" class="metric-hint">{{ m.hint }}</text>
            </view>
          </view>
          <text class="single-footnote">驳回 {{ selectedStats.rejected }} 人 · 取消 {{ selectedStats.cancelled }} 人（不占用名额）</text>

          <!-- 三条转化率进度条 -->
          <view class="funnel-card">
            <view class="funnel-head">
              <text class="funnel-title">转化漏斗</text>
              <text class="funnel-sub">从名额占用到现场签到</text>
            </view>
            <view class="funnel-item">
              <view class="funnel-row">
                <view class="funnel-label-wrap">
                  <view class="funnel-dot funnel-dot--blue"></view>
                  <text class="funnel-label">报名占用率</text>
                </view>
                <text class="funnel-value num">{{ fillPct }}%</text>
              </view>
              <ProgressBar :value="fillPct" tone="primary" :height="10" />
              <text class="funnel-hint">已占名额 {{ selectedStats.totalValid }} ÷ 名额容量 {{ selectedStats.capacity }}（待审核也占名额，占用率封顶 100%）</text>
            </view>
            <view class="funnel-item">
              <view class="funnel-row">
                <view class="funnel-label-wrap">
                  <view class="funnel-dot funnel-dot--violet"></view>
                  <text class="funnel-label">审核通过率</text>
                </view>
                <text class="funnel-value num">{{ approvalPct }}%</text>
              </view>
              <ProgressBar :value="approvalPct" tone="violet" :height="10" />
              <text class="funnel-hint">已通过 {{ selectedStats.approved }} ÷（已通过 {{ selectedStats.approved }} + 待审核 {{ selectedStats.pending }}）</text>
            </view>
            <view class="funnel-item">
              <view class="funnel-row">
                <view class="funnel-label-wrap">
                  <view class="funnel-dot funnel-dot--green"></view>
                  <text class="funnel-label">签到率</text>
                </view>
                <text class="funnel-value num">{{ checkinPct }}%</text>
              </view>
              <ProgressBar :value="checkinPct" tone="accent" :height="10" />
              <text class="funnel-hint">已签到 {{ selectedStats.checkedIn }} ÷ 已通过 {{ selectedStats.approved }}（已通过含已签到；分母为 0 时按 0% 展示）</text>
            </view>
          </view>
        </view>

        <view v-else class="card empty-card fade-up">
          <EmptyState emoji="📌" title="请选择一场活动" description="从上方切换活动后即可查看详细数据。" />
        </view>

        <!-- 各活动报名对比 -->
        <SectionTitle title="各活动报名对比" subtitle="按名额占用率从高到低排列，点击可切换分析" />
        <view class="compare-card card fade-up">
          <view
            v-for="(item, idx) in sortedCompare"
            :key="item.act.id"
            class="compare-row"
            :class="{ 'is-selected': item.act.id === selectedId }"
            hover-class="compare-row--pressed"
            :hover-stay-time="60"
            @click="selectActivity(item.act.id)"
          >
            <view class="compare-rank" :class="{ 'is-top': idx < 3 }">
              <text class="num">{{ idx + 1 }}</text>
            </view>
            <view class="compare-main">
              <view class="compare-top">
                <text class="compare-title ellipsis">{{ item.act.title || '未命名活动' }}</text>
                <text class="compare-num num">{{ item.stats.totalValid }} / {{ item.stats.capacity }}</text>
              </view>
              <ProgressBar :value="item.occupancyPct" tone="primary" :height="7" />
              <view class="compare-sub">
                <text class="compare-status">{{ compareSub(item) }}</text>
                <text class="compare-pct num">{{ item.occupancyPct }}%</text>
              </view>
            </view>
          </view>
        </view>
      </template>

      <view class="stats-footer">
        <text class="stats-footer-text">拾光校园 · 数据实时统计自本机报名记录</text>
      </view>
    </template>

    <BottomNav v-if="ready" active="stats" />
  </view>
</template>

<script setup>
import { ref, computed, watch } from 'vue';
import { onLoad, onShow } from '@dcloudio/uni-app';
import { useAppStore } from '@/store/app.js';
import { formatNumber, formatShortDate, formatDateTimeRange, truncate } from '@/utils/format.js';
import { CATEGORY_META, statusLabel } from '@/utils/status.js';
import AppHeader from '@/components/AppHeader.vue';
import BottomNav from '@/components/BottomNav.vue';
import SectionTitle from '@/components/SectionTitle.vue';
import StatusBadge from '@/components/StatusBadge.vue';
import ProgressBar from '@/components/ProgressBar.vue';
import EmptyState from '@/components/EmptyState.vue';

const store = useAppStore();
store.init();

const ready = ref(false);
const selectedId = ref('');
let preferId = '';

const EMPTY_STATS = {
  capacity: 0, approved: 0, pending: 0, rejected: 0, cancelled: 0,
  checkedIn: 0, totalValid: 0, checkinRate: 0, fillRate: 0,
};
const EMPTY_OVERVIEW = {
  activityCount: 0, publishedCount: 0, pendingReviewCount: 0, draftCount: 0, offlineCount: 0,
  approvedCount: 0, rejectedCount: 0, totalRegistrations: 0, pendingCount: 0, totalValid: 0,
  totalCheckedIn: 0, totalCapacity: 0, avgCheckinRate: 0, occupancyRate: 0,
};
const DEFAULT_COVER = {
  gradient: 'linear-gradient(135deg, #1E3A8A 0%, #2F6BFF 55%, #5EA8FF 100%)',
  emoji: '✨',
  pattern: 'glow',
};

const user = computed(() => store.currentUser);
const todayText = computed(() => formatShortDate(Date.now(), true));
const avatarText = computed(() => {
  const u = user.value;
  if (!u) return '拾';
  return u.avatarText || String(u.name || '拾').slice(0, 1);
});
const identityText = computed(() => {
  const u = user.value;
  if (!u) return '';
  return u.name + ' · ' + (u.organization || u.subtitle || '活动组织者');
});
const headerSubtitle = computed(() => {
  const u = user.value;
  return todayText.value + ' · ' + (u ? u.name : '组织者') + ' · 活动运营数据';
});

const activities = computed(() => {
  const u = store.currentUser;
  if (!u || u.role !== 'organizer') return [];
  return store.getOrganizerActivities(u.id);
});

const overview = computed(() => {
  const u = store.currentUser;
  if (!u || u.role !== 'organizer') return EMPTY_OVERVIEW;
  return store.organizerOverview(u.id);
});

/** 任意计数比值转 0–100 整数百分比；分母为 0 / 非法值一律返回 0，避免 NaN */
function ratioPct(numerator, denominator) {
  const n = Number(numerator) || 0;
  const d = Number(denominator) || 0;
  if (d <= 0 || n <= 0) return 0;
  const value = Math.round((n / d) * 100);
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}
function ratePct(rate) {
  const r = Number(rate) || 0;
  if (!Number.isFinite(r) || r <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round(r * 100)));
}

const activityStats = computed(() => activities.value.map((act) => {
  const stats = store.statsForActivity(act.id);
  return { act, stats, occupancyPct: ratioPct(stats.totalValid, stats.capacity) };
}));

const rateActivityCount = computed(() => activityStats.value.filter((item) => item.stats.approved > 0).length);
const avgPct = computed(() => ratePct(overview.value.avgCheckinRate));
const rateHint = computed(() => {
  const count = rateActivityCount.value;
  if (count === 0) return '暂无已通过报名，签到率数据尚未生成';
  return '取 ' + count + ' 场已有已通过报名的活动签到率均值';
});

const kpis = computed(() => {
  const o = overview.value;
  return [
    { key: 'total', label: '累计报名', value: formatNumber(o.totalRegistrations), hint: '含取消 / 驳回的全部报名记录', tag: 'ALL', emoji: '🧾', tone: 'blue' },
    { key: 'pending', label: '待审核报名', value: formatNumber(o.pendingCount), hint: '待审核报名同样占用名额', tag: o.pendingCount > 0 ? '待处理' : '无待办', emoji: '⏳', tone: 'orange' },
    { key: 'checked', label: '已签到', value: formatNumber(o.totalCheckedIn), hint: '已通过报名的实际到场人数', tag: 'ARRIVED', emoji: '📍', tone: 'green' },
    { key: 'published', label: '已发布活动', value: formatNumber(o.publishedCount), hint: '共 ' + o.activityCount + ' 场活动（含草稿 / 下线）', tag: 'ONLINE', emoji: '📢', tone: 'violet' },
  ];
});

const selectedActivity = computed(() => activities.value.find((a) => a.id === selectedId.value) || null);
const selectedStats = computed(() => (selectedActivity.value ? store.statsForActivity(selectedActivity.value.id) : EMPTY_STATS));
const selectedCover = computed(() => mergeCover(selectedActivity.value));
const selectedCat = computed(() => categoryMeta(selectedActivity.value));
const fillPct = computed(() => ratioPct(selectedStats.value.totalValid, selectedStats.value.capacity));
const approvalPct = computed(() => ratioPct(selectedStats.value.approved, selectedStats.value.approved + selectedStats.value.pending));
const checkinPct = computed(() => ratioPct(selectedStats.value.checkedIn, selectedStats.value.approved));

const singleMetrics = computed(() => {
  const s = selectedStats.value;
  return [
    { key: 'capacity', label: '名额容量', value: s.capacity, tone: 'default', hint: '' },
    { key: 'valid', label: '已占名额', value: s.totalValid, tone: 'primary', hint: '占用率 ' + fillPct.value + '%' },
    { key: 'pending', label: '待审核', value: s.pending, tone: 'warning', hint: '已占名额' },
    { key: 'approved', label: '已通过', value: s.approved, tone: 'success', hint: '含已签到' },
    { key: 'checked', label: '已签到', value: s.checkedIn, tone: 'accent', hint: '实际到场' },
    { key: 'rate', label: '签到率', value: checkinPct.value + '%', tone: 'success', hint: '已签到 ÷ 已通过' },
  ];
});

const sortedCompare = computed(() => activityStats.value.slice().sort((a, b) => {
  if (b.stats.fillRate !== a.stats.fillRate) return b.stats.fillRate - a.stats.fillRate;
  if (b.stats.totalValid !== a.stats.totalValid) return b.stats.totalValid - a.stats.totalValid;
  return b.stats.checkedIn - a.stats.checkedIn;
}));

function mergeCover(act) {
  const c = (act && act.cover && typeof act.cover === 'object') ? act.cover : {};
  return {
    gradient: c.gradient || DEFAULT_COVER.gradient,
    emoji: c.emoji || DEFAULT_COVER.emoji,
    pattern: c.pattern || DEFAULT_COVER.pattern,
  };
}
function categoryMeta(act) {
  return (act && CATEGORY_META[act.category]) || { emoji: '✨', color: '#2F6BFF', soft: '#EAF1FF' };
}
function categoryEmoji(act) {
  return categoryMeta(act).emoji;
}
function timeRangeOf(act) {
  if (!act) return '时间待定';
  return formatDateTimeRange(act.startTime, act.endTime) || '时间待定';
}
function compareSub(item) {
  const act = item.act;
  const stats = item.stats;
  const label = statusLabel(act.status, 'activity') || '未知状态';
  if (stats.capacity <= 0) return label + ' · 容量待定';
  return label + ' · 剩余 ' + Math.max(stats.capacity - stats.totalValid, 0) + ' 席';
}

function selectActivity(id) {
  if (!id) return;
  selectedId.value = id;
}

/** 默认选中第一个有报名的活动；onLoad 传入的 id 优先（需属于当前组织者） */
function pickDefault() {
  if (!ready.value) return;
  const list = activities.value;
  if (!list.length) { selectedId.value = ''; return; }
  if (selectedId.value && list.some((a) => a.id === selectedId.value)) return;
  let target = '';
  if (preferId && list.some((a) => a.id === preferId)) target = preferId;
  if (!target) {
    const withRegs = list.find((a) => store.registrationsForActivity(a.id).length > 0);
    target = (withRegs || list[0]).id;
  }
  preferId = '';
  selectedId.value = target;
}

function guard() {
  store.init();
  const u = store.currentUser;
  if (!u || u.role !== 'organizer') {
    ready.value = false;
    uni.showToast({ title: '请先使用组织者账号登录', icon: 'none', duration: 1400 });
    uni.reLaunch({ url: '/pages/login/login' });
    return false;
  }
  return true;
}

function goEditor() {
  uni.reLaunch({ url: '/pages/organizer/editor/editor' });
}

onLoad((options) => {
  if (!guard()) return;
  preferId = options && options.id ? String(options.id) : '';
  ready.value = true;
  pickDefault();
});

onShow(() => {
  if (!guard()) return;
  ready.value = true;
  pickDefault();
});

watch(activities, () => {
  if (ready.value) pickDefault();
});
</script>

<style scoped>
.stats-page { background: linear-gradient(180deg, #EDF3FF 0%, #F5F7FB 250px); }

/* 守卫加载态 */
.guard-screen {
  min-height: 72vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
}
.guard-spinner {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  border: 3px solid #DCE8FF;
  border-top-color: #2F6BFF;
  animation: statsSpin 0.8s linear infinite;
  margin-bottom: 14px;
}
.guard-title { font-size: 15px; font-weight: 800; color: #0F172A; }
.guard-desc { font-size: 12px; color: #8A94A6; margin-top: 5px; }
@keyframes statsSpin { to { transform: rotate(360deg); } }

/* 页头头像 */
.header-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: linear-gradient(140deg, #1E3A8A 0%, #2F6BFF 55%, #18B7A6 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 6px 16px rgba(47, 107, 255, 0.28);
  border: 2px solid #FFFFFF;
}
.header-avatar-text { color: #FFFFFF; font-size: 16px; font-weight: 800; line-height: 1; }

/* Hero */
.hero {
  position: relative;
  margin-top: 6px;
  padding: 18px 18px 16px;
  border-radius: 28px;
  overflow: hidden;
  color: #FFFFFF;
  background: linear-gradient(140deg, #1B2F7A 0%, #2456E6 42%, #2F6BFF 70%, #4FA3FF 100%);
  box-shadow: 0 18px 38px rgba(36, 86, 230, 0.28);
}
.hero-grid {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  background-image: linear-gradient(rgba(255, 255, 255, 0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.07) 1px, transparent 1px);
  background-size: 26px 26px;
  opacity: 0.75;
  pointer-events: none;
}
.hero-orb { position: absolute; border-radius: 50%; pointer-events: none; }
.hero-orb--a {
  width: 190px;
  height: 190px;
  top: -86px;
  right: -52px;
  background: radial-gradient(circle at 38% 38%, rgba(140, 210, 255, 0.58), rgba(140, 210, 255, 0) 70%);
}
.hero-orb--b {
  width: 170px;
  height: 170px;
  bottom: -86px;
  left: -56px;
  background: radial-gradient(circle at 50% 50%, rgba(45, 212, 191, 0.4), rgba(45, 212, 191, 0) 70%);
}
.hero-top { position: relative; display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.hero-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 26px;
  padding: 0 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.22);
}
.hero-badge-dot { width: 6px; height: 6px; border-radius: 50%; background: #7CF5D6; box-shadow: 0 0 8px rgba(124, 245, 214, 0.95); }
.hero-badge-text { font-size: 9.5px; font-weight: 800; letter-spacing: 1.2px; color: rgba(255, 255, 255, 0.92); line-height: 1; }
.hero-date { font-size: 12px; font-weight: 600; color: rgba(255, 255, 255, 0.84); white-space: nowrap; }
.hero-main { position: relative; display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 16px; }
.hero-main-left { flex: 1; min-width: 0; }
.hero-label { display: block; font-size: 13px; font-weight: 600; color: rgba(255, 255, 255, 0.82); letter-spacing: 0.3px; }
.hero-rate-row { display: flex; align-items: baseline; margin-top: 2px; }
.hero-rate { font-size: 54px; font-weight: 800; line-height: 1.05; letter-spacing: -1.5px; color: #FFFFFF; text-shadow: 0 6px 18px rgba(10, 30, 100, 0.25); }
.hero-rate-unit { font-size: 22px; font-weight: 800; margin-left: 3px; color: rgba(255, 255, 255, 0.9); }
.hero-rate-hint { display: block; margin-top: 6px; font-size: 11.5px; line-height: 1.5; color: rgba(255, 255, 255, 0.74); }
.hero-emblem { position: relative; width: 86px; height: 86px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; }
.emblem-ring {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  border: 1.5px solid rgba(255, 255, 255, 0.3);
  background: rgba(255, 255, 255, 0.1);
  box-shadow: inset 0 0 0 9px rgba(255, 255, 255, 0.06), inset 0 0 0 18px rgba(255, 255, 255, 0.03);
}
.emblem-emoji { position: relative; z-index: 1; font-size: 38px; line-height: 1; transform: rotate(-6deg); }
.hero-identity { display: block; position: relative; margin-top: 11px; font-size: 12px; color: rgba(255, 255, 255, 0.74); line-height: 1.5; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hero-foot {
  position: relative;
  display: flex;
  align-items: center;
  margin-top: 12px;
  padding: 11px 6px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.13);
  border: 1px solid rgba(255, 255, 255, 0.18);
}
.hero-foot-item { flex: 1; min-width: 0; text-align: center; }
.hero-foot-num { display: block; font-size: 20px; font-weight: 800; line-height: 1.2; color: #FFFFFF; }
.hero-foot-label { display: block; margin-top: 2px; font-size: 10.5px; color: rgba(255, 255, 255, 0.78); line-height: 1.4; }
.hero-foot-sep { width: 1px; height: 24px; background: rgba(255, 255, 255, 0.22); flex-shrink: 0; }

/* KPI */
.kpi-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-top: 14px; }
.kpi-card { position: relative; padding: 13px 14px 12px; border-radius: 20px; box-shadow: var(--shadow-sm); overflow: hidden; }
.kpi-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.kpi-icon { width: 34px; height: 34px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 18px; line-height: 1; }
.kpi-icon--blue { background: #EAF1FF; }
.kpi-icon--orange { background: #FFF1E5; }
.kpi-icon--green { background: #E3F8F5; }
.kpi-icon--violet { background: #F0ECFF; }
.kpi-trend { display: inline-flex; align-items: center; height: 20px; padding: 0 8px; border-radius: 999px; background: #F3F5FA; font-size: 9px; font-weight: 800; letter-spacing: 0.5px; color: #7C8799; white-space: nowrap; }
.kpi-value { display: block; font-size: 26px; font-weight: 800; line-height: 1.15; letter-spacing: -0.5px; color: var(--c-text-strong); }
.kpi-label { display: block; margin-top: 4px; font-size: 13px; font-weight: 700; color: var(--c-text); line-height: 1.4; }
.kpi-hint { display: block; margin-top: 2px; font-size: 10.5px; line-height: 1.5; color: var(--c-text-weak); }

.empty-card { margin-top: 4px; overflow: hidden; }

/* 活动 chips */
.act-scroll { width: 100%; white-space: nowrap; margin: 0 0 12px; }
.act-chips { display: inline-flex; align-items: center; gap: 8px; padding: 2px 2px 6px; }
.act-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex-shrink: 0;
  height: 38px;
  padding: 0 14px;
  border-radius: 999px;
  background: #FFFFFF;
  border: 1px solid var(--c-line);
  color: var(--c-text-sub);
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  box-shadow: 0 2px 8px rgba(31, 41, 55, 0.04);
  transition: transform 0.18s ease, opacity 0.18s ease, box-shadow 0.2s ease, background 0.2s ease;
}
.act-chip.is-active {
  background: linear-gradient(135deg, #2F6BFF 0%, #4F8BFF 100%);
  border-color: transparent;
  color: #FFFFFF;
  font-weight: 700;
  box-shadow: 0 8px 16px rgba(47, 107, 255, 0.26);
}
.act-chip-emoji { font-size: 14px; line-height: 1; }
.act-chip-text { line-height: 1.2; }
.chip-pressed { transform: scale(0.96); opacity: 0.9; }

/* 选中活动 */
.selected-card { padding: 16px; border-radius: 24px; overflow: hidden; }
.selected-head { display: flex; align-items: flex-start; gap: 12px; }
.selected-cover {
  position: relative;
  width: 64px;
  height: 64px;
  border-radius: 18px;
  flex-shrink: 0;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 6px 14px rgba(31, 54, 110, 0.16);
}
.selected-cover-emoji { position: relative; z-index: 1; font-size: 30px; line-height: 1; }
.selected-info { flex: 1; min-width: 0; }
.selected-tags { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-bottom: 5px; }
.cat-pill { display: inline-flex; align-items: center; height: 22px; padding: 0 8px; border-radius: 7px; font-size: 11px; font-weight: 700; line-height: 1; white-space: nowrap; }
.selected-title { display: -webkit-box; font-size: 16px; font-weight: 800; line-height: 1.4; color: var(--c-text-strong); margin-bottom: 3px; word-break: break-all; }
.selected-meta { display: block; font-size: 11.5px; line-height: 1.55; color: var(--c-text-weak); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.selected-kpis { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-top: 14px; }
.metric-cell { padding: 10px 4px 9px; border-radius: 14px; background: #F7F9FD; border: 1px solid #EEF2F9; text-align: center; min-width: 0; }
.metric-value { display: block; font-size: 21px; font-weight: 800; line-height: 1.2; letter-spacing: -0.3px; color: var(--c-text-strong); white-space: nowrap; }
.metric-value--default { color: var(--c-text-strong); }
.metric-value--primary { color: var(--c-primary); }
.metric-value--warning { color: #D97706; }
.metric-value--success { color: #15803D; }
.metric-value--accent { color: #0B8276; }
.metric-label { display: block; margin-top: 3px; font-size: 11px; font-weight: 600; line-height: 1.4; color: var(--c-text-sub); }
.metric-hint { display: block; margin-top: 1px; font-size: 9px; line-height: 1.4; color: var(--c-text-weak); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.single-footnote { display: block; margin-top: 10px; text-align: center; font-size: 11px; line-height: 1.5; color: var(--c-text-weak); }

.funnel-card { margin-top: 14px; padding: 14px 14px 4px; border-radius: 18px; background: linear-gradient(180deg, #F9FBFF 0%, #F5F8FE 100%); border: 1px solid #EAF0FA; }
.funnel-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-bottom: 11px; }
.funnel-title { font-size: 14px; font-weight: 800; color: var(--c-text-strong); line-height: 1.4; }
.funnel-sub { font-size: 10.5px; color: var(--c-text-weak); white-space: nowrap; }
.funnel-item { margin-bottom: 12px; }
.funnel-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 7px; }
.funnel-label-wrap { display: flex; align-items: center; gap: 6px; min-width: 0; }
.funnel-dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; }
.funnel-dot--blue { background: #2F6BFF; }
.funnel-dot--violet { background: #7C5CFC; }
.funnel-dot--green { background: #0FA99A; }
.funnel-label { font-size: 12.5px; font-weight: 700; color: var(--c-text); line-height: 1.4; }
.funnel-value { font-size: 15px; font-weight: 800; color: var(--c-text-strong); line-height: 1.2; }
.funnel-hint { display: block; margin-top: 6px; font-size: 10.5px; line-height: 1.55; color: var(--c-text-weak); }

/* 各活动对比 */
.compare-card { padding: 5px 14px 3px; border-radius: 22px; overflow: hidden; }
.compare-row { display: flex; align-items: flex-start; gap: 10px; padding: 12px 0 11px; border-bottom: 1px solid #EEF2F8; transition: opacity 0.18s ease; }
.compare-row:last-child { border-bottom: none; }
.compare-row--pressed { opacity: 0.75; }
.compare-rank {
  width: 24px;
  height: 24px;
  margin-top: 1px;
  flex-shrink: 0;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #EEF2F8;
  color: #748095;
  font-size: 12px;
  font-weight: 800;
  line-height: 1;
}
.compare-rank.is-top { background: linear-gradient(135deg, #2F6BFF 0%, #5B9BFF 100%); color: #FFFFFF; box-shadow: 0 4px 10px rgba(47, 107, 255, 0.22); }
.compare-main { flex: 1; min-width: 0; }
.compare-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 7px; }
.compare-title { flex: 1; min-width: 0; font-size: 13px; font-weight: 700; line-height: 1.5; color: var(--c-text); }
.compare-row.is-selected .compare-title { color: var(--c-primary-dark); }
.compare-num { flex-shrink: 0; font-size: 12px; font-weight: 800; color: var(--c-text-strong); line-height: 1.5; }
.compare-sub { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 6px; }
.compare-status { font-size: 10.5px; color: var(--c-text-weak); line-height: 1.4; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.compare-pct { flex-shrink: 0; font-size: 11px; font-weight: 800; color: var(--c-primary-dark); line-height: 1.4; }
.compare-row.is-selected .compare-num,
.compare-row.is-selected .compare-pct { color: #1F4FD8; }

.stats-footer { padding: 22px 0 4px; text-align: center; }
.stats-footer-text { font-size: 10.5px; letter-spacing: 0.6px; color: #A3ADBD; }
</style>
