<template>
  <view class="page review-page">
    <!-- 身份校验中 / 未授权时的过渡态 -->
    <view v-if="!ready" class="guard-screen">
      <view class="guard-spinner"></view>
      <text class="guard-title">正在进入院系审核台</text>
      <text class="guard-desc">正在核验院系管理员身份，请稍候…</text>
    </view>

    <template v-else>
      <!-- 顶部品牌栏 -->
      <view class="topbar">
        <view class="brand">
          <view class="brand-mark">
            <text class="brand-glyph">拾</text>
            <view class="brand-spark"></view>
          </view>
          <view class="brand-texts">
            <text class="brand-name">拾光校园</text>
            <text class="brand-en">ADMIN · REVIEW CENTER</text>
          </view>
        </view>
        <view class="topbar-date">
          <view class="topbar-date-dot"></view>
          <text>{{ todayText }}</text>
        </view>
      </view>

      <!-- 管理员身份卡 -->
      <view class="admin-hero fade-up">
        <view class="hero-grid"></view>
        <view class="hero-orb hero-orb--a"></view>
        <view class="hero-orb hero-orb--b"></view>
        <view class="hero-top">
          <view class="shield">
            <text class="shield-emoji">🛡️</text>
          </view>
          <view class="hero-top-right">
            <view class="hero-tag">
              <view class="hero-tag-dot"></view>
              <text>ADMIN ACCESS</text>
            </view>
            <view class="pending-pill" :class="{ 'is-zero': pendingCount === 0 }">
              <view class="pending-dot"></view>
              <text>{{ pendingCount > 0 ? '待审核 ' + pendingCount + ' 项' : '全部审核完毕' }}</text>
            </view>
          </view>
        </view>
        <text class="hero-eyebrow">SHIGUANG CAMPUS · QUALITY GATE</text>
        <text class="hero-title">院系管理员审核中心</text>
        <text class="hero-sub">{{ userLine }}</text>
        <view class="hero-foot">
          <view class="hero-foot-left">
            <text class="hero-foot-title">认真把关每一场校园活动</text>
            <text class="hero-foot-desc">{{ heroDesc }}</text>
          </view>
          <view class="hero-emblem">
            <view class="emblem-ring"></view>
            <text class="emblem-emoji">🎓</text>
          </view>
        </view>
      </view>

      <!-- 状态统计 2×2 -->
      <view class="stat-deck card fade-up">
        <view v-for="s in statCards" :key="s.key" class="deck-item">
          <view class="deck-icon" :style="{ backgroundColor: s.soft }">
            <text>{{ s.emoji }}</text>
          </view>
          <view class="deck-info">
            <text class="deck-num num" :style="{ color: s.color }">{{ s.value }}</text>
            <text class="deck-label">{{ s.label }}</text>
          </view>
        </view>
      </view>

      <!-- Tabs -->
      <view class="tabs fade-up">
        <view
          v-for="t in tabs"
          :key="t.key"
          class="tab"
          :class="{ 'is-active': activeTab === t.key }"
          hover-class="tab--pressed"
          :hover-stay-time="60"
          @click="switchTab(t.key)"
        >
          <text class="tab-label">{{ t.label }}</text>
          <text class="tab-count num">{{ t.count }}</text>
        </view>
      </view>

      <!-- 列表标题 -->
      <view class="list-head">
        <view class="list-head-main">
          <text class="list-title">{{ listTitle }}</text>
          <view class="list-count"><text class="num">{{ visibleItems.length }}</text></view>
        </view>
        <text class="list-head-note">{{ listNote }}</text>
      </view>

      <!-- 空状态 -->
      <view v-if="visibleItems.length === 0" class="card empty-card fade-up">
        <EmptyState
          :emoji="emptyState.emoji"
          :title="emptyState.title"
          :description="emptyState.description"
          :action-text="emptyState.actionText"
          @action="handleEmptyAction"
        />
      </view>

      <!-- 审核列表 -->
      <view v-else class="review-list">
        <view
          v-for="(item, idx) in visibleItems"
          :key="item.act.id"
          class="review-card card fade-in"
          :style="{ animationDelay: Math.min(idx, 5) * 0.05 + 's' }"
        >
          <view class="card-head">
            <view class="card-cover" :style="{ backgroundImage: coverOf(item.act).gradient }">
              <view class="cover-pattern" :class="'pattern-' + coverOf(item.act).pattern"></view>
              <text class="card-cover-emoji">{{ coverOf(item.act).emoji }}</text>
            </view>
            <view class="card-head-main">
              <view class="card-tags">
                <view class="cat-pill" :style="{ backgroundColor: catOf(item.act).soft, color: catOf(item.act).color }">
                  <text>{{ catOf(item.act).emoji }} {{ item.act.category || '未分类' }}</text>
                </view>
                <StatusBadge type="activity" :status="item.act.status" size="sm" />
                <view v-if="item.act.tag" class="tag-pill"><text>#{{ item.act.tag }}</text></view>
              </view>
              <text class="card-title">{{ item.act.title || '未命名活动' }}</text>
              <view class="card-org">
                <view class="org-avatar"><text>{{ orgChar(item.act) }}</text></view>
                <text class="org-name ellipsis">{{ item.act.organizer || '组织者暂未填写' }}</text>
              </view>
            </view>
          </view>

          <!-- 收起时展示介绍摘要 -->
          <text v-if="expandedId !== item.act.id" class="card-desc clamp-2">{{ descSummary(item.act) }}</text>

          <!-- 关键信息 -->
          <view class="meta-grid">
            <view class="meta-cell meta-cell--wide">
              <view class="meta-ico meta-ico--blue"><text>🕘</text></view>
              <view class="meta-texts">
                <text class="meta-label">活动时间</text>
                <text class="meta-value">{{ timeRangeOf(item.act) }}</text>
              </view>
            </view>
            <view class="meta-cell">
              <view class="meta-ico meta-ico--teal"><text>📍</text></view>
              <view class="meta-texts">
                <text class="meta-label">活动地点</text>
                <text class="meta-value ellipsis">{{ item.act.location || '地点待定' }}</text>
              </view>
            </view>
            <view class="meta-cell">
              <view class="meta-ico meta-ico--violet"><text>👥</text></view>
              <view class="meta-texts">
                <text class="meta-label">名额容量</text>
                <text class="meta-value">{{ item.act.capacity ? item.act.capacity + ' 人' : '未设置' }}</text>
              </view>
            </view>
            <view class="meta-cell">
              <view class="meta-ico meta-ico--orange"><text>🗂️</text></view>
              <view class="meta-texts">
                <text class="meta-label">报名审核</text>
                <text class="meta-value">{{ item.act.auditRequired ? '需组织者审核' : '报名即通过' }}</text>
              </view>
            </view>
            <view class="meta-cell">
              <view class="meta-ico meta-ico--green"><text>⏳</text></view>
              <view class="meta-texts">
                <text class="meta-label">报名截止</text>
                <text class="meta-value">{{ deadlineText(item.act) }}</text>
              </view>
            </view>
          </view>

          <!-- 审核结论 / 最新状态说明（已处理、全部活动 tab） -->
          <view v-if="activeTab !== 'pending'" class="conclusion" :class="'tone-' + item.conclusion.tone">
            <view class="conclusion-ico"><text>{{ item.conclusion.emoji }}</text></view>
            <view class="conclusion-texts">
              <text class="conclusion-title">{{ item.conclusion.title }}</text>
              <text class="conclusion-desc">{{ item.conclusion.desc }}</text>
              <view v-if="item.act.status === 'rejected'" class="reject-reason">
                <text class="reject-reason-label">驳回原因</text>
                <text class="reject-reason-text">{{ item.act.rejectReason || '组织者未填写驳回原因' }}</text>
              </view>
            </view>
          </view>

          <!-- 展开详情 -->
          <view v-if="expandedId === item.act.id" class="detail-panel fade-only">
            <view class="detail-section">
              <view class="detail-heading">
                <view class="detail-heading-bar"></view>
                <text class="detail-heading-text">活动介绍</text>
              </view>
              <view v-if="descList(item.act).length > 0" class="detail-paras">
                <text v-for="(p, pi) in descList(item.act)" :key="pi" class="detail-para">{{ p }}</text>
              </view>
              <text v-else class="detail-empty">组织者暂未填写活动介绍</text>
            </view>

            <view class="detail-section">
              <view class="detail-heading">
                <view class="detail-heading-bar detail-heading-bar--teal"></view>
                <text class="detail-heading-text">活动亮点</text>
              </view>
              <view v-if="highlightsOf(item.act).length > 0" class="detail-list">
                <view v-for="(h, hi) in highlightsOf(item.act)" :key="hi" class="detail-li">
                  <view class="detail-bullet detail-bullet--star"><text>✦</text></view>
                  <text class="detail-li-text">{{ h }}</text>
                </view>
              </view>
              <text v-else class="detail-empty">组织者暂未填写活动亮点</text>
            </view>

            <view class="detail-section">
              <view class="detail-heading">
                <view class="detail-heading-bar detail-heading-bar--orange"></view>
                <text class="detail-heading-text">参与须知</text>
              </view>
              <view v-if="noticesOf(item.act).length > 0" class="detail-list">
                <view v-for="(n, ni) in noticesOf(item.act)" :key="ni" class="detail-li">
                  <view class="detail-bullet detail-bullet--num"><text class="num">{{ ni + 1 }}</text></view>
                  <text class="detail-li-text">{{ n }}</text>
                </view>
              </view>
              <text v-else class="detail-empty">组织者暂未填写参与须知</text>
            </view>

            <view class="detail-extra">
              <view class="extra-row">
                <text class="extra-label">面向对象</text>
                <text class="extra-value">{{ item.act.targetAudience || '全体同学' }}</text>
              </view>
              <view class="extra-row">
                <text class="extra-label">联系方式</text>
                <text class="extra-value">{{ item.act.contact || '未填写' }}</text>
              </view>
              <view class="extra-row">
                <text class="extra-label">报名截止</text>
                <text class="extra-value">{{ deadlineLongOf(item.act) }}</text>
              </view>
              <view class="extra-row">
                <text class="extra-label">最近更新</text>
                <text class="extra-value">{{ updatedTextOf(item.act) }}</text>
              </view>
            </view>
          </view>

          <!-- 卡片底部操作 -->
          <view class="card-foot">
            <view class="detail-toggle" hover-class="toggle-pressed" @click="toggleExpand(item.act.id)">
              <text class="detail-toggle-text">{{ expandedId === item.act.id ? '收起详情' : '查看详情' }}</text>
              <view class="detail-chevron" :class="{ 'is-up': expandedId === item.act.id }"></view>
            </view>
            <view v-if="canReview(item.act)" class="card-actions">
              <view class="action-btn action-btn--reject" hover-class="action-btn--pressed" @click.stop="openReject(item.act)">
                <text class="action-ico">✕</text>
                <text>驳回</text>
              </view>
              <view class="action-btn action-btn--approve" hover-class="action-btn--pressed" @click.stop="confirmApprove(item.act)">
                <text class="action-ico">✓</text>
                <text>{{ reviewingId === item.act.id ? '处理中…' : '通过' }}</text>
              </view>
            </view>
            <text v-else-if="activeTab !== 'pending'" class="readonly-hint">只读查看</text>
          </view>
        </view>
      </view>

      <view class="review-footer">
        <text class="review-footer-text">拾光校园 · 院系审核台 · 守护每一份校园精彩</text>
      </view>
    </template>

    <!-- 驳回原因页内模态 -->
    <view v-if="rejectTarget" class="modal-mask" @click="closeReject">
      <view class="modal-sheet" @click.stop>
        <view class="modal-bar"></view>
        <view class="modal-head">
          <view class="modal-title-wrap">
            <view class="modal-ico"><text>✕</text></view>
            <view class="modal-titles">
              <text class="modal-title">驳回活动申请</text>
              <text class="modal-sub">请填写明确的驳回原因，帮助组织者修改后重新提交</text>
            </view>
          </view>
          <view class="modal-close" hover-class="mini-pressed" @click="closeReject"><text>×</text></view>
        </view>

        <view class="modal-target">
          <view class="modal-target-cover" :style="{ backgroundImage: rejectCover.gradient }">
            <view class="cover-pattern" :class="'pattern-' + rejectCover.pattern"></view>
            <text class="modal-target-emoji">{{ rejectCover.emoji }}</text>
          </view>
          <view class="modal-target-info">
            <text class="modal-target-title ellipsis">{{ rejectTarget.title || '未命名活动' }}</text>
            <text class="modal-target-meta ellipsis">{{ rejectTarget.organizer || '组织者暂未填写' }} · {{ rejectTarget.category || '未分类' }}</text>
          </view>
          <StatusBadge type="activity" status="pending_review" size="sm" />
        </view>

        <view class="modal-field-label">
          <text class="req-star">*</text>
          <text>驳回原因</text>
          <text class="modal-required">必填</text>
        </view>
        <view class="modal-textarea-wrap" :class="{ 'is-error': !!rejectError, 'is-focus': rejectFocused }">
          <textarea
            class="modal-textarea"
            :value="rejectReason"
            placeholder="请具体说明需要修改的内容，例如：场地与时间冲突、活动信息不完整、内容不符合校园活动规范等…"
            placeholder-class="input-placeholder"
            :maxlength="200"
            :focus="rejectFocus"
            @input="onRejectInput"
            @focus="rejectFocused = true"
            @blur="rejectFocused = false"
          />
          <view class="modal-counter">
            <text class="num">{{ rejectReason.length }}</text>
            <text>/200</text>
          </view>
        </view>
        <text v-if="rejectError" class="modal-error">{{ rejectError }}</text>

        <view class="quick-panel">
          <text class="quick-label">常用原因（点击填入，可继续编辑）</text>
          <view class="quick-chips">
            <view
              v-for="(q, qi) in QUICK_REASONS"
              :key="q.label"
              class="quick-chip"
              :class="{ 'is-picked': rejectReason === q.text }"
              hover-class="quick-chip--pressed"
              @click="pickReason(q.text)"
            >
              <text class="quick-chip-index num">{{ qi + 1 }}</text>
              <text class="quick-chip-text">{{ q.label }}</text>
            </view>
          </view>
        </view>

        <view class="modal-actions">
          <view class="modal-btn modal-btn--ghost" hover-class="modal-btn--pressed" @click="closeReject"><text>取消</text></view>
          <view class="modal-btn modal-btn--danger" hover-class="modal-btn--pressed" @click="submitReject">
            <text>{{ rejecting ? '提交中…' : '确认驳回' }}</text>
          </view>
        </view>
        <text class="modal-foot-note">驳回后活动进入「已驳回」状态，组织者可编辑后重新提交审核</text>
      </view>
    </view>

    <BottomNav v-if="ready" active="review" />
  </view>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue';
