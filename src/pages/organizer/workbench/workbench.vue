<template>
  <view class="page workbench-page">
    <!-- 未授权 / 身份确认中 -->
    <view v-if="!authorized" class="guard-wrap">
      <view class="guard-card">
        <view v-if="!denied" class="guard-spinner"></view>
        <text v-else class="guard-emoji">🔐</text>
        <text class="guard-title">{{ denied ? '仅组织者可以进入工作台' : '正在确认组织者身份…' }}</text>
        <text class="guard-desc">{{ denied ? '即将为你跳转到登录页，请选择「组织者」演示身份。' : '请稍候，精彩马上呈现' }}</text>
        <view v-if="denied" class="btn btn-primary btn-sm guard-btn" hover-class="btn-pressed" @click="goLoginNow">去登录页</view>
      </view>
    </view>

    <template v-else>
      <!-- 顶部问候 Hero -->
      <view class="hero">
        <view class="hero-orb hero-orb--a"></view>
        <view class="hero-orb hero-orb--b"></view>
        <view class="hero-orb hero-orb--c"></view>
        <view class="hero-pattern"></view>
        <view class="hero-top">
          <view class="hero-brand">
            <view class="hero-brand-dot"></view>
            <text class="hero-en">ORGANIZER STUDIO</text>
            <view class="hero-brand-line"></view>
            <text class="hero-cn">组织者工作台</text>
          </view>
          <view class="hero-actions">
            <view class="hero-msg" hover-class="hero-btn-pressed" @click="goMy">
              <text class="hero-msg-emoji">✉️</text>
              <view v-if="overview.pendingCount > 0" class="hero-msg-dot"></view>
            </view>
            <view class="hero-avatar" hover-class="hero-btn-pressed" @click="goMy">
              <text class="hero-avatar-text">{{ avatarText }}</text>
            </view>
          </view>
        </view>
        <view class="hero-main">
          <text class="hero-greet">{{ greetingText }}，{{ user.name || '组织者' }} <text class="hero-greet-emoji">{{ greetEmoji }}</text></text>
          <view class="hero-org-row">
            <text class="hero-org">{{ user.organization || user.subtitle || '校园活动组织者' }}</text>
            <text class="hero-date">{{ todayText }}</text>
          </view>
          <view class="hero-quote">
            <text class="hero-quote-mark">“</text>
            <text class="hero-quote-text">{{ encourage }}</text>
          </view>
        </view>
      </view>

      <!-- 骨架屏 -->
      <view v-if="loading" class="sk-wrap">
        <view class="sk-card card">
          <view class="sk sk-title"></view>
          <view class="sk-grid">
            <view v-for="n in 4" :key="n" class="sk sk-tile"></view>
          </view>
        </view>
        <view class="sk-quick">
          <view v-for="n in 4" :key="n" class="sk sk-quick-item"></view>
        </view>
        <view class="sk-card card">
          <view class="sk sk-title"></view>
          <view class="sk sk-line"></view>
          <view class="sk sk-line sk-line--short"></view>
        </view>
      </view>

      <!-- 加载失败 -->
      <view v-else-if="loadError" class="card state-card fade-in">
        <EmptyState emoji="🛠️" title="工作台数据加载失败" description="本地数据读取出了一点小问题，请点击下方按钮重试。" action-text="重新加载" @action="retryLoad" />
      </view>

      <template v-else>
        <!-- 数据概览 -->
        <view class="overview card pop-in">
          <view class="ov-head">
            <view class="ov-head-left">
              <text class="ov-title">数据概览</text>
              <text class="ov-sub">名下全部活动 · 实时更新</text>
            </view>
            <view class="ov-link" hover-class="tap-pressed" @click="goStats()">
              <text>数据看板</text>
              <view class="ov-link-arrow"></view>
            </view>
          </view>
          <view class="ov-grid">
            <view v-for="k in kpis" :key="k.key" class="ov-tile" :class="['tone-' + k.tone, { 'is-tappable': k.key === 'pending' }]" :hover-class="k.key === 'pending' ? 'card-pressed' : 'none'" @click="onKpiTap(k)">
              <view class="ov-tile-top">
                <view class="ov-icon"><text>{{ k.emoji }}</text></view>
                <text class="ov-label">{{ k.label }}</text>
                <view v-if="k.key === 'pending' && overview.pendingCount > 0" class="ov-tile-arrow"></view>
              </view>
              <view class="ov-value-row">
                <text class="ov-value num">{{ k.value }}</text>
                <text class="ov-unit">{{ k.unit }}</text>
              </view>
              <text class="ov-desc">{{ k.desc }}</text>
            </view>
          </view>
        </view>

        <!-- 快捷入口 -->
        <view class="sec-head">
          <view class="sec-left"><view class="sec-bar"></view><text class="sec-title">快捷入口</text></view>
          <text class="sec-sub">从策划到现场，一步直达</text>
        </view>
        <view class="quick-grid">
          <view v-for="q in quickEntries" :key="q.key" class="quick-card card" :class="'tone-' + q.tone" hover-class="card-pressed" :hover-stay-time="70" @click="goEntry(q)">
            <view class="quick-icon"><text class="quick-emoji">{{ q.emoji }}</text></view>
            <text class="quick-title">{{ q.label }}</text>
            <text class="quick-desc">{{ q.desc }}</text>
            <view v-if="q.badge" class="quick-badge"><text>{{ q.badge }}</text></view>
          </view>
        </view>

        <!-- 待办提示 -->
        <view class="todo-card" :class="overview.pendingCount > 0 ? 'todo-card--active tone-warning' : 'todo-card--clear tone-success'" :hover-class="overview.pendingCount > 0 ? 'card-pressed' : 'none'" @click="onTodoTap">
          <view class="todo-icon"><text>{{ overview.pendingCount > 0 ? '🔔' : '🌿' }}</text></view>
          <view class="todo-texts">
            <text class="todo-title">{{ overview.pendingCount > 0 ? '待办 · 有 ' + overview.pendingCount + ' 条报名待审核' : '待办已清空，今日轻松～' }}</text>
            <text class="todo-desc">{{ todoDesc }}</text>
          </view>
          <view v-if="overview.pendingCount > 0" class="todo-btn">
            <text>去审核</text>
            <view class="todo-btn-arrow"></view>
          </view>
        </view>

        <!-- 我的活动 -->
        <view class="sec-head acts-head">
          <view class="sec-left">
            <view class="sec-bar"></view>
            <text class="sec-title">我的活动</text>
            <view class="sec-count"><text class="num">{{ enriched.length }}</text></view>
          </view>
          <view class="sec-link" hover-class="tap-pressed" @click="goEditor">
            <text class="sec-link-plus">＋</text>
            <text>发布活动</text>
          </view>
        </view>
        <scroll-view scroll-x class="chips-scroll" :show-scrollbar="false">
          <view class="chips-row">
            <view v-for="f in filterChips" :key="f.key" class="fchip" :class="{ 'is-active': activeFilter === f.key }" hover-class="tap-pressed" @click="activeFilter = f.key">
              <text class="fchip-label">{{ f.label }}</text>
              <text class="fchip-count num">{{ f.count }}</text>
            </view>
          </view>
        </scroll-view>

        <view v-if="enriched.length === 0" class="card empty-card fade-in">
          <EmptyState emoji="🎪" title="还没有发布过活动" description="把脑海里的好点子变成一场真实的校园活动，从点击下方按钮开始。" action-text="发布第一场活动" @action="goEditor" />
        </view>
        <view v-else-if="filteredActivities.length === 0" class="card empty-card fade-in">
          <EmptyState :emoji="activeFilter === 'ended' ? '🏁' : '🗂️'" :title="emptyFilterTitle" :description="emptyFilterDesc" action-text="查看全部活动" @action="resetFilter" />
        </view>
        <view v-else class="act-list">
          <view v-for="(a, idx) in filteredActivities" :key="a.id" class="act-card card fade-up" :style="{ animationDelay: Math.min(idx, 6) * 45 + 'ms' }">
            <view class="act-top" @click="openPreview(a)">
              <view class="act-cover" :style="{ background: a.cover.gradient, color: a.cover.accent }">
                <view class="cover-pattern" :class="'pattern-' + (a.cover.pattern || 'glow')"></view>
                <text class="act-cover-emoji">{{ a.cover.emoji || '✨' }}</text>
                <text class="act-cover-kicker">{{ a.category || '活动' }}</text>
              </view>
              <view class="act-main">
                <view class="act-tag-row">
                  <StatusBadge type="activity" :status="a.status" />
                  <view v-if="a._pending > 0" class="mini-pill mini-pill--warn"><text>{{ a._pending }} 条待审核</text></view>
                  <view v-if="a._ended" class="mini-pill mini-pill--muted"><text>已结束</text></view>
                  <view v-if="a.auditRequired && a.status === 'published' && a._pending === 0 && !a._ended" class="mini-pill mini-pill--soft"><text>需报名审核</text></view>
                </view>
                <text class="act-title clamp-2">{{ a.title || '未命名活动' }}</text>
                <text v-if="a.subtitle" class="act-subtitle clamp-1">{{ a.subtitle }}</text>
                <text v-else class="act-subtitle act-subtitle--empty clamp-1">还没有副标题，点开可查看申请信息</text>
              </view>
            </view>

            <view class="act-meta">
              <view class="act-meta-row"><text class="meta-emoji">🗓️</text><text class="meta-text">{{ a._timeText }}</text></view>
              <view class="act-meta-row"><text class="meta-emoji">📍</text><text class="meta-text ellipsis">{{ a.location || '地点待定' }}</text></view>
            </view>

            <view v-if="a.status === 'rejected' && a.rejectReason" class="reject-box">
              <text class="reject-title">❗ 驳回原因</text>
              <text class="reject-text">{{ a.rejectReason }}</text>
            </view>

            <view v-if="a._hint" class="hint-strip" :class="'hint-strip--' + a._hintTone">
              <text class="hint-emoji">{{ a._hintEmoji }}</text>
              <text class="hint-text">{{ a._hint }}</text>
            </view>

            <view class="act-progress">
              <view class="prog-head">
                <text class="prog-label">报名进度</text>
                <view class="prog-nums"><text class="prog-strong num">{{ a._valid }}</text><text class="prog-total num"> / {{ a._capacity }} 人</text></view>
              </view>
              <ProgressBar :value="a._fillPercent" :tone="a._barTone" :height="8" />
              <view class="prog-foot">
                <text class="prog-foot-text">{{ a._remainText }}</text>
                <text v-if="a._rateText" class="prog-foot-text prog-rate">{{ a._rateText }}</text>
              </view>
            </view>

            <view class="act-actions">
              <template v-if="a.status === 'draft' || a.status === 'rejected'">
                <view class="act-btn act-btn--primary" :class="{ 'is-disabled': isBusy(a.id) }" hover-class="act-btn-pressed" @click="goEdit(a)"><text class="act-btn-ico">✏️</text><text>{{ '继续编辑' }}</text></view>
                <view class="act-btn act-btn--accent" :class="{ 'is-disabled': isBusy(a.id) }" hover-class="act-btn-pressed" @click="handleSubmit(a)"><text class="act-btn-ico">📨</text><text>{{ isBusy(a.id) ? '处理中…' : (a.status === 'rejected' ? '重新提交' : '提交审核') }}</text></view>
                <view class="act-btn act-btn--ghost" :class="{ 'is-disabled': isBusy(a.id) }" hover-class="act-btn-pressed" @click="handleDelete(a)"><text>删除</text></view>
              </template>
              <template v-else-if="a.status === 'pending_review'">
                <view class="act-btn act-btn--soft" hover-class="act-btn-pressed" @click="openPreview(a)"><text>查看申请信息</text></view>
              </template>
              <template v-else-if="a.status === 'approved'">
                <view class="act-btn act-btn--primary" :class="{ 'is-disabled': isBusy(a.id) }" hover-class="act-btn-pressed" @click="handlePublish(a)"><text class="act-btn-ico">🚀</text><text>{{ isBusy(a.id) ? '上架中…' : '立即上架' }}</text></view>
                <view class="act-btn act-btn--soft" hover-class="act-btn-pressed" @click="openPreview(a)"><text>查看申请信息</text></view>
                <view class="act-btn act-btn--danger-soft" :class="{ 'is-disabled': isBusy(a.id) }" hover-class="act-btn-pressed" @click="handleDelete(a)"><text>删除</text></view>
              </template>
              <template v-else-if="a.status === 'published'">
                <view class="act-btn act-btn--primary" hover-class="act-btn-pressed" @click="goAudit(a.id)">
                  <text class="act-btn-ico">✅</text><text>报名审核</text>
                  <view v-if="a._pending > 0" class="act-btn-badge"><text class="num">{{ a._pending }}</text></view>
                </view>
                <view class="act-btn act-btn--soft" hover-class="act-btn-pressed" @click="goStats(a.id)"><text class="act-btn-ico">📊</text><text>数据</text></view>
                <view class="act-btn act-btn--soft" hover-class="act-btn-pressed" @click="goCheckin(a.id)"><text class="act-btn-ico">📍</text><text>签到核验</text></view>
                <view class="act-btn act-btn--ghost" hover-class="act-btn-pressed" @click="openPreview(a)"><text>查看详情</text></view>
                <view class="act-btn act-btn--danger-soft" :class="{ 'is-disabled': isBusy(a.id) }" hover-class="act-btn-pressed" @click="handleOffline(a)"><text>{{ isBusy(a.id) ? '处理中…' : '下架' }}</text></view>
              </template>
              <template v-else-if="a.status === 'offline'">
                <view class="act-btn act-btn--soft" hover-class="act-btn-pressed" @click="openPreview(a)"><text>查看申请信息</text></view>
                <view class="act-btn act-btn--danger-soft" :class="{ 'is-disabled': isBusy(a.id) }" hover-class="act-btn-pressed" @click="handleDelete(a)"><text>{{ isBusy(a.id) ? '处理中…' : '删除活动' }}</text></view>
              </template>
              <template v-else>
                <view class="act-btn act-btn--ghost" hover-class="act-btn-pressed" @click="openPreview(a)"><text>查看申请信息</text></view>
              </template>
            </view>
          </view>
        </view>

        <view class="foot-note">
          <text class="foot-brand">SHIGUANG CAMPUS · ORGANIZER</text>
          <text class="foot-slogan">让每一场用心的活动，都被校园看见</text>
        </view>
      </template>

      <BottomNav active="workbench" />
    </template>

    <!-- 活动申请信息底部弹层 -->
    <view v-if="preview" class="sheet-mask" @click="closePreview">
      <view class="sheet" @click.stop>
        <view class="sheet-handle"></view>
        <view class="sheet-head">
          <view class="sheet-cover" :style="{ background: preview.cover.gradient, color: preview.cover.accent }">
            <view class="cover-pattern" :class="'pattern-' + (preview.cover.pattern || 'glow')"></view>
            <text class="sheet-cover-emoji">{{ preview.cover.emoji || '✨' }}</text>
          </view>
          <view class="sheet-head-main">
            <text class="sheet-title clamp-2">{{ preview.title || '未命名活动' }}</text>
            <view class="sheet-badges">
              <StatusBadge type="activity" :status="preview.status" />
              <text class="sheet-cat">{{ preview.category || '未分类' }}</text>
            </view>
          </view>
          <view class="sheet-close" hover-class="tap-pressed" @click="closePreview"><text>✕</text></view>
        </view>
        <scroll-view scroll-y class="sheet-scroll" :show-scrollbar="false">
          <view class="sheet-body">
            <view class="sheet-info">
              <view v-for="row in previewRows" :key="row.label" class="sheet-row">
                <text class="sheet-row-label">{{ row.label }}</text>
                <text class="sheet-row-value">{{ row.value }}</text>
              </view>
            </view>

            <view v-if="preview.status === 'rejected' && preview.rejectReason" class="reject-box sheet-reject">
              <text class="reject-title">❗ 驳回原因</text>
              <text class="reject-text">{{ preview.rejectReason }}</text>
            </view>

            <view class="sheet-sec">
              <text class="sheet-sec-title">活动介绍</text>
              <view v-if="preview.description.length === 0" class="sheet-empty-text"><text>暂未填写活动介绍</text></view>
              <text v-for="(p, i) in preview.description" :key="i" class="sheet-para">{{ p }}</text>
            </view>
            <view class="sheet-sec">
              <text class="sheet-sec-title">活动亮点</text>
              <view v-if="preview.highlights.length === 0" class="sheet-empty-text"><text>暂未填写活动亮点</text></view>
              <view v-for="(h, i) in preview.highlights" :key="i" class="sheet-li">
                <view class="sheet-li-dot"></view>
                <text class="sheet-li-text">{{ h }}</text>
              </view>
            </view>
            <view class="sheet-sec">
              <text class="sheet-sec-title">报名须知</text>
              <view v-if="preview.notices.length === 0" class="sheet-empty-text"><text>暂未填写报名须知</text></view>
              <view v-for="(n, i) in preview.notices" :key="i" class="sheet-li sheet-li--notice">
                <view class="sheet-li-dot"></view>
                <text class="sheet-li-text">{{ n }}</text>
              </view>
            </view>
            <view class="sheet-body-pad"></view>
          </view>
        </scroll-view>
        <view class="sheet-foot">
          <view class="sheet-btn sheet-btn--ghost" hover-class="btn-pressed" @click="closePreview"><text>关闭</text></view>
          <view v-if="preview.status === 'draft' || preview.status === 'rejected'" class="sheet-btn sheet-btn--primary" hover-class="btn-pressed" @click="editFromPreview"><text>{{ preview.status === 'rejected' ? '去修改重提' : '继续编辑' }}</text></view>
          <view v-else-if="preview.status === 'approved'" class="sheet-btn sheet-btn--primary" hover-class="btn-pressed" @click="publishFromPreview"><text>立即上架</text></view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue';
