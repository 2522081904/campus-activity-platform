<template>
  <view class="page audit-page" :class="{ 'has-batch': showBatchBar }">
    <!-- 身份校验中 -->
    <view v-if="!authorized" class="guard-wrap">
      <view class="guard-card">
        <view v-if="!denied" class="guard-spinner"></view>
        <text v-else class="guard-emoji">🔐</text>
        <text class="guard-title">{{ denied ? '仅组织者可以审核报名' : '正在确认组织者身份…' }}</text>
        <text class="guard-desc">{{ denied ? '即将为你跳转到登录页，请选择「组织者」演示身份。' : '请稍候，报名名单马上呈现' }}</text>
        <view v-if="denied" class="btn btn-primary btn-sm guard-btn" hover-class="btn-pressed" @click="goLoginNow">去登录页</view>
      </view>
    </view>

    <template v-else>
      <AppHeader title="报名审核" eyebrow="ORGANIZER STUDIO" subtitle="及时回应每一份期待，让审核清晰高效" show-back />

      <!-- 骨架屏 -->
      <view v-if="loading" class="sk-wrap">
        <view class="sk sk-chips"></view>
        <view class="sk-card card">
          <view class="sk-row"><view class="sk sk-thumb"></view><view class="sk-lines"><view class="sk sk-line sk-line--long"></view><view class="sk sk-line sk-line--short"></view></view></view>
          <view class="sk sk-bar"></view>
        </view>
        <view class="sk-card card"><view class="sk sk-stats"></view></view>
        <view class="sk-card card"><view class="sk sk-person"></view><view class="sk sk-person"></view></view>
      </view>

      <!-- 加载失败 -->
      <view v-else-if="loadError" class="card state-card fade-in">
        <EmptyState emoji="🛠️" title="报名名单加载失败" description="本地数据读取出了一点小问题，请点击下方按钮重试。" action-text="重新加载" @action="retryLoad" />
      </view>

      <!-- 没有任何有报名的活动 -->
      <view v-else-if="activityOptions.length === 0" class="card state-card fade-in">
        <EmptyState emoji="📭" title="还没有可审核的活动" description="你名下的活动还没有同学报名。先去工作台看看活动状态，或发布新活动吸引同学参与吧。" action-text="返回工作台" @action="goWorkbench" />
      </view>

      <template v-else>
        <!-- 活动切换 -->
        <view class="switch-head">
          <view class="sh-left"><view class="sh-bar"></view><text class="sh-title">选择活动</text></view>
          <text class="sh-hint">共 {{ activityOptions.length }} 场有报名</text>
        </view>
        <scroll-view scroll-x class="act-scroll" :show-scrollbar="false">
          <view class="act-chips">
            <view v-for="a in activityOptions" :key="a.id" class="a-chip" :class="{ 'is-active': a.id === selectedId }" hover-class="tap-pressed" @click="selectActivity(a.id)">
              <view v-if="a._pending > 0" class="a-chip-dot"></view>
              <text class="a-chip-name">{{ a.title || '未命名活动' }}</text>
              <text class="a-chip-count num">{{ a._total }}</text>
            </view>
          </view>
        </scroll-view>

        <template v-if="selectedActivity">
          <!-- 活动摘要 -->
          <view class="sum-card card fade-up">
            <view class="sum-top">
              <view class="sum-cover" :style="{ background: selectedActivity.cover.gradient, color: selectedActivity.cover.accent }">
                <view class="cover-pattern" :class="'pattern-' + (selectedActivity.cover.pattern || 'glow')"></view>
                <text class="sum-emoji">{{ selectedActivity.cover.emoji || '✨' }}</text>
              </view>
              <view class="sum-main">
                <view class="sum-title-row">
                  <text class="sum-title clamp-2">{{ selectedActivity.title || '未命名活动' }}</text>
                  <StatusBadge type="activity" :status="selectedActivity.status" />
                </view>
                <view class="sum-meta"><text class="sum-meta-ico">🗓</text><text class="sum-meta-text">{{ sumTimeText }}</text></view>
                <view class="sum-meta"><text class="sum-meta-ico">📍</text><text class="sum-meta-text ellipsis">{{ selectedActivity.location || '地点待定' }}</text></view>
              </view>
            </view>
            <view class="sum-progress">
              <view class="sum-prog-head">
                <text class="sum-prog-label">名额进度</text>
                <text class="sum-prog-num"><text class="sum-prog-strong num">{{ stats.totalValid }}</text> / {{ stats.capacity }} 人 · 剩余 {{ sumRemain }} 个名额</text>
              </view>
              <ProgressBar :value="sumFillPercent" :tone="sumBarTone" :height="8" />
            </view>
            <view class="sum-foot">
              <view class="sum-pending" :class="{ 'has-pending': stats.pending > 0 }">
                <view v-if="stats.pending > 0" class="sum-pending-dot"></view>
                <text class="sum-pending-text">{{ stats.pending > 0 ? '待审核 ' + stats.pending + ' 条' : '暂无待审核报名' }}</text>
              </view>
              <view class="sum-checkin" hover-class="tap-pressed" @click="goCheckin">
                <text class="sum-checkin-ico">📍</text>
                <text>去签到核验</text>
                <view class="sum-checkin-arrow"></view>
              </view>
            </view>
          </view>

          <!-- 统计小卡 -->
          <view class="stats-card card fade-up">
            <view v-for="c in statCells" :key="c.key" class="stat-cell" :class="['sc--' + c.tone, { 'is-active': activeTab === c.tab }]" hover-class="stat-cell--pressed" @click="activeTab = c.tab">
              <text class="stat-num num">{{ c.value }}</text>
              <text class="stat-label">{{ c.label }}</text>
              <text v-if="c.sub" class="stat-sub">{{ c.sub }}</text>
            </view>
          </view>

          <!-- 筛选 tabs -->
          <view class="tabs-card">
            <scroll-view scroll-x class="tabs-scroll" :show-scrollbar="false">
              <view class="tabs-row">
                <view v-for="t in tabItems" :key="t.key" class="tab-item" :class="{ 'is-active': activeTab === t.key }" hover-class="tap-pressed" @click="activeTab = t.key">
                  <view class="tab-top"><text class="tab-label">{{ t.label }}</text><text class="tab-count num">{{ t.count }}</text></view>
                  <view class="tab-underline"></view>
                </view>
              </view>
            </scroll-view>
          </view>

          <!-- 搜索 -->
          <view class="search-box">
            <text class="search-ico">🔍</text>
            <input class="search-input" v-model="keyword" placeholder="搜索姓名 / 学号 / 学院 / 班级 / 手机号" placeholder-class="input-placeholder" confirm-type="search" maxlength="30" />
            <view v-if="keyword" class="search-clear" hover-class="tap-pressed" @click="keyword = ''"><text>✕</text></view>
          </view>

          <!-- 列表 -->
          <view v-if="tabRegs.length === 0" class="card empty-card fade-in">
            <EmptyState :emoji="emptyInfo.emoji" :title="emptyInfo.title" :description="emptyInfo.desc" :action-text="emptyInfo.action" @action="handleEmptyAction" />
          </view>
          <view v-else class="reg-list">
            <view v-for="(r, idx) in tabRegs" :key="r.id" class="reg-card card fade-up" :class="{ 'is-selected': isSelected(r.id), 'is-pending': r.status === 'pending' }" :style="{ animationDelay: Math.min(idx, 6) * 40 + 'ms' }">
              <view class="reg-head">
                <view v-if="showCheck" class="check-hit" @click.stop="toggleSelect(r.id)">
                  <view class="check" :class="{ 'is-checked': isSelected(r.id) }"><text v-if="isSelected(r.id)" class="check-mark">✓</text></view>
                </view>
                <view class="reg-avatar" :class="'av--' + avatarTone(r)"><text class="reg-avatar-char">{{ avatarChar(r) }}</text></view>
                <view class="reg-main">
                  <view class="reg-name-row">
                    <text class="reg-name">{{ r.name }}</text>
                    <StatusBadge :status="r.status" />
                  </view>
                  <text class="reg-sub">{{ r.college }} · {{ r.majorClass }}</text>
                </view>
              </view>

              <view class="info-grid">
                <view class="info-cell">
                  <text class="info-label">学号</text>
                  <text class="info-value num">{{ r.studentId }}</text>
                </view>
                <view class="info-cell">
                  <text class="info-label">手机号</text>
                  <view class="phone-line">
                    <text class="info-value num">{{ r.phone }}</text>
                    <text class="copy-btn" hover-class="tap-pressed" @click.stop="copyPhone(r.phone)">复制</text>
                  </view>
                </view>
                <view class="info-cell info-cell--wide">
                  <text class="info-label">报名时间</text>
                  <view class="time-line">
                    <text class="info-value num">{{ formatDateTime(r.createdAt, 'YYYY-MM-DD HH:mm') }}</text>
                    <text class="time-ago">· {{ timeAgo(r.createdAt) }}</text>
                  </view>
                </view>
              </view>

              <view v-if="r.remark" class="reg-remark">
                <view class="remark-ico"><text>💬</text></view>
                <view class="remark-body"><text class="remark-label">报名留言</text><text class="remark-text">{{ r.remark }}</text></view>
              </view>

              <view v-if="r.status !== 'pending' && reviewText(r)" class="reg-review" :class="'rv--' + r.status">
                <text class="reg-review-text">{{ reviewText(r) }}</text>
              </view>

              <view v-if="showCheck && r.status === 'pending'" class="reg-actions">
                <view class="reg-btn reg-btn--reject" :class="{ 'is-disabled': busyId === r.id }" hover-class="reg-btn--pressed" @click.stop="handleSingleReject(r)"><text>驳回</text></view>
                <view class="reg-btn reg-btn--approve" :class="{ 'is-disabled': busyId === r.id }" hover-class="reg-btn--pressed" @click.stop="handleApprove(r)">
                  <text class="reg-btn-ico">✓</text><text>{{ busyId === r.id ? '处理中…' : '通过审核' }}</text>
                </view>
              </view>
            </view>
          </view>

          <view class="foot-note">
            <text class="foot-brand">SHIGUANG CAMPUS · ORGANIZER</text>
            <text class="foot-slogan">每一次认真审核，都是对同学期待的回应</text>
          </view>
        </template>

        <view v-else class="card state-card fade-in">
          <EmptyState emoji="🗂️" title="请选择一场活动" description="从上方选择活动后查看报名名单。" action-text="返回工作台" @action="goWorkbench" />
        </view>
      </template>

      <!-- 底部批量操作条（待审核 tab） -->
      <view v-if="showBatchBar" class="batch-bar">
        <view class="bb-inner">
          <view class="bb-all" hover-class="tap-pressed" @click="toggleSelectAll">
            <view class="check" :class="{ 'is-checked': allSelected }"><text v-if="allSelected" class="check-mark">✓</text><view v-else-if="selectedCount > 0" class="check-dash"></view></view>
            <text class="bb-all-label">全选<text v-if="selectedCount > 0" class="bb-sel num">（{{ selectedCount }}）</text></text>
          </view>
          <view class="bb-btn bb-btn--reject" :class="{ 'is-disabled': selectedCount === 0 || !!batchBusy }" hover-class="bb-btn--pressed" @click="handleBatchReject"><text>{{ batchBusy === 'reject' ? '处理中…' : '批量驳回' }}</text></view>
          <view class="bb-btn bb-btn--approve" :class="{ 'is-disabled': selectedCount === 0 || !!batchBusy }" hover-class="bb-btn--pressed" @click="handleBatchApprove"><text>{{ batchBusy === 'approve' ? '处理中…' : '批量通过' }}</text></view>
        </view>
      </view>
    </template>

    <!-- 驳回原因弹层 -->
    <view v-if="rejectIds.length > 0" class="modal-mask" @click="closeReject">
      <view class="reject-modal" @click.stop>
        <view class="rm-head">
          <view class="rm-icon"><text>🙁</text></view>
          <view class="rm-titles">
            <text class="rm-title">{{ rejectIds.length > 1 ? '驳回 ' + rejectIds.length + ' 条报名' : '驳回报名申请' }}</text>
            <text class="rm-sub">{{ rejectSubtitle }}</text>
          </view>
          <view class="rm-close" hover-class="tap-pressed" @click="closeReject"><text>✕</text></view>
        </view>
        <view class="rm-quick">
          <text class="rm-quick-label">快捷原因</text>
          <view class="rm-quick-chips">
            <view v-for="q in QUICK_REASONS" :key="q" class="quick-chip" :class="{ 'is-active': rejectReason === q }" hover-class="tap-pressed" @click="pickReason(q)"><text>{{ q }}</text></view>
          </view>
        </view>
        <view class="rm-field">
          <textarea class="form-textarea rm-textarea" :class="{ 'is-error': rejectError }" v-model="rejectReason" placeholder="请填写驳回原因（必填），同学将在「我的报名」中看到" placeholder-class="input-placeholder" maxlength="100" @input="onReasonInput" />
          <view class="rm-meta">
            <text v-if="rejectError" class="rm-error">⚠️ {{ rejectError }}</text>
            <text v-else class="rm-hint">驳回后将释放名额，同学可修改后重新报名</text>
            <text class="rm-count num">{{ rejectReason.length }}/100</text>
          </view>
        </view>
        <view class="rm-actions">
          <view class="rm-btn rm-btn--cancel" :class="{ 'is-disabled': rejectBusy }" hover-class="rm-btn--pressed" @click="closeReject"><text>取消</text></view>
          <view class="rm-btn rm-btn--reject" :class="{ 'is-disabled': rejectBusy }" hover-class="rm-btn--pressed" @click="confirmReject"><text>{{ rejectBusy ? '处理中…' : (rejectIds.length > 1 ? '确认批量驳回' : '确认驳回') }}</text></view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, watch } from 'vue';