import { onLoad, onShow } from '@dcloudio/uni-app';
import { useAppStore } from '@/store/app.js';
import { formatShortDate, formatDateTime, formatDateTimeRange } from '@/utils/format.js';
import { CATEGORY_META } from '@/utils/status.js';
import BottomNav from '@/components/BottomNav.vue';
import StatusBadge from '@/components/StatusBadge.vue';
import EmptyState from '@/components/EmptyState.vue';

const store = useAppStore();
store.init();

const ready = ref(false);
const activeTab = ref('pending');
const expandedId = ref('');
const reviewingId = ref('');

const rejectTarget = ref(null);
const rejectReason = ref('');
const rejectError = ref('');
const rejectFocused = ref(false);
const rejectFocus = ref(false);
const rejecting = ref(false);

const QUICK_REASONS = [
  { label: '信息不完整', text: '活动信息不完整，请补充活动介绍、亮点与参与须知后重新提交' },
  { label: '场地时间冲突', text: '活动场地或时间安排存在冲突，请调整后重新提交' },
  { label: '内容待规范', text: '活动内容不符合校园活动规范，请修改后重新提交' },
];
const PROCESSED_STATUSES = ['approved', 'rejected', 'published', 'offline'];
const DEFAULT_COVER = {
  gradient: 'linear-gradient(135deg, #1E3A8A 0%, #2F6BFF 55%, #5EA8FF 100%)',
  emoji: '✨',
  pattern: 'glow',
};