import { onShow, onUnload } from '@dcloudio/uni-app';
import { useAppStore } from '@/store/app.js';
import BottomNav from '@/components/BottomNav.vue';
import StatusBadge from '@/components/StatusBadge.vue';
import ProgressBar from '@/components/ProgressBar.vue';
import EmptyState from '@/components/EmptyState.vue';
import { formatActivityTime, formatDateTime, formatWeekday, formatNumber, getDayGreeting, timeAgo } from '@/utils/format.js';

const store = useAppStore();

const FALLBACK_COVER = {
  gradient: 'linear-gradient(135deg, #1E3A8A 0%, #2F6BFF 55%, #5EA8FF 100%)',
  accent: '#BBD8FF', emoji: '✨', kicker: 'SHIGUANG CAMPUS · 校园活动', pattern: 'glow',
};

const ENCOURAGEMENTS = [
  '把每一场活动，都办成同学们心里的光。',
  '好的活动，是把想法变成一群人的共同记忆。',
  '认真筹备的每一分钟，都会在现场开出花来。',
  '让更多人因为你的策划，遇见志同道合的朋友。',
  '把今天的待办清一清，离精彩活动更近一步。',
  '一场用心的活动，是校园里最温柔的相遇。',
  '你负责发光，拾光校园负责记录每一刻。',
]	;