import { onLoad, onShow, onUnload } from '@dcloudio/uni-app';
import { useAppStore } from '@/store/app.js';
import AppHeader from '@/components/AppHeader.vue';
import StatusBadge from '@/components/StatusBadge.vue';
import ProgressBar from '@/components/ProgressBar.vue';
import EmptyState from '@/components/EmptyState.vue';
import { formatActivityTime, formatDateTime, timeAgo } from '@/utils/format.js';

const store = useAppStore();
const LOGIN_URL = '/pages/login/login';
const WORKBENCH_URL = '/pages/organizer/workbench/workbench';
const FALLBACK_COVER = {
  gradient: 'linear-gradient(135deg, #1E3A8A 0%, #2F6BFF 55%, #5EA8FF 100%)',
  accent: '#BBD8FF', emoji: '✨', kicker: 'SHIGUANG CAMPUS · 校园活动', pattern: 'glow',
};

const QUICK_REASONS = ['报名信息不完整或无法核实', '暂不符合本次活动的参与条件', '活动名额有限，本次未能安排', '活动时间或安排有调整'];

const TABS = [
  { key: 'pending', label: '待审核', match: (r) => r.status === 'pending' },
  { key: 'approved', label: '已通过', match: (r) => r.status === 'approved' || r.status === 'checked_in' },
  { key: 'checked_in', label: '已签到', match: (r) => r.status === 'checked_in' },
  { key: 'rejected', label: '已驳回', match: (r) => r.status === 'rejected' },
  { key: 'cancelled', label: '已取消', match: (r) => r.status === 'cancelled' },
  { key: 'all', label: '全部', match: () => true },
];