const user = computed(() => store.currentUser);
const todayText = computed(() => formatShortDate(Date.now(), true));
const userLine = computed(() => {
  const u = user.value;
  if (!u) return '';
  return u.name + ' · ' + (u.college || u.subtitle || '院系管理员');
});

/** 管理员可见的全部活动（只读副本，按最近更新倒序） */
const allActivities = computed(() => {
  const u = store.currentUser;
  if (!u || u.role !== 'admin') return [];
  return (store.activities || []).slice().sort((a, b) => {
    const tb = new Date(b.updatedAt || b.createdAt || 0).getTime() || 0;
    const ta = new Date(a.updatedAt || a.createdAt || 0).getTime() || 0;
    return tb - ta;
  });
});

/** 待审核：按提交时间由早到晚，优先处理等待最久的申请 */
const pendingList = computed(() => allActivities.value
  .filter((a) => a.status === 'pending_review')
  .slice()
  .sort((a, b) => {
    const ta = new Date(a.updatedAt || a.createdAt || 0).getTime() || 0;
    const tb = new Date(b.updatedAt || b.createdAt || 0).getTime() || 0;
    return ta - tb;
  }));

/** 已处理：审核通过、驳回，以及通过后由组织者发布 / 下线的活动（均按最新状态展示） */
const processedList = computed(() => allActivities.value.filter((a) => PROCESSED_STATUSES.includes(a.status)));
const pendingCount = computed(() => pendingList.value.length);

const tabs = computed(() => [
  { key: 'pending', label: '待审核', count: pendingList.value.length },
  { key: 'processed', label: '已处理', count: processedList.value.length },
  { key: 'all', label: '全部活动', count: allActivities.value.length },
]);

const visibleActivities = computed(() => {
  if (activeTab.value === 'pending') return pendingList.value;
  if (activeTab.value === 'processed') return processedList.value;
  return allActivities.value;
});
const visibleItems = computed(() => visibleActivities.value.map((act) => ({ act, conclusion: buildConclusion(act) })));

const statCards = computed(() => {
  const list = allActivities.value;
  const count = (status) => list.filter((a) => a.status === status).length;
  return [
    { key: 'pending', label: '待审核', value: count('pending_review'), emoji: '⏳', soft: '#FFF1E5', color: '#B45309' },
    { key: 'approved', label: '已通过待发布', value: count('approved'), emoji: '🎉', soft: '#EAF1FF', color: '#1F4FD8' },
    { key: 'rejected', label: '已驳回', value: count('rejected'), emoji: '❗', soft: '#FFE8EE', color: '#BE123C' },
    { key: 'published', label: '已发布', value: count('published'), emoji: '📢', soft: '#E3F8F5', color: '#0B8276' },
  ];
});

const heroDesc = computed(() => {
  const n = pendingCount.value;
  if (n > 0) return '当前有 ' + n + ' 项活动申请待审核，请仔细核对活动信息与内容。';
  return '当前没有待审核申请，可查看已处理记录与全部活动状态。';
});

const listTitle = computed(() => {
  if (activeTab.value === 'pending') return '待审核申请';
  if (activeTab.value === 'processed') return '已处理申请';
  return '全部活动';
});
const listNote = computed(() => {
  if (activeTab.value === 'pending') return '按提交时间由早到晚';
  if (activeTab.value === 'processed') return '按最近更新排序';
  return '只读视图 · 按最近更新排序';
});