const nowRef = ref(Date.now());
const authorized = ref(false);
const denied = ref(false);
const loading = ref(true);
const loadedOnce = ref(false);
const loadError = ref(false);
const activeFilter = ref('all');
const busyId = ref('');
const previewId = ref('');
let guardTimer = null;
let loadTimer = null;

const user = computed(() => store.currentUser || {});
const avatarText = computed(() => user.value.avatarText || String(user.value.name || '拾').slice(0, 1));
const greetingText = computed(() => getDayGreeting(nowRef.value));
const greetEmoji = computed(() => {
  const h = new Date(nowRef.value).getHours();
  if (h >= 5 && h < 11) return '☀️';
  if (h >= 11 && h < 14) return '🌤️';
  if (h >= 14 && h < 18) return '🍵';
  if (h >= 18 && h < 23) return '🌙';
  return '🌌';
});
const todayText = computed(() => {
  const d = new Date(nowRef.value);
  return (d.getMonth() + 1) + '月' + d.getDate() + '日 · ' + formatWeekday(d);
});
const encourage = computed(() => {
  const d = new Date(nowRef.value);
  const idx = (d.getFullYear() * 372 + (d.getMonth() + 1) * 31 + d.getDate()) % ENCOURAGEMENTS.length;
  return ENCOURAGEMENTS[idx];
});

// 全部由 store action 派生，操作后自动响应更新
const overview = computed(() => store.organizerOverview());
const activities = computed(() => store.getOrganizerActivities());
const pendingList = computed(() => store.pendingRegistrations());
const pendingMap = computed(() => {
  const map = {};
  pendingList.value.forEach((r) => { map[r.activityId] = (map[r.activityId] || 0) + 1; });
  return map;
});

const kpis = computed(() => {
  const o = overview.value;
  return [
    { key: 'total', emoji: '👥', label: '累计报名', value: formatNumber(o.totalRegistrations), unit: '人次', desc: '有效报名 ' + formatNumber(o.totalValid) + ' 人', tone: 'primary' },
    { key: 'pending', emoji: '⏳', label: '待审核报名', value: formatNumber(o.pendingCount), unit: '条', desc: o.pendingCount > 0 ? '点击去审核' : '暂无待处理', tone: 'warning' },
    { key: 'checkin', emoji: '✅', label: '平均签到率', value: String(Math.round((o.avgCheckinRate || 0) * 100)), unit: '%', desc: '已签到 ' + formatNumber(o.totalCheckedIn) + ' 人', tone: 'accent' },
    { key: 'acts', emoji: '🎪', label: '我的活动', value: formatNumber(o.activityCount), unit: '个', desc: '已发布 ' + o.publishedCount + ' 个', tone: 'violet' },
  ];
});

const quickEntries = computed(() => [
  { key: 'editor', emoji: '✏️', label: '发布活动', desc: '新建 / 编辑活动', tone: 'violet', url: '/pages/organizer/editor/editor', badge: '' },
  { key: 'audit', emoji: '✅', label: '报名审核', desc: overview.value.pendingCount > 0 ? '待审核 ' + overview.value.pendingCount + ' 条' : '处理报名申请', tone: 'warm', url: '/pages/organizer/audit/audit', badge: overview.value.pendingCount > 0 ? (overview.value.pendingCount > 99 ? '99+' : String(overview.value.pendingCount)) : '' },
  { key: 'checkin', emoji: '📍', label: '签到核验', desc: '现场签到核验', tone: 'accent', url: '/pages/organizer/checkin/checkin', badge: '' },
  { key: 'stats', emoji: '📊', label: '数据看板', desc: '报名与签到数据', tone: 'primary', url: '/pages/organizer/stats/stats', badge: '' },
]);

const pendingActivityCount = computed(() => {
  const set = {};
  pendingList.value.forEach((r) => { set[r.activityId] = true; });
  return Object.keys(set).length;
});
const todoDesc = computed(() => {
  if (overview.value.pendingCount > 0) {
    return '涉及 ' + pendingActivityCount.value + ' 场活动，及时审核让同学安心报名';
  }
  return '当前没有待审核的报名，可以发布新活动或看看最新的数据表现。';
});