// ---------------------------------------------------------------- 基础状态
const authorized = ref(false);
const denied = ref(false);
const loading = ref(true);
const loadedOnce = ref(false);
const loadError = ref(false);
const selectedId = ref('');
const activeTab = ref('pending');
const keyword = ref('');
const selectedIds = ref([]);
const busyId = ref('');
const batchBusy = ref('');
const rejectIds = ref([]);
const rejectReason = ref('');
const rejectError = ref('');
const rejectBusy = ref(false);

let requestedId = '';
let initialized = false;
let guardTimer = null;
let loadTimer = null;

// ---------------------------------------------------------------- 活动数据（全部由 store 派生）
const activityOptions = computed(() => {
  const regs = store.registrations || [];
  const counts = {};
  regs.forEach((r) => {
    const c = counts[r.activityId] || (counts[r.activityId] = { total: 0, pending: 0 });
    c.total += 1;
    if (r.status === 'pending') c.pending += 1;
  });
  return store.getOrganizerActivities()
    .filter((a) => ((counts[a.id] && counts[a.id].total) || 0) > 0 || a.id === selectedId.value)
    .map((a) => {
      const c = counts[a.id] || { total: 0, pending: 0 };
      const cover = a.cover && a.cover.gradient ? a.cover : FALLBACK_COVER;
      return { ...a, cover, _total: c.total, _pending: c.pending };
    });
});

const selectedActivity = computed(() => activityOptions.value.find((a) => a.id === selectedId.value) || null);
const allRegs = computed(() => (selectedId.value ? store.registrationsForActivity(selectedId.value) : []));
const stats = computed(() => store.statsForActivity(selectedId.value));

const sumFillPercent = computed(() => {
  const cap = stats.value.capacity || 0;
  return cap > 0 ? Math.min(100, Math.round((stats.value.totalValid / cap) * 100)) : 0;
});
const sumBarTone = computed(() => {
  const cap = stats.value.capacity || 0;
  const valid = stats.value.totalValid || 0;
  if (cap > 0 && valid >= cap) return 'danger';
  if (cap > 0 && cap - valid <= Math.max(3, Math.ceil(cap * 0.1))) return 'warning';
  return 'primary';
});
const sumRemain = computed(() => Math.max(0, (stats.value.capacity || 0) - (stats.value.totalValid || 0)));
const sumTimeText = computed(() => {
  const a = selectedActivity.value;
  if (!a) return '';
  return formatActivityTime(a.startTime, a.endTime) || '活动时间待定';
});

const statCells = computed(() => {
  const s = stats.value;
  return [
    { key: 'total', label: '全部报名', value: allRegs.value.length, tone: 'navy', tab: 'all', sub: '' },
    { key: 'pending', label: '待审核', value: s.pending, tone: 'warning', tab: 'pending', sub: '' },
    { key: 'approved', label: '已通过', value: s.approved, tone: 'primary', tab: 'approved', sub: '含已签到' },
    { key: 'checkedIn', label: '已签到', value: s.checkedIn, tone: 'accent', tab: 'checked_in', sub: '' },
    { key: 'rejected', label: '已驳回', value: s.rejected, tone: 'danger', tab: 'rejected', sub: '' },
  ];
});

const tabItems = computed(() => TABS.map((t) => ({ key: t.key, label: t.label, count: allRegs.value.filter(t.match).length })));

// ---------------------------------------------------------------- 搜索 / 筛选 / 选择
const kw = computed(() => keyword.value.trim().toLowerCase());
const searchedRegs = computed(() => {
  const k = kw.value;
  if (!k) return allRegs.value;
  return allRegs.value.filter((r) => [r.name, r.studentId, r.college, r.majorClass, r.phone]
    .some((v) => String(v || '').toLowerCase().includes(k)));
});
const tabRegs = computed(() => {
  const tab = TABS.find((t) => t.key === activeTab.value) || TABS[0];
  return searchedRegs.value.filter(tab.match);
});
const showCheck = computed(() => activeTab.value === 'pending');
const showBatchBar = computed(() => activeTab.value === 'pending' && !!selectedActivity.value && stats.value.pending > 0);
const selectablePending = computed(() => (showCheck.value ? tabRegs.value.filter((r) => r.status === 'pending') : []));
const selectedRegs = computed(() => selectablePending.value.filter((r) => selectedIds.value.includes(r.id)));
const selectedCount = computed(() => selectedRegs.value.length);
const allSelected = computed(() => selectablePending.value.length > 0 && selectedCount.value === selectablePending.value.length);

watch(keyword, () => { selectedIds.value = []; });
watch(activeTab, (val) => { if (val !== 'pending') selectedIds.value = []; });

function isSelected(id) { return selectedIds.value.includes(id); }
function toggleSelect(id) {
  if (!showCheck.value) return;
  if (selectedIds.value.includes(id)) selectedIds.value = selectedIds.value.filter((x) => x !== id);
  else selectedIds.value = [...selectedIds.value, id];
}
function toggleSelectAll() {
  if (allSelected.value) selectedIds.value = [];
  else selectedIds.value = selectablePending.value.map((r) => r.id);
}

function selectActivity(id) {
  if (id === selectedId.value) return;
  selectedId.value = id;
  activeTab.value = 'pending';
  keyword.value = '';
  selectedIds.value = [];
}

// ---------------------------------------------------------------- 展示辅助
const AVATAR_TONES = ['blue', 'teal', 'violet', 'orange', 'pink', 'green'];
function avatarTone(r) {
  const s = String(r.name || '同') + String(r.id || '');
  let n = 0;
  for (let i = 0; i < s.length; i += 1) n = (n * 31 + s.charCodeAt(i)) % 9973;
  return AVATAR_TONES[n % AVATAR_TONES.length];
}
function avatarChar(r) {
  const name = String(r.name || '').trim();
  return name ? name.slice(0, 1) : '同';
}
function reviewText(r) {
  if (r.status === 'rejected') return r.reviewReason ? '驳回原因：' + r.reviewReason : '该报名已被驳回';
  if (r.status === 'cancelled') return '该同学已取消报名' + (r.cancelledAt ? ' · ' + formatDateTime(r.cancelledAt, 'MM-DD HH:mm') : '');
  if (r.status === 'checked_in') return '已通过审核 · 签到时间 ' + formatDateTime(r.checkedInAt || r.reviewedAt, 'MM-DD HH:mm');
  if (r.status === 'approved') return r.reviewedAt ? '审核通过 · ' + formatDateTime(r.reviewedAt, 'MM-DD HH:mm') : '已通过审核';
  return '';
}