const emptyState = computed(() => {
  if (activeTab.value === 'pending') {
    return {
      emoji: '🛡️',
      title: '暂无待审核活动',
      description: '所有申请都已处理完毕。可切换到「已处理」或「全部活动」查看历史记录。',
      actionText: '查看已处理',
    };
  }
  if (activeTab.value === 'processed') {
    return {
      emoji: '🗂️',
      title: '暂无已处理记录',
      description: '审核通过或驳回的活动会出现在这里；组织者发布或下线后，状态也会实时更新。',
      actionText: pendingCount.value > 0 ? '去处理待审核' : '',
    };
  }
  return {
    emoji: '🌱',
    title: '暂无活动',
    description: '平台里还没有组织者提交的活动。稍后再来看看，或切换到「待审核」查看申请。',
    actionText: pendingCount.value > 0 ? '查看待审核' : '',
  };
});

const rejectCover = computed(() => coverOf(rejectTarget.value));

function buildConclusion(act) {
  const status = act ? act.status : '';
  if (status === 'approved') return { tone: 'info', emoji: '✅', title: '已通过审核 · 待发布', desc: '审核已通过，等待组织者上架发布。' };
  if (status === 'rejected') return { tone: 'danger', emoji: '❗', title: '已驳回 · 未通过审核', desc: '活动未通过审核，组织者可修改后重新提交。' };
  if (status === 'published') return { tone: 'success', emoji: '📢', title: '审核已通过 · 已发布上线', desc: '组织者已上架发布，当前学生可见并可报名。' };
  if (status === 'offline') return { tone: 'muted', emoji: '📦', title: '审核已通过 · 已下线', desc: '活动已下架，不再对学生展示。' };
  if (status === 'pending_review') return { tone: 'warning', emoji: '⏳', title: '待审核', desc: '等待管理员审核，请前往「待审核」标签处理。' };
  if (status === 'draft') return { tone: 'muted', emoji: '📝', title: '草稿 · 尚未提交审核', desc: '仅组织者可见，无需管理员处理。' };
  return { tone: 'muted', emoji: 'ℹ️', title: '状态更新', desc: '请以最新活动状态为准。' };
}