const HINTS = {
  pending_review: { tone: 'warning', emoji: '⏳', text: '已提交审核，正在等待管理员审核；期间暂不可修改或删除。' },
  approved: { tone: 'info', emoji: '🎉', text: '审核已通过！立即上架后，学生即可在活动大厅看见并报名。' },
  offline: { tone: 'muted', emoji: '📦', text: '活动已下线，不再对学生展示；暂不支持再次上架或编辑，可删除后重新创建。' },
};

const enriched = computed(() => {
  const now = nowRef.value;
  return activities.value.map((a) => {
    const cover = a.cover && a.cover.gradient ? a.cover : FALLBACK_COVER;
    const stats = store.statsForActivity(a.id);
    const cap = Number(a.capacity) || 0;
    const valid = stats.totalValid;
    const endTs = new Date(a.endTime).getTime();
    const ended = a.status === 'published' && Number.isFinite(endTs) && endTs <= now;
    const fillPercent = cap > 0 ? Math.min(100, Math.round((valid / cap) * 100)) : 0;
    let barTone = 'primary';
    if (cap > 0 && valid >= cap) barTone = 'danger';
    else if (cap > 0 && cap - valid <= Math.max(3, Math.ceil(cap * 0.1))) barTone = 'warning';
    const remainText = cap <= 0 ? '尚未设置名额' : (valid >= cap ? '名额已满' : '剩余 ' + (cap - valid) + ' 个名额');
    const rateText = stats.approved > 0 ? '签到率 ' + Math.round(stats.checkinRate * 100) + '%' : '';
    const timeText = formatActivityTime(a.startTime, a.endTime) || '活动时间待定';
    const hint = HINTS[a.status] || null;
    return {
      ...a, cover,
      _pending: pendingMap.value[a.id] || 0,
      _ended: ended, _valid: valid, _capacity: cap, _fillPercent: fillPercent, _barTone: barTone,
      _remainText: remainText, _rateText: rateText, _timeText: timeText,
      _hint: hint ? hint.text : '', _hintTone: hint ? hint.tone : '', _hintEmoji: hint ? hint.emoji : '',
    };
  });
});

const FILTERS = [
  { key: 'all', label: '全部', match: () => true },
  { key: 'published', label: '已发布', match: (a) => a.status === 'published' },
  { key: 'pending_review', label: '待审核', match: (a) => a.status === 'pending_review' },
  { key: 'approved', label: '待发布', match: (a) => a.status === 'approved' },
  { key: 'rejected', label: '已驳回', match: (a) => a.status === 'rejected' },
  { key: 'draft', label: '草稿', match: (a) => a.status === 'draft' },
  { key: 'offline', label: '已下架', match: (a) => a.status === 'offline' },
  { key: 'ended', label: '已结束', match: (a) => a._ended },
];

const filterChips = computed(() => FILTERS.map((f) => ({ key: f.key, label: f.label, count: enriched.value.filter(f.match).length })));
const activeFilterDef = computed(() => FILTERS.find((f) => f.key === activeFilter.value) || FILTERS[0]);
const filteredActivities = computed(() => enriched.value.filter(activeFilterDef.value.match));
const emptyFilterTitle = computed(() => {
  const f = activeFilterDef.value;
  if (f.key === 'ended') return '暂时没有已结束的活动';
  return '「' + f.label + '」下暂时没有活动';
});
const emptyFilterDesc = computed(() => {
  if (activeFilterDef.value.key === 'ended') return '已发布的活动到达结束时间后会出现在这里，方便回顾数据。';
  if (activeFilterDef.value.key === 'published') return '已通过审核的活动在工作台点击「立即上架」后，就会出现在这里。';
  return '切换其他状态看看，或者去发布一场新活动。';
});

const preview = computed(() => {
  if (!previewId.value) return null;
  const a = store.getActivity(previewId.value);
  if (!a) return null;
  const cover = a.cover && a.cover.gradient ? a.cover : FALLBACK_COVER;
  return {
    ...a, cover,
    description: Array.isArray(a.description) ? a.description : [],
    highlights: Array.isArray(a.highlights) ? a.highlights : [],
    notices: Array.isArray(a.notices) ? a.notices : [],
  };
});
const previewRows = computed(() => {
  const a = preview.value;
  if (!a) return [];
  const rows = [];
  rows.push({ label: '活动时间', value: formatActivityTime(a.startTime, a.endTime) || '待定' });
  rows.push({ label: '报名截止', value: formatDateTime(a.registrationDeadline, 'YYYY-MM-DD HH:mm') || '待定' });
  rows.push({ label: '活动地点', value: a.location || '待定' });
  rows.push({ label: '活动名额', value: (Number(a.capacity) || 0) + ' 人' });
  rows.push({ label: '报名审核', value: a.auditRequired ? '需组织者审核通过' : '报名即自动通过' });
  if (a.targetAudience) rows.push({ label: '参与对象', value: a.targetAudience });
  if (a.contact) rows.push({ label: '联系信息', value: a.contact });
  rows.push({ label: '主办组织', value: a.organizer || '—' });
  return rows;
});

// ---------------------------------------------------------------- 导航
function goMy() { uni.reLaunch({ url: '/pages/my/my' }); }
function goLoginNow() {
  clearTimeout(guardTimer);
  uni.reLaunch({ url: '/pages/login/login' });
}
function push(url) {
  uni.navigateTo({ url, fail: () => { uni.reLaunch({ url }); } });
}
function goEditor() { push('/pages/organizer/editor/editor'); }
function goStats(id) { push('/pages/organizer/stats/stats' + (id ? '?id=' + encodeURIComponent(id) : '')); }
function goAudit(id) { push('/pages/organizer/audit/audit' + (id ? '?id=' + encodeURIComponent(id) : '')); }
function goCheckin(id) { push('/pages/organizer/checkin/checkin' + (id ? '?id=' + encodeURIComponent(id) : '')); }
function goEdit(a) { push('/pages/organizer/editor/editor?id=' + encodeURIComponent(a.id)); }
function goEntry(q) { push(q.url); }

function onKpiTap(k) {
  if (k.key === 'pending') goAudit();
}
function onTodoTap() {
  if (overview.value.pendingCount > 0) goAudit();
}
function resetFilter() { activeFilter.value = 'all'; }

// ---------------------------------------------------------------- 弹层确认 / 提示
function confirmDialog(opts) {
  return new Promise((resolve) => {
    uni.showModal({
      title: opts.title || '提示',
      content: opts.content || '',
      confirmText: opts.confirmText || '确定',
      cancelText: opts.cancelText || '取消',
      confirmColor: opts.confirmColor || '#2F6BFF',
      success: (res) => resolve(!!(res && res.confirm)),
      fail: () => resolve(false),
    });
  });
}
function toast(msg) {
  uni.showToast({ title: msg || '操作完成', icon: 'none', duration: 2200 });
}
function isBusy(id) { return busyId.value === id; }

// ---------------------------------------------------------------- 预览弹层
function openPreview(a) { previewId.value = a.id; }
function closePreview() { previewId.value = ''; }
function editFromPreview() {
  const p = preview.value;
  closePreview();
  if (p) goEdit(p);
}
async function publishFromPreview() {
  const p = preview.value;
  closePreview();
  if (p) await handlePublish(p);
}

// ---------------------------------------------------------------- 活动操作
async function handlePublish(a) {
  if (busyId.value) return;
  const ok = await confirmDialog({
    title: '立即上架活动？',
    content: '《' + (a.title || '未命名活动') + '》上架后将对学生可见并开放报名，请确认活动信息无误。',
    confirmText: '立即上架',
    confirmColor: '#2F6BFF',
  });
  if (!ok) return;
  busyId.value = a.id;
  try {
    const res = await store.publishActivity(a.id);
    toast((res && res.message) || (res && res.ok ? '活动已发布' : '上架失败，请稍后重试'));
  } catch (err) {
    toast('上架失败，请稍后重试');
  } finally {
    busyId.value = '';
  }
}