const emptyInfo = computed(() => {
  const k = keyword.value.trim();
  if (k) {
    return {
      emoji: '🔍', title: '没有找到匹配的报名',
      desc: '当前筛选下没有与“' + k + '”相关的报名，换个关键词，或到全部报名中搜索看看。',
      action: activeTab.value !== 'all' ? '在全部报名中搜索' : '清空搜索', actionType: 'searchAll',
    };
  }
  if (allRegs.value.length === 0) {
    return { emoji: '🧾', title: '还没有同学报名', desc: '这场活动的报名记录会实时出现在这里。可以先去工作台看看活动状态，或把活动分享给同学们。', action: '返回工作台', actionType: 'workbench' };
  }
  const map = {
    pending: { emoji: '🎉', title: '待审核报名已全部处理完', desc: '没有新的报名需要审核啦，可以去签到核验或看看数据。', action: '去签到核验', actionType: 'checkin' },
    approved: { emoji: '📭', title: '暂无已通过的报名', desc: '通过审核或自动通过的同学会出现在这里。', action: '', actionType: '' },
    checked_in: { emoji: '📍', title: '还没有同学签到', desc: '活动开始后，在签到核验页为同学办理签到，记录会同步到这里。', action: '去签到核验', actionType: 'checkin' },
    rejected: { emoji: '🗂️', title: '暂无已驳回的报名', desc: '被驳回的报名会在这里展示原因，方便你后续跟进。', action: '', actionType: '' },
    cancelled: { emoji: '🚪', title: '暂无已取消的报名', desc: '同学主动取消报名后会出现在这里。', action: '', actionType: '' },
    all: { emoji: '📭', title: '暂无报名记录', desc: '还没有同学报名这场活动。', action: '', actionType: '' },
  };
  return map[activeTab.value] || map.all;
});

// ---------------------------------------------------------------- 弹层 / 提示辅助
function toast(msg, duration) { uni.showToast({ title: msg || '操作完成', icon: 'none', duration: duration || 2000 }); }
function confirmDialog(opts) {
  return new Promise((resolve) => {
    uni.showModal({
      title: opts.title || '提示', content: opts.content || '',
      confirmText: opts.confirmText || '确定', cancelText: opts.cancelText || '取消',
      confirmColor: opts.confirmColor || '#2F6BFF',
      success: (res) => resolve(!!(res && res.confirm)), fail: () => resolve(false),
    });
  });
}
function notifyReview(res, fallback) {
  const ok = !!(res && res.ok);
  const msg = (res && res.message) || fallback || '操作完成';
  if (ok) { toast(msg); return true; }
  if (res && typeof res.successCount === 'number' && res.successCount > 0) {
    uni.showModal({ title: '部分报名处理成功', content: msg, showCancel: false, confirmText: '知道了', confirmColor: '#2F6BFF' });
  } else {
    toast(msg, 2400);
  }
  return false;
}

// ---------------------------------------------------------------- 审核操作
async function handleApprove(reg) {
  if (busyId.value) return;
  busyId.value = reg.id;
  try {
    const res = await store.reviewRegistration(reg.id, 'approve');
    notifyReview(res, '已通过审核');
    selectedIds.value = selectedIds.value.filter((x) => x !== reg.id);
  } catch (err) {
    toast('操作失败，请稍后重试');
  } finally {
    busyId.value = '';
  }
}

async function handleBatchApprove() {
  if (batchBusy.value) return;
  const regs = selectedRegs.value.slice();
  if (regs.length === 0) { toast('请先勾选要审核的报名'); return; }
  const ok = await confirmDialog({
    title: '批量通过 ' + regs.length + ' 条报名？',
    content: '通过后，这 ' + regs.length + ' 位同学将获得入场资格，并出现在签到名单中。',
    confirmText: '确认通过', confirmColor: '#0FA99A',
  });
  if (!ok) return;
  if (batchBusy.value) return;
  batchBusy.value = 'approve';
  try {
    const res = await store.batchReviewRegistrations(regs.map((r) => r.id), 'approve');
    notifyReview(res, '批量审核完成');
    selectedIds.value = [];
  } catch (err) {
    toast('操作失败，请稍后重试');
  } finally {
    batchBusy.value = '';
  }
}

function handleSingleReject(reg) {
  if (busyId.value) return;
  openReject([reg]);
}
function handleBatchReject() {
  if (batchBusy.value) return;
  const regs = selectedRegs.value.slice();
  if (regs.length === 0) { toast('请先勾选要审核的报名'); return; }
  openReject(regs);
}

function openReject(regs) {
  if (!regs || regs.length === 0) return;
  rejectIds.value = regs.map((r) => r.id);
  rejectReason.value = '';
  rejectError.value = '';
}
function closeReject() {
  if (rejectBusy.value) return;
  rejectIds.value = [];
  rejectError.value = '';
}
function pickReason(q) {
  rejectReason.value = rejectReason.value === q ? '' : q;
  rejectError.value = '';
}
function onReasonInput() { if (rejectError.value) rejectError.value = ''; }

const rejectSubtitle = computed(() => {
  const regs = rejectIds.value.map((id) => allRegs.value.find((r) => r.id === id)).filter(Boolean);
  if (regs.length === 0) return '';
  if (regs.length === 1) return '确定驳回 ' + regs[0].name + ' 的报名吗？原因会同步给该同学。';
  const names = regs.slice(0, 3).map((r) => r.name).join('、');
  return '将驳回 ' + regs.slice(0, 3).map((r) => r.name).join('、') + (regs.length > 3 ? ' 等 ' : ' 共 ') + regs.length + ' 位同学的报名，原因会同步给每位同学。';
});

async function confirmReject() {
  if (rejectBusy.value) return;
  const reason = rejectReason.value.trim();
  if (!reason) {
    rejectError.value = '请填写驳回原因';
    toast('请填写驳回原因');
    return;
  }
  if (reason.length < 2) { rejectError.value = '驳回原因至少填写 2 个字，方便同学理解'; return; }
  if (reason.length > 100) { rejectError.value = '驳回原因不能超过 100 个字'; return; }
  const ids = rejectIds.value.slice();
  if (ids.length === 0) return;
  rejectBusy.value = true;
  try {
    const res = ids.length === 1
      ? await store.reviewRegistration(ids[0], 'reject', reason)
      : await store.batchReviewRegistrations(ids, 'reject', reason);
    notifyReview(res, '已驳回');
    selectedIds.value = selectedIds.value.filter((x) => !ids.includes(x));
    rejectIds.value = [];
    rejectError.value = '';
  } catch (err) {
    rejectError.value = '操作失败，请稍后重试';
    toast('操作失败，请稍后重试');
  } finally {
    rejectBusy.value = false;
  }
}

function handleEmptyAction() {
  const t = emptyInfo.value.actionType;
  if (t === 'searchAll') { activeTab.value = 'all'; }
  else if (t === 'workbench') { goWorkbench(); }
  else if (t === 'checkin') { goCheckin(); }
  else { keyword.value = ''; }
}

function copyPhone(phone) {
  if (!phone) return;
  uni.setClipboardData({
    data: String(phone),
    success: () => { uni.showToast({ title: '手机号已复制', icon: 'none', duration: 1400 }); },
    fail: () => { uni.showToast({ title: '复制失败，请手动记录', icon: 'none' }); },
  });
}