function coverOf(act) {
  const c = act && act.cover && typeof act.cover === 'object' ? act.cover : {};
  return {
    gradient: c.gradient || DEFAULT_COVER.gradient,
    emoji: c.emoji || DEFAULT_COVER.emoji,
    pattern: c.pattern || DEFAULT_COVER.pattern,
  };
}
function catOf(act) {
  return (act && CATEGORY_META[act.category]) || { emoji: '✨', color: '#2F6BFF', soft: '#EAF1FF' };
}
function orgChar(act) {
  const s = String((act && act.organizer) || '拾').trim();
  return s ? s.slice(0, 1) : '拾';
}
function normalizeList(value) {
  if (Array.isArray(value)) {
    return value.map((x) => String(x === undefined || x === null ? '' : x).trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    return value.split(String.fromCharCode(10)).map((s) => s.trim()).filter(Boolean);
  }
  return [];
}
function descList(act) {
  return normalizeList(act && act.description);
}
function highlightsOf(act) {
  return normalizeList(act && act.highlights);
}
function noticesOf(act) {
  return normalizeList(act && act.notices);
}
function descSummary(act) {
  const list = descList(act);
  if (list.length === 0) return '组织者暂未填写活动介绍，可展开详情查看亮点与须知。';
  return list.join(' ');
}
function timeRangeOf(act) {
  if (!act) return '时间待定';
  return formatDateTimeRange(act.startTime, act.endTime) || '时间待定';
}
function deadlineText(act) {
  if (!act) return '未设置';
  return formatDateTime(act.registrationDeadline, 'MM月DD日 HH:mm') || '未设置';
}
function deadlineLongOf(act) {
  if (!act) return '未设置';
  return formatDateTime(act.registrationDeadline, 'YYYY年MM月DD日 HH:mm') || '未设置';
}
function updatedTextOf(act) {
  if (!act) return '—';
  return formatDateTime(act.updatedAt || act.createdAt, 'YYYY-MM-DD HH:mm') || '—';
}

function toggleExpand(id) {
  if (!id) return;
  expandedId.value = expandedId.value === id ? '' : id;
}
function canReview(act) {
  return activeTab.value === 'pending' && !!act && act.status === 'pending_review';
}
function switchTab(key) {
  if (activeTab.value === key) return;
  activeTab.value = key;
  expandedId.value = '';
}
function handleEmptyAction() {
  if (activeTab.value === 'pending') { switchTab('processed'); return; }
  if (pendingCount.value > 0) { switchTab('pending'); return; }
  switchTab('pending');
}

function toast(title) {
  uni.showToast({ title: String(title || ''), icon: 'none', duration: 2000 });
}

/** 通过审核：uni.showModal 二次确认后调用 store.reviewActivity(id, 'approve') */
function confirmApprove(act) {
  if (!act || reviewingId.value) return;
  if (act.status !== 'pending_review') { toast('该活动当前不在待审核状态'); return; }
  uni.showModal({
    title: '通过审核',
    content: '确认通过「' + (act.title || '未命名活动') + '」的审核申请吗？通过后将进入「待发布」状态，等待组织者上架发布。',
    confirmText: '确认通过',
    cancelText: '再看看',
    confirmColor: '#2F6BFF',
    success: async (modalRes) => {
      if (!modalRes.confirm || reviewingId.value) return;
      reviewingId.value = act.id;
      let res = null;
      try {
        res = await store.reviewActivity(act.id, 'approve');
      } catch (err) {
        res = { ok: false, message: '操作失败，请稍后重试' };
      }
      reviewingId.value = '';
      if (res && res.ok) {
        if (expandedId.value === act.id) expandedId.value = '';
        toast(resultMessage(res, '已通过审核，等待组织者上架发布'));
      } else {
        toast(resultMessage(res, '操作失败，请稍后重试'));
      }
    },
  });
}

function resultMessage(res, fallback) {
  return res && res.message ? res.message : fallback;
}

/** 打开驳回原因模态 */
function openReject(act) {
  if (!act || rejecting.value) return;
  if (act.status !== 'pending_review') { toast('该活动当前不在待审核状态'); return; }
  rejectTarget.value = act;
  rejectReason.value = '';
  rejectError.value = '';
  rejectFocused.value = false;
  rejectFocus.value = false;
  nextTick(() => { rejectFocus.value = true; });
}
function closeReject() {
  if (rejecting.value) return;
  rejectTarget.value = null;
  rejectReason.value = '';
  rejectError.value = '';
  rejectFocused.value = false;
  rejectFocus.value = false;
}
function onRejectInput(e) {
  const raw = e && e.detail && e.detail.value !== undefined ? String(e.detail.value) : '';
  rejectReason.value = raw;
  if (rejectError.value) rejectError.value = '';
}
function pickReason(q) {
  rejectReason.value = q;
  rejectError.value = '';
}

/** 驳回提交：必填校验 → uni.showModal 确认 → store.reviewActivity(id, 'reject', reason) */
function submitReject() {
  if (rejecting.value || !rejectTarget.value) return;
  const reason = String(rejectReason.value || '').trim();
  if (!reason) {
    rejectError.value = '请填写驳回原因后再提交（必填）';
    toast('驳回活动时必须填写驳回原因');
    return;
  }
  const act = rejectTarget.value;
  if (act.status !== 'pending_review') {
    rejectError.value = '该活动当前不在待审核状态，请关闭弹窗后查看最新列表';
    return;
  }
  uni.showModal({
    title: '确认驳回申请',
    content: '确认驳回「' + (act.title || '未命名活动') + '」吗？驳回原因将反馈给组织者。',
    confirmText: '确认驳回',
    cancelText: '再检查一下',
    confirmColor: '#E11D48',
    success: async (modalRes) => {
      if (!modalRes.confirm) return;
      await doReject(act, reason);
    },
  });
}
async function doReject(act, reason) {
  if (rejecting.value) return;
  rejecting.value = true;
  let res = null;
  try {
    res = await store.reviewActivity(act.id, 'reject', reason);
  } catch (err) {
    res = { ok: false, message: '操作失败，请稍后重试' };
  }
  rejecting.value = false;
  if (res && res.ok) {
    if (expandedId.value === act.id) expandedId.value = '';
    rejectTarget.value = null;
    rejectReason.value = '';
    rejectError.value = '';
    rejectFocused.value = false;
    rejectFocus.value = false;
    toast(resultMessage(res, '已驳回该活动'));
  } else {
    const msg = resultMessage(res, '驳回失败，请稍后重试');
    rejectError.value = msg;
    toast(msg);
  }
}

function guard() {
  store.init();
  const u = store.currentUser;
  if (!u || u.role !== 'admin') {
    ready.value = false;
    uni.showToast({ title: '请先使用院系管理员账号登录', icon: 'none', duration: 1400 });
    uni.reLaunch({ url: '/pages/login/login' });
    return false;
  }
  return true;
}

onLoad(() => {
  if (!guard()) return;
  ready.value = true;
});

onShow(() => {
  if (!guard()) return;
  ready.value = true;
});
</script>

<style scoped>
.review-page {
  background: linear-gradient(180deg, #EEF1FF 0%, #F2F5FF 260px, #F5F7FB 420px);
}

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
  border: 3px solid #DDE4FF;
  border-top-color: #5B4BE8;
  animation: reviewSpin 0.8s linear infinite;
  margin-bottom: 14px;
}
.guard-title { font-size: 15px; font-weight: 800; color: #0F172A; }
.guard-desc { font-size: 12px; color: #8A94A6; margin-top: 5px; }
@keyframes reviewSpin { to { transform: rotate(360deg); } }

/* 顶部品牌栏 */
.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: calc(env(safe-area-inset-top) + 14px);
  margin-bottom: 12px;
}
.brand { display: flex; align-items: center; gap: 9px; min-width: 0; }
.brand-mark {
  position: relative;
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  border-radius: 12px;
  background: linear-gradient(140deg, #2F6BFF 0%, #4F8BFF 48%, #18B7A6 100%);
  box-shadow: 0 6px 14px rgba(47, 107, 255, 0.25);
  display: flex;
  align-items: center;
  justify-content: center;
}
.brand-glyph { color: #FFFFFF; font-size: 18px; font-weight: 900; line-height: 1; transform: translateY(-1px); }
.brand-spark {
  position: absolute;
  top: 5px;
  right: 5px;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: #FFE38A;
  box-shadow: 0 0 6px rgba(255, 227, 138, 0.9);
}
.brand-texts { display: flex; flex-direction: column; min-width: 0; }
.brand-name { font-size: 15px; font-weight: 800; color: var(--c-text-strong); line-height: 1.3; letter-spacing: 0.2px; }
.brand-en { font-size: 8px; font-weight: 800; letter-spacing: 1.2px; color: #8A94A6; line-height: 1.4; margin-top: 1px; }
.topbar-date {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex-shrink: 0;
  height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  background: #FFFFFF;
  border: 1px solid rgba(226, 232, 240, 0.8);
  box-shadow: var(--shadow-xs);
  font-size: 11px;
  font-weight: 600;
  color: var(--c-text-sub);
  white-space: nowrap;
}
.topbar-date-dot { width: 5px; height: 5px; border-radius: 50%; background: #0FA99A; }

/* 管理员身份卡 */
.admin-hero {
  position: relative;
  margin-top: 2px;
  padding: 18px 18px 48px;
  border-radius: 28px;
  overflow: hidden;
  color: #FFFFFF;
  background: linear-gradient(120deg, #2637B8 0%, #4A46E0 36%, #6B4CE6 60%, #0DA39A 100%);
  box-shadow: 0 18px 38px rgba(58, 70, 200, 0.28);
}
.hero-grid {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  background-image: linear-gradient(rgba(255, 255, 255, 0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.06) 1px, transparent 1px);
  background-size: 26px 26px;
  pointer-events: none;
}
.hero-orb { position: absolute; border-radius: 50%; pointer-events: none; }
.hero-orb--a {
  width: 200px;
  height: 200px;
  top: -90px;
  right: -56px;
  background: radial-gradient(circle at 42% 42%, rgba(139, 245, 230, 0.36), rgba(139, 245, 230, 0) 70%);
}
.hero-orb--b {
  width: 180px;
  height: 180px;
  bottom: -84px;
  left: -60px;
  background: radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0) 70%);
}
.hero-top { position: relative; z-index: 2; display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.shield {
  width: 52px;
  height: 52px;
  flex-shrink: 0;
  border-radius: 17px;
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.26);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2), 0 8px 18px rgba(10, 20, 80, 0.18);
}
.shield-emoji { font-size: 27px; line-height: 1; }
.hero-top-right { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; min-width: 0; }
.hero-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 22px;
  padding: 0 8px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.18);
  font-size: 8.5px;
  font-weight: 800;
  letter-spacing: 1px;
  color: rgba(255, 255, 255, 0.82);
  line-height: 1;
  white-space: nowrap;
}
.hero-tag-dot { width: 5px; height: 5px; border-radius: 50%; background: #5EEAD4; box-shadow: 0 0 8px rgba(94, 234, 212, 0.9); }
.pending-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 12px;
  border-radius: 999px;
  background: #FFFFFF;
  color: #5B3FD6;
  font-size: 12px;
  font-weight: 800;
  line-height: 1;
  white-space: nowrap;
  box-shadow: 0 8px 18px rgba(10, 20, 80, 0.2);
}
.pending-pill.is-zero { color: #0B8276; background: #E6FFFA; }
.pending-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #F97316;
  box-shadow: 0 0 0 4px rgba(249, 115, 22, 0.18);
  animation: pendingPulse 1.9s ease-in-out infinite;
}
.pending-pill.is-zero .pending-dot { background: #0FA99A; box-shadow: 0 0 0 4px rgba(15, 169, 154, 0.16); animation: none; }
@keyframes pendingPulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.55; transform: scale(0.86); }
}
.hero-eyebrow {
  display: block;
  position: relative;
  z-index: 2;
  margin-top: 16px;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 1.7px;
  color: rgba(255, 255, 255, 0.62);
  line-height: 1.4;
}
.hero-title {
  display: block;
  position: relative;
  z-index: 2;
  margin-top: 5px;
  font-size: 25px;
  font-weight: 800;
  letter-spacing: 0.3px;
  line-height: 1.35;
  color: #FFFFFF;
  text-shadow: 0 4px 14px rgba(10, 20, 80, 0.18);
}
.hero-sub { display: block; position: relative; z-index: 2; margin-top: 5px; font-size: 12px; color: rgba(255, 255, 255, 0.74); line-height: 1.5; }
.hero-foot {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.16);
}
.hero-foot-left { flex: 1; min-width: 0; }
.hero-foot-title { display: block; font-size: 13px; font-weight: 800; color: #FFFFFF; line-height: 1.45; }
.hero-foot-desc { display: block; margin-top: 3px; font-size: 10.5px; color: rgba(255, 255, 255, 0.66); line-height: 1.6; }
.hero-emblem { position: relative; width: 52px; height: 52px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; }
.emblem-ring {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.24);
  background: rgba(255, 255, 255, 0.08);
  box-shadow: inset 0 0 0 6px rgba(255, 255, 255, 0.05);
}
.emblem-emoji { position: relative; z-index: 1; font-size: 25px; line-height: 1; }