async function handleOffline(a) {
  if (busyId.value) return;
  const validCount = a._valid || 0;
  const content = validCount > 0
    ? '《' + (a.title || '未命名活动') + '》已有 ' + validCount + ' 位有效报名同学。下架后学生将无法在活动大厅看到并报名，已报名同学不受影响，请及时通知他们。'
    : '《' + (a.title || '未命名活动') + '》下架后学生将无法看到并报名，确定要下架吗？';
  const ok = await confirmDialog({ title: '下架活动？', content, confirmText: '确认下架', confirmColor: '#E11D48' });
  if (!ok) return;
  busyId.value = a.id;
  try {
    const res = await store.offlineActivity(a.id);
    toast((res && res.message) || (res && res.ok ? '活动已下线' : '下架失败，请稍后重试'));
  } catch (err) {
    toast('下架失败，请稍后重试');
  } finally {
    busyId.value = '';
  }
}

async function handleDelete(a) {
  if (busyId.value) return;
  const validCount = a._valid || 0;
  const content = validCount > 0
    ? '该活动已有 ' + validCount + ' 位有效报名同学（含待审核）。删除后这些报名记录与学生的收藏将一并移除，且无法恢复。确定仍要删除吗？'
    : '删除《' + (a.title || '未命名活动') + '》后无法恢复，确定删除吗？';
  const ok = await confirmDialog({ title: '删除活动？', content, confirmText: '确认删除', confirmColor: '#E11D48' });
  if (!ok) return;
  busyId.value = a.id;
  try {
    const res = await store.deleteActivity(a.id);
    if (res && res.ok) {
      if (res.warning) {
        uni.showModal({ title: '活动已删除', content: res.message, showCancel: false, confirmText: '知道了', confirmColor: '#2F6BFF' });
      } else {
        toast(res.message || '活动已删除');
      }
    } else {
      toast((res && res.message) || '删除失败，请稍后重试');
    }
  } catch (err) {
    toast('删除失败，请稍后重试');
  } finally {
    busyId.value = '';
  }
}

async function handleSubmit(a) {
  if (busyId.value) return;
  const ok = await confirmDialog({
    title: '提交审核？',
    content: '《' + (a.title || '未命名活动') + '》提交后将进入管理员审核，审核期间不可修改或删除，请确认信息填写完整。',
    confirmText: '提交审核',
    confirmColor: '#2F6BFF',
  });
  if (!ok) return;
  busyId.value = a.id;
  try {
    const res = await store.submitActivity(a.id);
    toast((res && res.message) || (res && res.ok ? '已提交审核' : '提交失败，请稍后重试'));
  } catch (err) {
    toast('提交失败，请稍后重试');
  } finally {
    busyId.value = '';
  }
}

// ---------------------------------------------------------------- 生命周期
function refresh() {
  nowRef.value = Date.now();
  try {
    store.init();
  } catch (err) {
    authorized.value = true;
    loadError.value = true;
    loading.value = false;
    return;
  }
  loadError.value = false;
  const u = store.currentUser;
  if (!u || u.role !== 'organizer') {
    authorized.value = false;
    denied.value = !!u;
    loading.value = false;
    uni.showToast({ title: u ? '仅组织者可以访问工作台' : '请先登录组织者账号', icon: 'none', duration: 1300 });
    clearTimeout(guardTimer);
    guardTimer = setTimeout(() => { uni.reLaunch({ url: '/pages/login/login' }); }, 800);
    return;
  }
  clearTimeout(guardTimer);
  authorized.value = true;
  denied.value = false;
  if (!loadedOnce.value) {
    loading.value = true;
    clearTimeout(loadTimer);
    loadTimer = setTimeout(() => { loading.value = false; loadedOnce.value = true; }, 300);
  } else {
    loading.value = false;
  }
}

function retryLoad() {
  loadedOnce.value = false;
  authorized.value = false;
  refresh();
}

onShow(refresh);
onUnload(() => {
  clearTimeout(guardTimer);
  clearTimeout(loadTimer);
});
</script>

<style scoped>
.workbench-page { position: relative; }