// ---------------------------------------------------------------- 导航 / 守卫
function goWorkbench() { uni.reLaunch({ url: WORKBENCH_URL }); }
function goCheckin() {
  if (!selectedId.value) { goWorkbench(); return; }
  const url = '/pages/organizer/checkin/checkin?id=' + encodeURIComponent(selectedId.value);
  uni.navigateTo({ url, fail: () => { uni.reLaunch({ url }); } });
}
function goLoginNow() {
  clearTimeout(guardTimer);
  uni.reLaunch({ url: LOGIN_URL });
}

function chooseDefault() {
  const acts = store.getOrganizerActivities();
  const pendingByAct = new Map();
  (store.registrations || []).forEach((r) => {
    if (r.status !== 'pending') return;
    const item = pendingByAct.get(r.activityId) || { count: 0, latest: 0 };
    item.count += 1;
    const t = new Date(r.createdAt).getTime();
    if (Number.isFinite(t) && t > item.latest) item.latest = t;
    pendingByAct.set(r.activityId, item);
  });
  const pendingActs = acts.filter((a) => {
    const item = pendingByAct.get(a.id);
    return item && item.count > 0;
  }).sort((a, b) => {
    const pa = pendingByAct.get(a.id);
    const pb = pendingByAct.get(b.id);
    return (pb.count - pa.count) || (pb.latest - pa.latest);
  });
  const withRegs = new Set((store.registrations || []).map((r) => r.activityId));
  const chosen = pendingActs[0] || acts.find((a) => withRegs.has(a.id)) || acts[0];
  selectedId.value = chosen ? chosen.id : '';
}

function refresh() {
  try {
    store.init();
  } catch (err) {
    authorized.value = true;
    loadError.value = true;
    loading.value = false;
    return;
  }
  const u = store.currentUser;
  if (!u || u.role !== 'organizer') {
    authorized.value = false;
    denied.value = !!u;
    loading.value = false;
    uni.showToast({ title: u ? '仅组织者可以审核报名' : '请先登录组织者账号', icon: 'none', duration: 1300 });
    clearTimeout(guardTimer);
    guardTimer = setTimeout(() => { uni.reLaunch({ url: LOGIN_URL }); }, 800);
    return;
  }
  clearTimeout(guardTimer);
  authorized.value = true;
  denied.value = false;
  loadError.value = false;
  const owned = new Set(store.getOrganizerActivities().map((a) => a.id));
  if (requestedId) {
    const rid = requestedId;
    requestedId = '';
    if (owned.has(rid)) { selectedId.value = rid; initialized = true; }
  }
  if (!initialized || !selectedId.value || !owned.has(selectedId.value)) {
    chooseDefault();
    initialized = true;
  }
  if (!loadedOnce.value) {
    loading.value = true;
    clearTimeout(loadTimer);
    loadTimer = setTimeout(() => { loading.value = false; loadedOnce.value = true; }, 280);
  } else {
    loading.value = false;
  }
}

function retryLoad() {
  loadedOnce.value = false;
  authorized.value = false;
  refresh();
}

onLoad((options) => {
  const raw = options && options.id ? String(options.id) : '';
  try { requestedId = decodeURIComponent(raw); } catch (err) { requestedId = raw; }
});
onShow(refresh);
onUnload(() => {
  clearTimeout(guardTimer);
  clearTimeout(loadTimer);
});
</script>

<style scoped>
.audit-page { position: relative; padding-bottom: calc(42px + env(safe-area-inset-bottom)); }
.audit-page.has-batch { padding-bottom: calc(122px + env(safe-area-inset-bottom)); }