/* 状态统计卡 */
.stat-deck {
  position: relative;
  z-index: 5;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-top: -22px;
  padding: 12px;
  border-radius: 24px;
  background: #FFFFFF;
  box-shadow: 0 10px 28px rgba(41, 56, 130, 0.12);
}
.deck-item {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  padding: 9px 9px;
  border-radius: 16px;
  background: #F8FAFD;
  border: 1px solid #EEF2F9;
}
.deck-icon {
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 17px;
  line-height: 1;
}
.deck-info { flex: 1; min-width: 0; }
.deck-num { display: block; font-size: 22px; font-weight: 800; line-height: 1.15; letter-spacing: -0.3px; }
.deck-label { display: block; margin-top: 2px; font-size: 11px; font-weight: 600; color: var(--c-text-sub); line-height: 1.4; white-space: nowrap; }

/* Tabs */
.tabs {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 14px;
  padding: 4px;
  border-radius: 18px;
  background: #FFFFFF;
  border: 1px solid rgba(226, 232, 240, 0.7);
  box-shadow: var(--shadow-sm);
}
.tab {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 40px;
  border-radius: 14px;
  color: var(--c-text-sub);
  font-size: 13px;
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
  transition: transform 0.18s ease, opacity 0.18s ease, background 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
}
.tab.is-active {
  background: linear-gradient(135deg, #2F6BFF 0%, #6A5AF9 100%);
  color: #FFFFFF;
  font-weight: 800;
  box-shadow: 0 8px 16px rgba(58, 103, 255, 0.25);
}
.tab-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 19px;
  height: 19px;
  padding: 0 5px;
  border-radius: 999px;
  background: #EEF2F8;
  color: #6B7689;
  font-size: 10px;
  font-weight: 800;
  line-height: 1;
}
.tab.is-active .tab-count { background: rgba(255, 255, 255, 0.24); color: #FFFFFF; }
.tab--pressed { transform: scale(0.97); opacity: 0.9; }

/* 列表标题 */
.list-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 18px 2px 10px; }
.list-head-main { display: flex; align-items: center; gap: 7px; min-width: 0; }
.list-title { font-size: 16px; font-weight: 800; color: var(--c-text-strong); line-height: 1.4; letter-spacing: 0.1px; }
.list-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 22px;
  padding: 0 7px;
  border-radius: 999px;
  background: #EAF1FF;
  color: #1F4FD8;
  font-size: 11px;
  font-weight: 800;
  line-height: 1;
}
.list-head-note { flex-shrink: 0; font-size: 10.5px; color: var(--c-text-weak); white-space: nowrap; line-height: 1.5; }

.empty-card { overflow: hidden; margin-top: 2px; }