/* ---------------- 身份守卫 ---------------- */
.guard-wrap { display: flex; justify-content: center; padding: 120px 0 40px; }
.guard-card { width: 100%; max-width: 300px; display: flex; flex-direction: column; align-items: center; text-align: center; padding: 30px 22px 26px; border-radius: 24px; background: #FFFFFF; box-shadow: var(--shadow-card); border: 1px solid rgba(226, 232, 240, 0.6); }
.guard-spinner { width: 34px; height: 34px; border-radius: 50%; border: 3px solid #E4ECFF; border-top-color: #2F6BFF; animation: wbSpin 0.8s linear infinite; margin-bottom: 16px; }
.guard-emoji { font-size: 38px; line-height: 1; margin-bottom: 12px; }
.guard-title { font-size: 15px; font-weight: 800; color: var(--c-text-strong); line-height: 1.5; }
.guard-desc { margin-top: 6px; font-size: 12px; color: var(--c-text-weak); line-height: 1.65; }
.guard-btn { margin-top: 16px; min-height: 40px; border-radius: 12px; }

/* ---------------- Hero ---------------- */
.hero {
  position: relative; margin: 0 calc(-1 * var(--page-pad));
  padding: calc(env(safe-area-inset-top) + 18px) var(--page-pad) 48px;
  border-radius: 0 0 32px 32px; overflow: hidden; color: #FFFFFF;
  background: linear-gradient(135deg, #0B1E5B 0%, #1D3FB8 34%, #3C5BE8 62%, #7B5CF5 100%);
}
.hero-orb { position: absolute; border-radius: 50%; pointer-events: none; }
.hero-orb--a { width: 230px; height: 230px; right: -78px; top: -110px; background: radial-gradient(circle at 38% 38%, rgba(255, 255, 255, 0.28), rgba(255, 255, 255, 0) 68%); }
.hero-orb--b { width: 170px; height: 170px; right: 36px; bottom: -92px; background: radial-gradient(circle, rgba(146, 200, 255, 0.28), rgba(146, 200, 255, 0) 70%); }
.hero-orb--c { width: 120px; height: 120px; left: -52px; top: 84px; background: radial-gradient(circle, rgba(190, 160, 255, 0.3), rgba(190, 160, 255, 0) 70%); }
.hero-pattern { position: absolute; right: 0; top: 0; width: 230px; height: 100%; pointer-events: none; opacity: 0.6; background-image: radial-gradient(rgba(255, 255, 255, 0.2) 1.3px, transparent 1.4px); background-size: 15px 15px; -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000000 100%); mask-image: linear-gradient(90deg, transparent 0%, #000000 100%); }
.hero-top { position: relative; z-index: 1; display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.hero-brand { display: flex; align-items: center; gap: 7px; min-width: 0; }
.hero-brand-dot { width: 6px; height: 6px; border-radius: 50%; background: #7CF5E3; box-shadow: 0 0 0 3px rgba(124, 245, 227, 0.22); flex-shrink: 0; }
.hero-en { font-size: 9.5px; font-weight: 800; letter-spacing: 1.7px; color: rgba(255, 255, 255, 0.86); line-height: 1.4; white-space: nowrap; }
.hero-brand-line { width: 1px; height: 10px; background: rgba(255, 255, 255, 0.36); }
.hero-cn { font-size: 11.5px; font-weight: 600; color: rgba(255, 255, 255, 0.86); line-height: 1.4; white-space: nowrap; }
.hero-actions { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
.hero-msg { position: relative; width: 38px; height: 38px; border-radius: 50%; background: rgba(255, 255, 255, 0.16); border: 1px solid rgba(255, 255, 255, 0.28); display: flex; align-items: center; justify-content: center; transition: transform 0.18s ease, opacity 0.18s ease; }
.hero-msg-emoji { font-size: 16px; line-height: 1; }
.hero-msg-dot { position: absolute; top: 2px; right: 2px; width: 9px; height: 9px; border-radius: 50%; background: #FFB84D; border: 1.5px solid #2B47C9; box-shadow: 0 0 0 2px rgba(255, 184, 77, 0.28); }
.hero-avatar { width: 40px; height: 40px; border-radius: 50%; background: linear-gradient(145deg, #FFFFFF 0%, #DCE8FF 100%); border: 2px solid rgba(255, 255, 255, 0.65); display: flex; align-items: center; justify-content: center; box-shadow: 0 6px 16px rgba(8, 20, 60, 0.22); transition: transform 0.18s ease, opacity 0.18s ease; }
.hero-avatar-text { font-size: 16px; font-weight: 800; color: #1D3FB8; line-height: 1; }
.hero-btn-pressed { transform: scale(0.92); opacity: 0.85; }
.hero-main { position: relative; z-index: 1; margin-top: 20px; }
.hero-greet { display: block; font-size: 25px; font-weight: 800; color: #FFFFFF; line-height: 1.32; letter-spacing: 0.2px; }
.hero-greet-emoji { font-size: 22px; line-height: 1; }
.hero-org-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-top: 9px; }
.hero-org { font-size: 12.5px; font-weight: 600; color: rgba(255, 255, 255, 0.92); line-height: 1.5; }
.hero-date { display: inline-flex; align-items: center; height: 22px; padding: 0 9px; border-radius: 999px; background: rgba(255, 255, 255, 0.16); border: 1px solid rgba(255, 255, 255, 0.2); font-size: 10.5px; font-weight: 600; color: rgba(255, 255, 255, 0.94); line-height: 1; letter-spacing: 0.2px; white-space: nowrap; }
.hero-quote { display: flex; align-items: flex-start; gap: 4px; margin-top: 16px; padding: 10px 13px; border-radius: 14px; background: rgba(255, 255, 255, 0.12); border: 1px solid rgba(255, 255, 255, 0.16); }
.hero-quote-mark { font-size: 22px; font-weight: 800; line-height: 1; color: rgba(255, 255, 255, 0.6); margin-top: -2px; flex-shrink: 0; font-family: Georgia, 'Times New Roman', serif; }
.hero-quote-text { flex: 1; font-size: 12.5px; font-weight: 500; color: rgba(255, 255, 255, 0.95); line-height: 1.6; letter-spacing: 0.2px; }

/* ---------------- 数据概览 ---------------- */
.overview { position: relative; z-index: 2; margin-top: -30px; padding: 15px 14px 14px; border-radius: 24px; background: #FFFFFF; box-shadow: 0 14px 36px rgba(31, 54, 110, 0.12), 0 2px 6px rgba(31, 54, 110, 0.04); border: 1px solid rgba(255, 255, 255, 0.9); }
.ov-head { display: flex; align-items: center; justify-content: space-between; padding: 0 3px 11px; }
.ov-head-left { display: flex; align-items: baseline; gap: 7px; min-width: 0; }
.ov-title { font-size: 15px; font-weight: 800; color: var(--c-text-strong); line-height: 1.4; }
.ov-sub { font-size: 11px; color: var(--c-text-weak); line-height: 1.4; }
.ov-link { display: flex; align-items: center; gap: 3px; font-size: 11.5px; font-weight: 700; color: var(--c-primary); line-height: 1.4; padding: 4px 2px 4px 6px; flex-shrink: 0; }
.ov-link-arrow { width: 5px; height: 5px; border-top: 1.6px solid var(--c-primary); border-right: 1.6px solid var(--c-primary); transform: rotate(45deg); margin-left: 1px; }
.ov-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; }
.ov-tile { position: relative; padding: 11px 12px 10px; border-radius: 17px; background: var(--tone-soft); overflow: hidden; transition: transform 0.18s ease, opacity 0.18s ease; }
.ov-tile.is-tappable { cursor: pointer; }
.ov-tile-top { display: flex; align-items: center; gap: 6px; }
.ov-icon { width: 26px; height: 26px; border-radius: 9px; background: rgba(255, 255, 255, 0.78); display: flex; align-items: center; justify-content: center; font-size: 13px; line-height: 1; flex-shrink: 0; box-shadow: 0 2px 6px rgba(31, 54, 110, 0.06); }
.ov-label { font-size: 11.5px; font-weight: 700; color: var(--c-text-sub); line-height: 1.4; white-space: nowrap; }
.ov-tile-arrow { width: 5px; height: 5px; border-top: 1.6px solid var(--tone-strong); border-right: 1.6px solid var(--tone-strong); transform: rotate(45deg); margin-left: auto; }
.ov-value-row { display: flex; align-items: baseline; gap: 3px; margin-top: 5px; }
.ov-value { font-size: 25px; font-weight: 800; color: var(--c-text-strong); line-height: 1.15; letter-spacing: -0.4px; }
.ov-unit { font-size: 10.5px; font-weight: 700; color: var(--tone-strong); line-height: 1.4; }
.ov-desc { display: block; margin-top: 3px; font-size: 10.5px; font-weight: 600; color: var(--tone-strong); opacity: 0.82; line-height: 1.45; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* ---------------- 区块标题 ---------------- */
.sec-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 22px 0 11px; }
.sec-left { display: flex; align-items: center; gap: 7px; min-width: 0; }
.sec-bar { width: 4px; height: 15px; border-radius: 4px; background: linear-gradient(180deg, #2F6BFF 0%, #0FA99A 100%); flex-shrink: 0; }
.sec-title { font-size: 17px; font-weight: 800; color: var(--c-text-strong); line-height: 1.4; letter-spacing: 0.1px; }
.sec-count { display: inline-flex; align-items: center; justify-content: center; min-width: 22px; height: 20px; padding: 0 6px; border-radius: 999px; background: #EAF1FF; color: #1F4FD8; font-size: 11px; font-weight: 800; line-height: 1; }
.sec-sub { font-size: 11px; color: var(--c-text-weak); line-height: 1.4; white-space: nowrap; }
.sec-link { display: flex; align-items: center; gap: 2px; height: 32px; padding: 0 11px; border-radius: 999px; background: #EAF1FF; color: #1F4FD8; font-size: 12px; font-weight: 800; line-height: 1; white-space: nowrap; flex-shrink: 0; }
.sec-link-plus { font-size: 14px; font-weight: 800; line-height: 1; margin-top: -1px; }

/* ---------------- 快捷入口 ---------------- */
.quick-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 9px; }
.quick-card { position: relative; display: flex; flex-direction: column; align-items: center; text-align: center; padding: 12px 4px 11px; border-radius: 19px; background: #FFFFFF; border: 1px solid rgba(226, 232, 240, 0.7); box-shadow: 0 6px 18px rgba(37, 70, 140, 0.06); transition: transform 0.18s ease, opacity 0.18s ease; cursor: pointer; overflow: hidden; }
.quick-icon { width: 42px; height: 42px; border-radius: 14px; display: flex; align-items: center; justify-content: center; background: var(--tone-soft); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.7); }
.quick-emoji { font-size: 21px; line-height: 1; }
.quick-title { margin-top: 7px; font-size: 13px; font-weight: 800; color: var(--c-text-strong); line-height: 1.35; letter-spacing: 0.1px; }
.quick-desc { margin-top: 2px; font-size: 9.5px; font-weight: 500; color: var(--c-text-weak); line-height: 1.4; white-space: nowrap; }
.quick-badge { position: absolute; top: 6px; right: 6px; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 999px; background: linear-gradient(135deg, #F97316 0%, #FB923C 100%); color: #FFFFFF; display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 800; line-height: 1; box-shadow: 0 3px 8px rgba(249, 115, 22, 0.32); }

/* ---------------- 待办 ---------------- */
.todo-card { display: flex; align-items: center; gap: 11px; margin-top: 13px; padding: 13px 13px; border-radius: 20px; border: 1px solid transparent; transition: transform 0.18s ease, opacity 0.18s ease; }
.todo-card--active { background: linear-gradient(135deg, #FFF8EC 0%, #FFF1E0 100%); border-color: rgba(249, 115, 22, 0.16); box-shadow: 0 8px 20px rgba(249, 115, 22, 0.08); cursor: pointer; }
.todo-card--clear { background: linear-gradient(135deg, #F0FBF7 0%, #E9F8F2 100%); border-color: rgba(15, 169, 154, 0.14); }
.todo-icon { width: 40px; height: 40px; border-radius: 14px; background: #FFFFFF; display: flex; align-items: center; justify-content: center; font-size: 20px; line-height: 1; flex-shrink: 0; box-shadow: 0 4px 10px rgba(31, 54, 110, 0.07); }
.todo-texts { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.todo-title { font-size: 13.5px; font-weight: 800; color: var(--c-text-strong); line-height: 1.45; }
.todo-desc { margin-top: 2px; font-size: 11px; color: var(--c-text-sub); line-height: 1.55; }
.todo-btn { display: inline-flex; align-items: center; gap: 3px; height: 34px; padding: 0 12px; border-radius: 999px; background: linear-gradient(135deg, #F97316 0%, #FB923C 100%); color: #FFFFFF; font-size: 12px; font-weight: 800; line-height: 1; white-space: nowrap; flex-shrink: 0; box-shadow: 0 6px 14px rgba(249, 115, 22, 0.26); }
.todo-btn-arrow { width: 5px; height: 5px; border-top: 1.6px solid #FFFFFF; border-right: 1.6px solid #FFFFFF; transform: rotate(45deg); margin-left: 1px; }

/* ---------------- 筛选 chips ---------------- */
.chips-scroll { width: 100%; white-space: nowrap; }
.chips-row { display: inline-flex; align-items: center; gap: 8px; padding: 2px 2px 6px; }
.fchip { display: inline-flex; align-items: center; gap: 5px; height: 36px; padding: 0 12px; border-radius: 999px; background: #FFFFFF; border: 1px solid var(--c-line); flex-shrink: 0; transition: transform 0.18s ease, background 0.2s ease, box-shadow 0.2s ease; cursor: pointer; }
.fchip-label { font-size: 12.5px; font-weight: 700; color: var(--c-text-sub); line-height: 1; white-space: nowrap; }
.fchip-count { min-width: 18px; height: 18px; padding: 0 5px; border-radius: 999px; background: #EEF2F8; color: #6B778C; font-size: 10.5px; font-weight: 800; line-height: 18px; text-align: center; }
.fchip.is-active { background: linear-gradient(135deg, #2F6BFF 0%, #4F8BFF 100%); border-color: transparent; box-shadow: 0 6px 14px rgba(47, 107, 255, 0.26); }
.fchip.is-active .fchip-label { color: #FFFFFF; font-weight: 800; }
.fchip.is-active .fchip-count { background: rgba(255, 255, 255, 0.24); color: #FFFFFF; }

/* ---------------- 空状态 ---------------- */
.empty-card { margin-top: 4px; border-radius: 24px; padding: 6px 0; background: #FFFFFF; }
.state-card { margin-top: -10px; border-radius: 24px; padding: 10px 0; background: #FFFFFF; }

/* ---------------- 活动卡片 ---------------- */
.act-list { display: flex; flex-direction: column; gap: 13px; padding-top: 3px; }
.act-card { padding: 13px 13px 13px; border-radius: 23px; background: #FFFFFF; border: 1px solid rgba(226, 232, 240, 0.7); box-shadow: 0 8px 24px rgba(37, 70, 140, 0.07), 0 1px 2px rgba(37, 70, 140, 0.03); }
.act-top { display: flex; align-items: flex-start; gap: 11px; }
.act-cover { position: relative; width: 78px; height: 78px; border-radius: 17px; flex-shrink: 0; overflow: hidden; display: flex; align-items: center; justify-content: center; box-shadow: 0 8px 16px rgba(31, 54, 110, 0.16); }
.act-cover-emoji { position: relative; z-index: 1; font-size: 32px; line-height: 1; transform: translateY(-5px); }
.act-cover-kicker { position: absolute; left: 0; right: 0; bottom: 6px; z-index: 1; text-align: center; font-size: 9px; font-weight: 800; letter-spacing: 0.6px; line-height: 1.2; opacity: 0.94; white-space: nowrap; }
.act-main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.act-tag-row { display: flex; align-items: center; flex-wrap: wrap; gap: 5px; margin-bottom: 6px; min-height: 24px; }
.mini-pill { display: inline-flex; align-items: center; height: 22px; padding: 0 8px; border-radius: 999px; font-size: 10px; font-weight: 700; line-height: 1; white-space: nowrap; }
.mini-pill--warn { background: #FFF3E3; color: #C2410C; }
.mini-pill--muted { background: #EEF1F6; color: #64748B; }
.mini-pill--soft { background: #EAF1FF; color: #1F4FD8; }
.act-title { font-size: 15.5px; font-weight: 800; color: var(--c-text-strong); line-height: 1.42; letter-spacing: 0.1px; word-break: break-all; }
.act-subtitle { display: block; margin-top: 4px; font-size: 11.5px; color: var(--c-text-weak); line-height: 1.5; }
.act-subtitle--empty { color: #A9B3C4; }
.act-meta { display: flex; flex-direction: column; gap: 5px; margin-top: 11px; padding: 9px 11px; border-radius: 13px; background: #F7F9FC; }
.act-meta-row { display: flex; align-items: flex-start; gap: 6px; }
.meta-emoji { font-size: 12px; line-height: 1.55; flex-shrink: 0; }
.meta-text { flex: 1; min-width: 0; font-size: 12px; font-weight: 500; color: var(--c-text-sub); line-height: 1.6; }
.reject-box { margin-top: 10px; padding: 10px 12px; border-radius: 14px; background: #FFF1F4; border: 1px solid rgba(225, 29, 72, 0.14); display: flex; flex-direction: column; gap: 3px; }
.reject-title { font-size: 11.5px; font-weight: 800; color: #BE123C; line-height: 1.4; }
.reject-text { font-size: 12px; color: #9F1239; line-height: 1.65; word-break: break-all; }
.hint-strip { display: flex; align-items: flex-start; gap: 6px; margin-top: 10px; padding: 9px 11px; border-radius: 13px; }
.hint-strip--warning { background: #FFF7EA; }
.hint-strip--info { background: #EAF3FF; }
.hint-strip--muted { background: #F1F4F8; }
.hint-emoji { font-size: 12px; line-height: 1.6; flex-shrink: 0; }
.hint-text { flex: 1; font-size: 11.5px; font-weight: 500; line-height: 1.65; }
.hint-strip--warning .hint-text { color: #92400E; }
.hint-strip--info .hint-text { color: #1E40AF; }
.hint-strip--muted .hint-text { color: #5B6472; }
.act-progress { margin-top: 12px; }
.prog-head { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 6px; }
.prog-label { font-size: 11.5px; font-weight: 700; color: var(--c-text-sub); line-height: 1.4; }
.prog-nums { display: flex; align-items: baseline; }
.prog-strong { font-size: 14px; font-weight: 800; color: var(--c-text-strong); line-height: 1.2; }
.prog-total { font-size: 11.5px; font-weight: 600; color: var(--c-text-weak); line-height: 1.2; }
.prog-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 6px; }
.prog-foot-text { font-size: 10.5px; font-weight: 600; color: var(--c-text-weak); line-height: 1.4; }
.prog-rate { color: #0B8276; }
.act-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; margin-top: 12px; padding-top: 11px; border-top: 1px solid rgba(230, 234, 242, 0.8); }
.act-btn { display: inline-flex; align-items: center; justify-content: center; gap: 4px; height: 38px; padding: 0 12px; border-radius: 12px; font-size: 12.5px; font-weight: 700; line-height: 1; white-space: nowrap; transition: transform 0.16s ease, opacity 0.16s ease; cursor: pointer; user-select: none; -webkit-tap-highlight-color: transparent; }
.act-btn-ico { font-size: 12px; line-height: 1; }
.act-btn--primary { color: #FFFFFF; background: linear-gradient(135deg, #2F6BFF 0%, #4F8BFF 100%); box-shadow: 0 6px 14px rgba(47, 107, 255, 0.24); }
.act-btn--accent { color: #FFFFFF; background: linear-gradient(135deg, #0FA99A 0%, #2BC7B4 100%); box-shadow: 0 6px 14px rgba(15, 169, 154, 0.22); }
.act-btn--soft { color: #1F4FD8; background: #EAF1FF; }
.act-btn--ghost { color: var(--c-text-sub); background: #FFFFFF; border: 1px solid var(--c-line); }
.act-btn--danger-soft { color: #BE123C; background: #FFE8EE; }
.act-btn-pressed { transform: scale(0.95); opacity: 0.86; }
.act-btn.is-disabled { opacity: 0.5; pointer-events: none; }
.act-btn-badge { min-width: 17px; height: 17px; padding: 0 4px; margin-left: 1px; border-radius: 999px; background: #FFFFFF; color: #1F4FD8; font-size: 10px; font-weight: 800; line-height: 17px; text-align: center; }

.foot-note { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 28px 0 8px; }
.foot-brand { font-size: 9.5px; font-weight: 800; letter-spacing: 1.8px; color: #A0ABBD; line-height: 1.5; }
.foot-slogan { margin-top: 4px; font-size: 11px; color: #A0ABBD; letter-spacing: 0.4px; line-height: 1.6; }

/* ---------------- 骨架屏 ---------------- */
.sk-wrap { margin-top: -30px; position: relative; z-index: 2; display: flex; flex-direction: column; gap: 13px; }
.sk-card { padding: 16px 14px; border-radius: 24px; background: #FFFFFF; }
.sk { border-radius: 12px; background: linear-gradient(90deg, #EDF1F7 0%, #F7F9FC 40%, #EDF1F7 80%); background-size: 220% 100%; animation: wbShimmer 1.25s ease-in-out infinite; }
.sk-title { width: 92px; height: 15px; margin-bottom: 14px; }
.sk-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; }
.sk-tile { height: 92px; border-radius: 17px; }
.sk-quick { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 9px; }
.sk-quick-item { height: 108px; border-radius: 19px; }
.sk-line { height: 13px; margin-top: 11px; }
.sk-line--short { width: 58%; }

/* ---------------- 申请信息弹层 ---------------- */
.sheet-mask { position: fixed; left: 0; right: 0; top: 0; bottom: 0; z-index: 100; background: rgba(15, 23, 42, 0.52); display: flex; align-items: flex-end; justify-content: center; animation: wbFadeIn 0.2s ease both; }
.sheet { width: 100%; max-width: 460px; background: #F5F7FB; border-radius: 28px 28px 0 0; padding: 0 18px calc(14px + env(safe-area-inset-bottom)); box-shadow: 0 -12px 40px rgba(15, 23, 42, 0.2); animation: wbSheetUp 0.3s cubic-bezier(0.22, 0.8, 0.24, 1) both; overflow: hidden; }
.sheet-handle { width: 38px; height: 4px; border-radius: 999px; background: #D5DDE8; margin: 9px auto 12px; }
.sheet-head { display: flex; align-items: center; gap: 11px; }
.sheet-cover { position: relative; width: 54px; height: 54px; border-radius: 16px; flex-shrink: 0; overflow: hidden; display: flex; align-items: center; justify-content: center; box-shadow: 0 6px 14px rgba(31, 54, 110, 0.16); }
.sheet-cover-emoji { position: relative; z-index: 1; font-size: 25px; line-height: 1; }
.sheet-head-main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.sheet-title { font-size: 15.5px; font-weight: 800; color: var(--c-text-strong); line-height: 1.4; word-break: break-all; }
.sheet-badges { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; margin-top: 5px; }
.sheet-cat { display: inline-flex; align-items: center; height: 24px; padding: 0 9px; border-radius: 999px; background: #EEF2F8; color: #5B6472; font-size: 10.5px; font-weight: 700; line-height: 1; }
.sheet-close { width: 34px; height: 34px; border-radius: 50%; background: #FFFFFF; border: 1px solid var(--c-line); display: flex; align-items: center; justify-content: center; font-size: 13px; color: var(--c-text-sub); flex-shrink: 0; align-self: flex-start; }
.sheet-scroll { height: 50vh; margin-top: 12px; }
.sheet-body { padding-bottom: 4px; }
.sheet-info { background: #FFFFFF; border-radius: 18px; padding: 4px 13px; border: 1px solid rgba(226, 232, 240, 0.7); }
.sheet-row { display: flex; align-items: flex-start; gap: 12px; padding: 9px 0; border-bottom: 1px solid rgba(230, 234, 242, 0.7); }
.sheet-row:last-child { border-bottom: 0; }
.sheet-row-label { width: 62px; flex-shrink: 0; font-size: 11.5px; font-weight: 600; color: var(--c-text-weak); line-height: 1.65; }
.sheet-row-value { flex: 1; min-width: 0; font-size: 12.5px; font-weight: 600; color: var(--c-text); line-height: 1.65; word-break: break-all; }
.sheet-reject { margin-top: 10px; }
.sheet-sec { margin-top: 14px; background: #FFFFFF; border-radius: 18px; padding: 13px 14px 12px; border: 1px solid rgba(226, 232, 240, 0.7); }
.sheet-sec-title { display: block; font-size: 13px; font-weight: 800; color: var(--c-text-strong); line-height: 1.4; margin-bottom: 7px; }
.sheet-para { display: block; font-size: 12.5px; color: var(--c-text-sub); line-height: 1.8; margin-top: 7px; word-break: break-all; }
.sheet-empty-text { font-size: 12px; color: var(--c-text-weak); line-height: 1.6; }
.sheet-li { display: flex; align-items: flex-start; gap: 7px; margin-top: 7px; }
.sheet-li-dot { width: 5px; height: 5px; border-radius: 50%; background: #2F6BFF; margin-top: 8px; flex-shrink: 0; }
.sheet-li--notice .sheet-li-dot { background: #F97316; }
.sheet-li-text { flex: 1; min-width: 0; font-size: 12.5px; color: var(--c-text-sub); line-height: 1.75; word-break: break-all; }
.sheet-body-pad { height: 6px; }
.sheet-foot { display: flex; align-items: center; gap: 9px; margin-top: 12px; }
.sheet-btn { flex: 1; height: 46px; border-radius: 15px; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 800; line-height: 1; letter-spacing: 0.2px; transition: transform 0.16s ease, opacity 0.16s ease; }
.sheet-btn--ghost { color: var(--c-text-sub); background: #FFFFFF; border: 1px solid var(--c-line); }
.sheet-btn--primary { color: #FFFFFF; background: linear-gradient(135deg, #2F6BFF 0%, #4F8BFF 100%); box-shadow: 0 8px 18px rgba(47, 107, 255, 0.26); }

@keyframes wbSpin { to { transform: rotate(360deg); } }
@keyframes wbShimmer { 0% { background-position: 120% 0; } 100% { background-position: -120% 0; } }
@keyframes wbFadeIn { from { opacity: 0; } to { opacity: 1; } }
@keyframes wbSheetUp { from { transform: translateY(48px); opacity: 0.4; } to { transform: translateY(0); opacity: 1; } }

@media (max-width: 350px) {
  .hero-greet { font-size: 22px; }
  .ov-value { font-size: 22px; }
  .quick-title { font-size: 12px; }
  .quick-desc { font-size: 9px; }
  .act-cover { width: 70px; height: 70px; border-radius: 15px; }
  .act-btn { padding: 0 10px; font-size: 12px; }
}
</style>