/* ---------------- 身份守卫 ---------------- */
.guard-wrap { display: flex; justify-content: center; padding: 120px 0 40px; }
.guard-card { width: 100%; max-width: 300px; display: flex; flex-direction: column; align-items: center; text-align: center; padding: 30px 22px 26px; border-radius: 24px; background: #FFFFFF; box-shadow: var(--shadow-card); border: 1px solid rgba(226, 232, 240, 0.6); }
.guard-spinner { width: 34px; height: 34px; border-radius: 50%; border: 3px solid #E4ECFF; border-top-color: #2F6BFF; animation: auSpin 0.8s linear infinite; margin-bottom: 16px; }
.guard-emoji { font-size: 38px; line-height: 1; margin-bottom: 12px; }
.guard-title { font-size: 15px; font-weight: 800; color: var(--c-text-strong); line-height: 1.5; }
.guard-desc { margin-top: 6px; font-size: 12px; color: var(--c-text-weak); line-height: 1.65; }
.guard-btn { margin-top: 16px; min-height: 40px; border-radius: 12px; }

.state-card { margin-top: 24px; border-radius: 24px; padding: 12px 0; background: #FFFFFF; }

/* ---------------- 骨架屏 ---------------- */
.sk-wrap { display: flex; flex-direction: column; gap: 12px; padding-top: 4px; }
.sk { border-radius: 12px; background: linear-gradient(90deg, #EDF1F7 0%, #F8FAFD 40%, #EDF1F7 80%); background-size: 220% 100%; animation: auShimmer 1.25s ease-in-out infinite; }
.sk-chips { height: 36px; width: 82%; border-radius: 999px; }
.sk-card { padding: 15px 14px; border-radius: 23px; background: #FFFFFF; }
.sk-row { display: flex; align-items: center; gap: 11px; }
.sk-thumb { width: 56px; height: 56px; border-radius: 16px; flex-shrink: 0; }
.sk-lines { flex: 1; }
.sk-line { height: 12px; }
.sk-line--long { width: 86%; }
.sk-line--short { width: 48%; margin-top: 9px; }
.sk-bar { height: 10px; margin-top: 16px; border-radius: 999px; }
.sk-stats { height: 68px; }
.sk-person { height: 116px; border-radius: 16px; margin-top: 10px; }
.sk-person:first-child { margin-top: 0; }

/* ---------------- 活动切换 ---------------- */
.switch-head { display: flex; align-items: center; justify-content: space-between; margin: 6px 1px 8px; }
.sh-left { display: flex; align-items: center; gap: 6px; }
.sh-bar { width: 3.5px; height: 13px; border-radius: 4px; background: linear-gradient(180deg, #2F6BFF 0%, #0FA99A 100%); }
.sh-title { font-size: 13.5px; font-weight: 800; color: var(--c-text-strong); line-height: 1.4; }
.sh-hint { font-size: 10.5px; color: var(--c-text-weak); line-height: 1.4; }
.act-scroll { width: 100%; white-space: nowrap; }
.act-chips { display: inline-flex; align-items: center; gap: 8px; padding: 2px 2px 8px; }
.a-chip { display: inline-flex; align-items: center; gap: 6px; height: 36px; max-width: 200px; padding: 0 7px 0 12px; border-radius: 999px; background: #FFFFFF; border: 1px solid var(--c-line); flex-shrink: 0; transition: transform 0.18s ease, background 0.2s ease, box-shadow 0.2s ease; cursor: pointer; }
.a-chip-dot { width: 6px; height: 6px; border-radius: 50%; background: #F97316; flex-shrink: 0; box-shadow: 0 0 0 3px rgba(249, 115, 22, 0.16); }
.a-chip-name { font-size: 12px; font-weight: 700; color: var(--c-text-sub); line-height: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 140px; }
.a-chip-count { min-width: 21px; height: 21px; padding: 0 6px; border-radius: 999px; background: #EEF2F8; color: #5B6472; font-size: 10.5px; font-weight: 800; line-height: 21px; text-align: center; flex-shrink: 0; }
.a-chip.is-active { background: linear-gradient(135deg, #2F6BFF 0%, #4F8BFF 100%); border-color: transparent; box-shadow: 0 6px 14px rgba(47, 107, 255, 0.26); }
.a-chip.is-active .a-chip-name { color: #FFFFFF; font-weight: 800; }
.a-chip.is-active .a-chip-count { background: rgba(255, 255, 255, 0.24); color: #FFFFFF; }
.a-chip.is-active .a-chip-dot { background: #FFD08A; box-shadow: 0 0 0 3px rgba(255, 208, 138, 0.24); }

/* ---------------- 活动摘要 ---------------- */
.sum-card { padding: 15px 14px 13px; border-radius: 24px; background: #FFFFFF; border: 1px solid rgba(226, 232, 240, 0.7); box-shadow: 0 10px 28px rgba(37, 70, 140, 0.08), 0 1px 2px rgba(37, 70, 140, 0.03); }
.sum-top { display: flex; align-items: flex-start; gap: 11px; }
.sum-cover { position: relative; width: 58px; height: 58px; border-radius: 17px; flex-shrink: 0; overflow: hidden; display: flex; align-items: center; justify-content: center; box-shadow: 0 8px 16px rgba(31, 54, 110, 0.16); }
.sum-emoji { position: relative; z-index: 1; font-size: 27px; line-height: 1; }
.sum-main { flex: 1; min-width: 0; }
.sum-title-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
.sum-title { flex: 1; min-width: 0; font-size: 15.5px; font-weight: 800; color: var(--c-text-strong); line-height: 1.42; letter-spacing: 0.1px; word-break: break-all; }
.sum-meta { display: flex; align-items: flex-start; gap: 5px; margin-top: 4px; }
.sum-meta-ico { font-size: 11px; line-height: 1.6; flex-shrink: 0; }
.sum-meta-text { flex: 1; min-width: 0; font-size: 11.5px; font-weight: 500; color: var(--c-text-weak); line-height: 1.6; }
.sum-progress { margin-top: 12px; padding: 10px 11px 10px; border-radius: 14px; background: #F7F9FC; }
.sum-prog-head { display: flex; align-items: baseline; justify-content: space-between; gap: 6px; margin-bottom: 7px; }
.sum-prog-label { font-size: 11.5px; font-weight: 700; color: var(--c-text-sub); line-height: 1.4; flex-shrink: 0; }
.sum-prog-num { font-size: 11px; font-weight: 600; color: var(--c-text-weak); line-height: 1.4; text-align: right; }
.sum-prog-strong { font-size: 13.5px; font-weight: 800; color: var(--c-text-strong); }
.sum-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 11px; }
.sum-pending { display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 10px; border-radius: 999px; background: #EEF1F6; color: #5B6472; flex-shrink: 1; min-width: 0; }
.sum-pending.has-pending { background: #FFF3E3; color: #C2410C; }
.sum-pending-dot { width: 6px; height: 6px; border-radius: 50%; background: #F97316; flex-shrink: 0; animation: auPulse 1.6s ease-in-out infinite; }
.sum-pending-text { font-size: 11.5px; font-weight: 800; line-height: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sum-checkin { display: inline-flex; align-items: center; gap: 4px; height: 32px; padding: 0 11px; border-radius: 999px; background: #EAF1FF; color: #1F4FD8; font-size: 11.5px; font-weight: 800; line-height: 1; white-space: nowrap; flex-shrink: 0; transition: transform 0.16s ease, opacity 0.16s ease; cursor: pointer; }
.sum-checkin-ico { font-size: 12px; line-height: 1; }
.sum-checkin-arrow { width: 5px; height: 5px; border-top: 1.6px solid #1F4FD8; border-right: 1.6px solid #1F4FD8; transform: rotate(45deg); margin-left: 1px; }

/* ---------------- 统计小卡 ---------------- */
.stats-card { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); margin-top: 11px; padding: 12px 6px 10px; border-radius: 21px; background: #FFFFFF; border: 1px solid rgba(226, 232, 240, 0.7); box-shadow: 0 8px 22px rgba(37, 70, 140, 0.06); }
.stat-cell { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; min-height: 54px; padding: 2px 2px 4px; border-radius: 13px; transition: transform 0.16s ease, background 0.2s ease, opacity 0.16s ease; cursor: pointer; }
.stat-cell + .stat-cell::before { content: ''; position: absolute; left: 0; top: 9px; bottom: 9px; width: 1px; background: rgba(230, 234, 242, 0.9); }
.stat-cell--pressed { opacity: 0.72; transform: scale(0.96); }
.stat-num { font-size: 20px; font-weight: 800; line-height: 1.2; letter-spacing: -0.2px; }
.stat-label { margin-top: 3px; font-size: 10.5px; font-weight: 700; color: var(--c-text-sub); line-height: 1.35; white-space: nowrap; }
.stat-sub { margin-top: 1px; font-size: 8.5px; font-weight: 600; color: var(--c-text-weak); line-height: 1.3; white-space: nowrap; }
.sc--navy .stat-num { color: #0F172A; }
.sc--warning .stat-num { color: #D97706; }
.sc--primary .stat-num { color: #2F6BFF; }
.sc--accent .stat-num { color: #0B9A8C; }
.sc--danger .stat-num { color: #E11D48; }
.stat-cell.is-active { background: #F5F8FF; }
.stat-cell.is-active::after { content: ''; position: absolute; bottom: 0; left: 50%; width: 14px; height: 3px; margin-left: -7px; border-radius: 3px; background: currentColor; opacity: 0.55; }

/* ---------------- 筛选 tabs ---------------- */
.tabs-card { margin-top: 12px; padding: 0 4px; border-radius: 17px; background: #FFFFFF; border: 1px solid rgba(226, 232, 240, 0.7); box-shadow: 0 5px 16px rgba(37, 70, 140, 0.05); }
.tabs-scroll { width: 100%; white-space: nowrap; }
.tabs-row { display: inline-flex; align-items: stretch; padding: 0 2px; }
.tab-item { position: relative; display: inline-flex; flex-direction: column; align-items: center; justify-content: center; height: 46px; padding: 0 11px; flex-shrink: 0; cursor: pointer; }
.tab-top { display: flex; align-items: center; gap: 4px; }
.tab-label { font-size: 12.5px; font-weight: 700; color: var(--c-text-sub); line-height: 1; white-space: nowrap; transition: color 0.2s ease; }
.tab-count { min-width: 17px; height: 17px; padding: 0 4px; border-radius: 999px; background: #EEF2F8; color: #6B778C; font-size: 10px; font-weight: 800; line-height: 17px; text-align: center; }
.tab-underline { width: 0; height: 3px; border-radius: 3px; background: linear-gradient(90deg, #2F6BFF, #5B8CFF); margin-top: 6px; opacity: 0; transition: width 0.22s ease, opacity 0.22s ease; }
.tab-item.is-active .tab-label { color: #1F4FD8; font-weight: 800; }
.tab-item.is-active .tab-count { background: #EAF1FF; color: #1F4FD8; }
.tab-item.is-active .tab-underline { width: 18px; opacity: 1; }

/* ---------------- 搜索 ---------------- */
.search-box { display: flex; align-items: center; gap: 7px; height: 44px; margin-top: 12px; padding: 0 12px; border-radius: 15px; background: #FFFFFF; border: 1px solid rgba(226, 232, 240, 0.8); box-shadow: 0 4px 12px rgba(37, 70, 140, 0.04); }
.search-ico { font-size: 14px; line-height: 1; flex-shrink: 0; opacity: 0.72; }
.search-input { flex: 1; min-width: 0; height: 40px; font-size: 13px; color: var(--c-text); background: transparent; line-height: 1.4; }
.search-clear { width: 26px; height: 26px; border-radius: 50%; background: #EEF2F8; display: flex; align-items: center; justify-content: center; font-size: 11px; color: #7C8799; flex-shrink: 0; }

/* ---------------- 空状态 / 列表 ---------------- */
.empty-card { margin-top: 13px; border-radius: 24px; padding: 8px 0; background: #FFFFFF; }
.reg-list { display: flex; flex-direction: column; gap: 11px; margin-top: 13px; }
.reg-card { padding: 13px 13px 12px; border-radius: 22px; background: #FFFFFF; border: 1px solid rgba(226, 232, 240, 0.75); box-shadow: 0 8px 22px rgba(37, 70, 140, 0.06), 0 1px 2px rgba(37, 70, 140, 0.03); transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease; }
.reg-card.is-pending { border-color: rgba(249, 115, 22, 0.16); }
.reg-card.is-selected { border-color: rgba(47, 107, 255, 0.55); background: linear-gradient(180deg, #F8FBFF 0%, #FFFFFF 60%); box-shadow: 0 10px 26px rgba(47, 107, 255, 0.12); }
.reg-head { display: flex; align-items: center; gap: 10px; }
.check-hit { display: flex; align-items: center; justify-content: center; width: 30px; height: 44px; margin-left: -4px; flex-shrink: 0; cursor: pointer; }
.check { width: 22px; height: 22px; border-radius: 8px; border: 2px solid #C5D0DF; background: #FFFFFF; display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: background 0.18s ease, border-color 0.18s ease, transform 0.18s ease; box-sizing: border-box; }
.check.is-checked { background: linear-gradient(135deg, #2F6BFF 0%, #4F8BFF 100%); border-color: transparent; box-shadow: 0 4px 10px rgba(47, 107, 255, 0.3); transform: scale(1.04); }
.check-mark { color: #FFFFFF; font-size: 12px; font-weight: 800; line-height: 1; }
.check-dash { width: 9px; height: 2px; border-radius: 2px; background: #2F6BFF; }
.reg-avatar { width: 44px; height: 44px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; box-shadow: 0 5px 12px rgba(31, 54, 110, 0.14); }
.reg-avatar-char { font-size: 18px; font-weight: 800; color: #FFFFFF; line-height: 1; }
.av--blue { background: linear-gradient(140deg, #2F6BFF 0%, #6C9BFF 100%); }
.av--teal { background: linear-gradient(140deg, #0B9A8C 0%, #34C9B6 100%); }
.av--violet { background: linear-gradient(140deg, #6D4DE8 0%, #A18BFF 100%); }
.av--orange { background: linear-gradient(140deg, #EA7317 0%, #FBBF5A 100%); }
.av--pink { background: linear-gradient(140deg, #D9538F 0%, #F59AC0 100%); }
.av--green { background: linear-gradient(140deg, #16A34A 0%, #6DD88F 100%); }
.reg-main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.reg-name-row { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
.reg-name { font-size: 16px; font-weight: 800; color: var(--c-text-strong); line-height: 1.35; letter-spacing: 0.2px; }
.reg-sub { margin-top: 2px; font-size: 11px; color: var(--c-text-weak); line-height: 1.55; }

.info-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 10px; margin-top: 11px; padding: 9px 11px 4px; border-radius: 14px; background: #F7F9FC; }
.info-cell { display: flex; flex-direction: column; min-width: 0; padding-bottom: 7px; }
.info-cell--wide { grid-column: 1 / -1; padding-top: 7px; border-top: 1px dashed rgba(214, 222, 234, 0.9); }
.info-label { font-size: 10px; font-weight: 600; color: var(--c-text-weak); line-height: 1.5; letter-spacing: 0.2px; }
.info-value { margin-top: 1px; font-size: 12.5px; font-weight: 700; color: var(--c-text); line-height: 1.55; word-break: break-all; }
.phone-line { display: flex; align-items: center; gap: 5px; }
.copy-btn { display: inline-flex; align-items: center; height: 20px; padding: 0 6px; border-radius: 6px; background: #EAF1FF; color: #1F4FD8; font-size: 9.5px; font-weight: 800; line-height: 1; flex-shrink: 0; }
.time-line { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px; }
.time-ago { font-size: 10.5px; font-weight: 500; color: var(--c-text-weak); line-height: 1.5; }

.reg-remark { display: flex; align-items: flex-start; gap: 8px; margin-top: 10px; padding: 9px 11px; border-radius: 14px; background: #FFF9F0; border: 1px solid rgba(249, 115, 22, 0.1); }
.remark-ico { width: 22px; height: 22px; border-radius: 8px; background: #FFEEDB; display: flex; align-items: center; justify-content: center; font-size: 11px; line-height: 1; flex-shrink: 0; margin-top: 1px; }
.remark-body { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.remark-label { font-size: 10px; font-weight: 700; color: #B45309; line-height: 1.5; letter-spacing: 0.2px; }
.remark-text { margin-top: 1px; font-size: 12.5px; color: #6B4A1E; line-height: 1.65; word-break: break-all; }

.reg-review { margin-top: 10px; padding: 8px 11px; border-radius: 12px; }
.reg-review-text { font-size: 11.5px; font-weight: 600; line-height: 1.6; word-break: break-all; }
.rv--rejected { background: #FFF1F4; } .rv--rejected .reg-review-text { color: #BE123C; }
.rv--cancelled { background: #F1F4F8; } .rv--cancelled .reg-review-text { color: #64748B; }
.rv--checked_in { background: #EAF1FF; } .rv--checked_in .reg-review-text { color: #1F4FD8; }
.rv--approved { background: #EEF9F2; } .rv--approved .reg-review-text { color: #15803D; }

.reg-actions { display: flex; align-items: center; gap: 8px; margin-top: 11px; }
.reg-btn { display: inline-flex; align-items: center; justify-content: center; gap: 4px; height: 40px; border-radius: 13px; font-size: 13px; font-weight: 800; line-height: 1; letter-spacing: 0.2px; white-space: nowrap; transition: transform 0.16s ease, opacity 0.16s ease; cursor: pointer; user-select: none; -webkit-tap-highlight-color: transparent; }
.reg-btn--reject { flex: 0 0 96px; color: #BE123C; background: #FFE8EE; border: 1px solid rgba(225, 29, 72, 0.12); }
.reg-btn--approve { flex: 1; color: #FFFFFF; background: linear-gradient(135deg, #2F6BFF 0%, #4F8BFF 100%); box-shadow: 0 8px 18px rgba(47, 107, 255, 0.26); }
.reg-btn-ico { font-size: 12px; font-weight: 800; line-height: 1; }
.reg-btn--pressed { transform: scale(0.96); opacity: 0.88; }
.reg-btn.is-disabled { opacity: 0.5; box-shadow: none; pointer-events: none; }

.foot-note { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 24px 0 6px; }
.foot-brand { font-size: 9.5px; font-weight: 800; letter-spacing: 1.8px; color: #A0ABBD; line-height: 1.5; }
.foot-slogan { margin-top: 4px; font-size: 11px; color: #A0ABBD; letter-spacing: 0.4px; line-height: 1.6; }

/* ---------------- 底部批量操作条 ---------------- */
.batch-bar { position: fixed; left: 50%; bottom: calc(14px + env(safe-area-inset-bottom)); z-index: 70; width: calc(100% - 28px); max-width: 432px; transform: translateX(-50%); }
.bb-inner { display: flex; align-items: center; gap: 7px; padding: 9px 10px 9px 12px; border-radius: 24px; background: rgba(255, 255, 255, 0.96); border: 1px solid rgba(255, 255, 255, 0.98); box-shadow: 0 16px 40px rgba(31, 54, 110, 0.2), 0 2px 8px rgba(31, 54, 110, 0.06); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); }
.bb-all { flex: 1; min-width: 0; display: flex; align-items: center; gap: 6px; height: 44px; cursor: pointer; }
.bb-all-label { font-size: 12.5px; font-weight: 800; color: var(--c-text); line-height: 1; white-space: nowrap; }
.bb-sel { font-size: 11.5px; font-weight: 800; color: #2F6BFF; }
.bb-btn { display: inline-flex; align-items: center; justify-content: center; height: 44px; padding: 0 13px; border-radius: 15px; font-size: 12.5px; font-weight: 800; line-height: 1; letter-spacing: 0.1px; white-space: nowrap; flex-shrink: 0; transition: transform 0.16s ease, opacity 0.16s ease, box-shadow 0.16s ease; cursor: pointer; user-select: none; -webkit-tap-highlight-color: transparent; }
.bb-btn--reject { color: #BE123C; background: #FFE8EE; }
.bb-btn--approve { color: #FFFFFF; background: linear-gradient(135deg, #2F6BFF 0%, #4F8BFF 100%); box-shadow: 0 8px 18px rgba(47, 107, 255, 0.28); }
.bb-btn--pressed { transform: scale(0.96); opacity: 0.88; }
.bb-btn.is-disabled { opacity: 0.42; box-shadow: none; pointer-events: none; }

/* ---------------- 驳回原因弹层 ---------------- */
.modal-mask { position: fixed; left: 0; right: 0; top: 0; bottom: 0; z-index: 120; background: rgba(15, 23, 42, 0.56); display: flex; align-items: center; justify-content: center; padding: 22px; animation: auFadeIn 0.18s ease both; }
.reject-modal { width: 100%; max-width: 390px; background: #FFFFFF; border-radius: 26px; padding: 18px 16px 16px; box-shadow: 0 24px 60px rgba(15, 23, 42, 0.3), 0 2px 8px rgba(15, 23, 42, 0.08); animation: auPop 0.26s cubic-bezier(0.22, 0.8, 0.24, 1) both; }
.rm-head { display: flex; align-items: flex-start; gap: 10px; }
.rm-icon { width: 40px; height: 40px; border-radius: 14px; background: #FFE8EE; display: flex; align-items: center; justify-content: center; font-size: 20px; line-height: 1; flex-shrink: 0; }
.rm-titles { flex: 1; min-width: 0; display: flex; flex-direction: column; padding-top: 1px; }
.rm-title { font-size: 16.5px; font-weight: 800; color: var(--c-text-strong); line-height: 1.4; letter-spacing: 0.1px; }
.rm-sub { margin-top: 3px; font-size: 11.5px; color: var(--c-text-weak); line-height: 1.6; }
.rm-close { width: 32px; height: 32px; border-radius: 50%; background: #F1F4F8; color: #7C8799; display: flex; align-items: center; justify-content: center; font-size: 12px; flex-shrink: 0; }
.rm-quick { margin-top: 14px; }
.rm-quick-label { display: block; font-size: 11.5px; font-weight: 700; color: var(--c-text-sub); line-height: 1.4; margin-bottom: 7px; }
.rm-quick-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.quick-chip { display: inline-flex; align-items: center; min-height: 30px; padding: 6px 10px; border-radius: 10px; background: #F5F7FB; border: 1px solid transparent; color: var(--c-text-sub); font-size: 11px; font-weight: 600; line-height: 1.35; transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease; cursor: pointer; }
.quick-chip.is-active { background: #FFF1F4; border-color: rgba(225, 29, 72, 0.3); color: #BE123C; font-weight: 800; }
.rm-field { margin-top: 12px; }
.rm-textarea { width: 100%; height: 92px; min-height: 92px; padding: 10px 12px; border-radius: 15px; background: #F5F7FB; font-size: 13px; line-height: 1.65; }
.rm-textarea.is-error { border: 1px solid #E11D48; background: #FFF6F8; }
.rm-meta { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; margin-top: 6px; min-height: 18px; }
.rm-error { flex: 1; font-size: 11px; font-weight: 700; color: #E11D48; line-height: 1.5; }
.rm-hint { flex: 1; font-size: 10.5px; color: var(--c-text-weak); line-height: 1.5; }
.rm-count { flex-shrink: 0; font-size: 10.5px; color: var(--c-text-weak); line-height: 1.5; }
.rm-actions { display: flex; align-items: center; gap: 9px; margin-top: 13px; }
.rm-btn { display: inline-flex; align-items: center; justify-content: center; height: 46px; border-radius: 15px; font-size: 14px; font-weight: 800; line-height: 1; letter-spacing: 0.2px; white-space: nowrap; transition: transform 0.16s ease, opacity 0.16s ease; cursor: pointer; user-select: none; -webkit-tap-highlight-color: transparent; }
.rm-btn--cancel { flex: 0.8; color: var(--c-text-sub); background: #F1F4F8; }
.rm-btn--reject { flex: 1.2; color: #FFFFFF; background: linear-gradient(135deg, #E11D48 0%, #FB5677 100%); box-shadow: 0 10px 22px rgba(225, 29, 72, 0.26); }
.rm-btn--pressed { transform: scale(0.97); opacity: 0.88; }
.rm-btn.is-disabled { opacity: 0.55; box-shadow: none; pointer-events: none; }

@keyframes auSpin { to { transform: rotate(360deg); } }
@keyframes auShimmer { 0% { background-position: 120% 0; } 100% { background-position: -120% 0; } }
@keyframes auFadeIn { from { opacity: 0; } to { opacity: 1; } }
@keyframes auPop { from { opacity: 0; transform: scale(0.94) translateY(8px); } to { opacity: 1; transform: scale(1) translateY(0); } }
@keyframes auPulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.55; transform: scale(0.82); } }

@media (max-width: 350px) {
  .info-grid { gap: 0 6px; padding-left: 9px; padding-right: 9px; }
  .info-value { font-size: 12px; }
  .stat-num { font-size: 18px; }
  .stat-label { font-size: 10px; }
  .sum-cover { width: 52px; height: 52px; border-radius: 15px; }
  .a-chip { max-width: 176px; }
  .bb-btn { padding: 0 10px; font-size: 12px; }
  .tab-item { padding: 0 9px; }
  .reject-modal { padding-left: 13px; padding-right: 13px; }
}
</style>