/* 审核卡片 */
.review-card { padding: 16px; border-radius: 24px; margin-bottom: 12px; overflow: hidden; }
.card-head { display: flex; align-items: flex-start; gap: 11px; }
.card-cover {
  position: relative;
  width: 56px;
  height: 56px;
  flex-shrink: 0;
  border-radius: 16px;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 6px 14px rgba(31, 54, 110, 0.16);
}
.card-cover-emoji { position: relative; z-index: 1; font-size: 26px; line-height: 1; }
.card-head-main { flex: 1; min-width: 0; }
.card-tags { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-bottom: 6px; }
.cat-pill { display: inline-flex; align-items: center; height: 22px; padding: 0 8px; border-radius: 7px; font-size: 11px; font-weight: 700; line-height: 1; white-space: nowrap; }
.tag-pill { display: inline-flex; align-items: center; height: 22px; padding: 0 8px; border-radius: 7px; font-size: 10.5px; font-weight: 700; line-height: 1; background: #F3F5FA; color: #5B6472; white-space: nowrap; }
.card-title { display: block; font-size: 17px; font-weight: 800; line-height: 1.42; color: var(--c-text-strong); letter-spacing: 0.1px; word-break: break-all; }
.card-org { display: flex; align-items: center; gap: 6px; margin-top: 6px; min-width: 0; }
.org-avatar {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  border-radius: 7px;
  background: linear-gradient(135deg, #EAF1FF 0%, #E3F8F5 100%);
  color: #1F4FD8;
  font-size: 10.5px;
  font-weight: 800;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}
.org-name { flex: 1; min-width: 0; font-size: 11.5px; color: var(--c-text-sub); line-height: 1.5; }

.card-desc { display: -webkit-box; margin-top: 11px; font-size: 12.5px; line-height: 1.75; color: var(--c-text-sub); word-break: break-all; }

.meta-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-top: 12px; }
.meta-cell {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
  padding: 9px 10px;
  border-radius: 13px;
  background: #F7F9FD;
  border: 1px solid #EEF2F9;
}
.meta-cell--wide { grid-column: span 2; align-items: center; }
.meta-ico { width: 26px; height: 26px; flex-shrink: 0; border-radius: 9px; display: flex; align-items: center; justify-content: center; font-size: 13px; line-height: 1; }
.meta-ico--blue { background: #EAF1FF; }
.meta-ico--teal { background: #E3F8F5; }
.meta-ico--violet { background: #F0ECFF; }
.meta-ico--orange { background: #FFF1E5; }
.meta-ico--green { background: #E8F7EE; }
.meta-texts { flex: 1; min-width: 0; }
.meta-label { display: block; font-size: 9.5px; font-weight: 600; color: var(--c-text-weak); line-height: 1.4; letter-spacing: 0.2px; }
.meta-value { display: block; margin-top: 1px; font-size: 12px; font-weight: 700; color: var(--c-text); line-height: 1.45; word-break: break-all; }

/* 审核结论 */
.conclusion {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 11px;
  padding: 10px 11px;
  border-radius: 14px;
  background: var(--tone-soft, #EEF1F6);
  border: 1px solid rgba(15, 23, 42, 0.035);
}
.conclusion-ico {
  width: 24px;
  height: 24px;
  flex-shrink: 0;
  border-radius: 9px;
  background: rgba(255, 255, 255, 0.75);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  line-height: 1;
}
.conclusion-texts { flex: 1; min-width: 0; }
.conclusion-title { display: block; font-size: 12.5px; font-weight: 800; line-height: 1.5; color: var(--tone-strong, #5B6472); }
.conclusion-desc { display: block; margin-top: 1px; font-size: 11px; line-height: 1.6; color: var(--c-text-sub); }
.reject-reason { margin-top: 7px; padding: 8px 10px; border-radius: 10px; background: rgba(255, 255, 255, 0.74); border: 1px dashed rgba(225, 29, 72, 0.22); }
.reject-reason-label { display: block; margin-bottom: 2px; font-size: 9.5px; font-weight: 800; letter-spacing: 0.5px; color: #BE123C; line-height: 1.4; }
.reject-reason-text { display: block; font-size: 12px; font-weight: 600; color: #9F1239; line-height: 1.65; word-break: break-all; }

/* 展开详情 */
.detail-panel {
  margin-top: 12px;
  padding: 14px;
  border-radius: 18px;
  background: linear-gradient(180deg, #F8FAFF 0%, #F5F8FD 100%);
  border: 1px solid #EAF0FA;
}
.detail-section { margin-bottom: 12px; }
.detail-heading { display: flex; align-items: center; gap: 6px; margin-bottom: 6px; }
.detail-heading-bar { width: 3px; height: 12px; flex-shrink: 0; border-radius: 3px; background: #2F6BFF; }
.detail-heading-bar--teal { background: #0FA99A; }
.detail-heading-bar--orange { background: #F97316; }
.detail-heading-text { font-size: 12.5px; font-weight: 800; color: var(--c-text-strong); line-height: 1.5; }
.detail-paras { display: block; }
.detail-para { display: block; margin-bottom: 6px; font-size: 12.5px; line-height: 1.8; color: var(--c-text-sub); word-break: break-all; }
.detail-para:last-child { margin-bottom: 0; }
.detail-empty { display: block; font-size: 12px; color: var(--c-text-weak); line-height: 1.6; }
.detail-list { display: block; }
.detail-li { display: flex; align-items: flex-start; gap: 7px; margin-bottom: 6px; }
.detail-li:last-child { margin-bottom: 0; }
.detail-bullet { width: 18px; height: 18px; flex-shrink: 0; margin-top: 1px; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 800; line-height: 1; }
.detail-bullet--star { background: #E3F8F5; color: #0B8276; }
.detail-bullet--num { background: #EAF1FF; color: #1F4FD8; font-size: 9.5px; }
.detail-li-text { flex: 1; min-width: 0; font-size: 12.5px; line-height: 1.75; color: var(--c-text-sub); word-break: break-all; }
.detail-extra { margin-top: 2px; padding: 10px 12px; border-radius: 13px; background: #FFFFFF; border: 1px solid #EAF0FA; }
.extra-row { display: flex; align-items: flex-start; gap: 10px; padding: 4px 0; }
.extra-label { flex-shrink: 0; width: 56px; font-size: 10.5px; color: var(--c-text-weak); line-height: 1.65; }
.extra-value { flex: 1; min-width: 0; font-size: 11.5px; font-weight: 600; color: var(--c-text); line-height: 1.65; word-break: break-all; }

/* 卡片底部 */
.card-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 12px; padding-top: 11px; border-top: 1px solid #F0F3F8; }
.detail-toggle { display: inline-flex; align-items: center; gap: 5px; height: 36px; padding: 0 4px; flex-shrink: 0; color: var(--c-primary-dark); }
.detail-toggle-text { font-size: 12.5px; font-weight: 700; line-height: 1; }
.detail-chevron { width: 6px; height: 6px; margin-top: -3px; border-right: 1.7px solid currentColor; border-bottom: 1.7px solid currentColor; transform: rotate(45deg); transition: transform 0.22s ease, margin-top 0.22s ease; }
.detail-chevron.is-up { transform: rotate(-135deg); margin-top: 2px; }
.toggle-pressed { opacity: 0.6; }
.card-actions { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
.action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 38px;
  padding: 0 16px;
  border-radius: 12px;
  font-size: 13px;
  font-weight: 800;
  line-height: 1;
  white-space: nowrap;
  transition: transform 0.18s ease, opacity 0.18s ease, box-shadow 0.2s ease;
}
.action-btn--reject { background: #FFF1F3; color: #BE123C; border: 1px solid #FFD5DD; }
.action-btn--approve { padding: 0 22px; background: linear-gradient(135deg, #2F6BFF 0%, #4F8BFF 100%); color: #FFFFFF; box-shadow: 0 8px 16px rgba(47, 107, 255, 0.25); }
.action-btn--pressed { transform: scale(0.96); opacity: 0.9; }
.action-ico { font-size: 12px; font-weight: 800; line-height: 1; }
.readonly-hint { flex-shrink: 0; padding-right: 2px; font-size: 10.5px; color: var(--c-text-weak); line-height: 1.4; }

.review-footer { padding: 10px 0 6px; text-align: center; }
.review-footer-text { font-size: 10.5px; letter-spacing: 0.5px; color: #A3ADBD; }

/* 驳回原因模态 */
.modal-mask {
  position: fixed;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 200;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: rgba(15, 23, 42, 0.58);
  animation: maskFade 0.2s ease both;
}
.modal-sheet {
  position: relative;
  width: 100%;
  max-width: 460px;
  max-height: 92vh;
  overflow-y: auto;
  padding: 10px 20px calc(18px + env(safe-area-inset-bottom));
  border-radius: 28px 28px 0 0;
  background: #FFFFFF;
  box-shadow: 0 -18px 50px rgba(15, 23, 42, 0.25);
  animation: sheetUp 0.28s cubic-bezier(0.22, 0.8, 0.24, 1) both;
}
.modal-bar { width: 38px; height: 4px; margin: 0 auto 14px; border-radius: 999px; background: #E2E8F0; }
.modal-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.modal-title-wrap { display: flex; align-items: flex-start; gap: 10px; flex: 1; min-width: 0; }
.modal-ico {
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  border-radius: 13px;
  background: linear-gradient(135deg, #FFE8EE 0%, #FFF1E5 100%);
  color: #E11D48;
  font-size: 16px;
  font-weight: 800;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}
.modal-titles { flex: 1; min-width: 0; }
.modal-title { display: block; font-size: 19px; font-weight: 800; color: var(--c-text-strong); line-height: 1.35; letter-spacing: 0.1px; }
.modal-sub { display: block; margin-top: 3px; font-size: 11.5px; color: var(--c-text-weak); line-height: 1.55; }
.modal-close {
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  margin-top: -2px;
  border-radius: 50%;
  background: #F3F5FA;
  color: #748095;
  font-size: 19px;
  font-weight: 500;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}
.mini-pressed { transform: scale(0.9); opacity: 0.8; }

.modal-target {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 14px;
  padding: 10px 12px;
  border-radius: 16px;
  background: #F8FAFD;
  border: 1px solid #EEF2F9;
}
.modal-target-cover { position: relative; width: 40px; height: 40px; flex-shrink: 0; border-radius: 12px; overflow: hidden; display: flex; align-items: center; justify-content: center; }
.modal-target-emoji { position: relative; z-index: 1; font-size: 19px; line-height: 1; }
.modal-target-info { flex: 1; min-width: 0; }
.modal-target-title { display: block; font-size: 13.5px; font-weight: 800; color: var(--c-text-strong); line-height: 1.45; }
.modal-target-meta { display: block; margin-top: 2px; font-size: 10.5px; color: var(--c-text-weak); line-height: 1.5; }

.modal-field-label { display: flex; align-items: center; gap: 4px; margin-top: 16px; margin-bottom: 8px; font-size: 13px; font-weight: 800; color: var(--c-text-strong); line-height: 1.4; }
.req-star { color: #E11D48; font-size: 14px; line-height: 1; }
.modal-required { margin-left: auto; height: 20px; padding: 0 7px; border-radius: 6px; background: #FFF1F3; color: #BE123C; font-size: 9.5px; font-weight: 800; line-height: 20px; letter-spacing: 0.3px; }
.modal-textarea-wrap {
  position: relative;
  border-radius: 16px;
  background: #F7F9FD;
  border: 1.5px solid #E8EEF8;
  transition: border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;
}
.modal-textarea-wrap.is-focus { background: #FFFFFF; border-color: #2F6BFF; box-shadow: 0 0 0 4px rgba(47, 107, 255, 0.1); }
.modal-textarea-wrap.is-error { background: #FFF8F9; border-color: #FB7185; }
.modal-textarea { display: block; width: 100%; height: 112px; padding: 11px 12px 26px; font-size: 13.5px; line-height: 1.7; color: var(--c-text); background: transparent; box-sizing: border-box; }
.modal-counter { position: absolute; right: 12px; bottom: 8px; display: flex; align-items: baseline; gap: 1px; font-size: 9.5px; color: #A3ADBD; line-height: 1; }
.modal-error { display: block; margin-top: 6px; font-size: 11.5px; font-weight: 600; color: #BE123C; line-height: 1.5; }

.quick-panel { margin-top: 12px; }
.quick-label { display: block; margin-bottom: 7px; font-size: 10.5px; color: var(--c-text-weak); line-height: 1.5; }
.quick-chips { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.quick-chip { display: inline-flex; align-items: center; gap: 4px; height: 30px; padding: 0 10px 0 7px; border-radius: 999px; background: #F8FAFD; border: 1px solid #EAF0FA; transition: border-color 0.2s ease, background 0.2s ease, transform 0.18s ease; }
.quick-chip.is-picked { background: #F1F6FF; border-color: #9FBFFF; }
.quick-chip-index { width: 15px; height: 15px; flex-shrink: 0; border-radius: 50%; background: #EAF1FF; color: #1F4FD8; font-size: 9px; font-weight: 800; line-height: 15px; text-align: center; }
.quick-chip-text { font-size: 11px; font-weight: 600; line-height: 1; color: var(--c-text-sub); white-space: nowrap; }
.quick-chip--pressed { transform: scale(0.96); opacity: 0.86; }

.modal-actions { display: flex; gap: 10px; margin-top: 16px; }
.modal-btn {
  flex: 1;
  height: 48px;
  border-radius: 15px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 800;
  line-height: 1;
  white-space: nowrap;
  transition: transform 0.18s ease, opacity 0.18s ease, box-shadow 0.2s ease;
}
.modal-btn--ghost { flex: 0.82; background: #F3F6FB; color: var(--c-text-sub); }
.modal-btn--danger { background: linear-gradient(135deg, #E11D48 0%, #FB5677 100%); color: #FFFFFF; box-shadow: 0 10px 22px rgba(225, 29, 72, 0.25); }
.modal-btn--pressed { transform: scale(0.97); opacity: 0.9; }
.modal-foot-note { display: block; margin-top: 10px; text-align: center; font-size: 10px; line-height: 1.5; color: #A3ADBD; }

@keyframes maskFade { from { opacity: 0; } to { opacity: 1; } }
@keyframes sheetUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }

@media (max-width: 345px) {
  .deck-item { gap: 6px; padding: 8px 7px; }
  .deck-icon { width: 30px; height: 30px; font-size: 15px; }
  .deck-num { font-size: 20px; }
  .deck-label { font-size: 10px; }
  .hero-title { font-size: 22px; }
  .action-btn { padding: 0 13px; }
  .action-btn--approve { padding: 0 18px; }
}
</style>
