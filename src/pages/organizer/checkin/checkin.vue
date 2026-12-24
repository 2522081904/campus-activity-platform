<template>
  <view class="page page--no-nav checkin-page">
    <!-- 身份校验中 / 未授权时的过渡态 -->
    <view v-if="!ready" class="guard-screen">
      <view class="guard-spinner"></view>
      <text class="guard-title">正在进入现场核验台</text>
      <text class="guard-desc">正在核验组织者身份，请稍候…</text>
    </view>

    <template v-else>
      <!-- 深色沉浸 Hero -->
      <view class="hero">
        <view class="hero-scanlines"></view>
        <view class="hero-orb hero-orb--a"></view>
        <view class="hero-orb hero-orb--b"></view>
        <AppHeader
          show-back
          transparent
          tone="dark"
          eyebrow="ON-SITE CHECK-IN"
          title="现场签到核验"
          :subtitle="userLine"
        />
        <view class="hero-body">
          <view class="hero-top">
            <view class="live-pill">
              <view class="live-dot"></view>
              <text class="live-text">现场核验台 · LIVE</text>
            </view>
            <text class="hero-date">{{ todayText }}</text>
          </view>

          <view v-if="activities.length === 0" class="hero-none">
            <text class="hero-none-emoji">🎟️</text>
            <text class="hero-none-title">暂无可核验的活动</text>
            <text class="hero-none-desc">发布活动并开始收集报名后，这里会自动出现应到名单与签到码核验台。</text>
          </view>

          <template v-else>
            <view v-if="selectedActivity" class="hero-event">
              <text class="hero-event-title ellipsis">{{ selectedActivity.title || '未命名活动' }}</text>
              <text class="hero-event-meta">🕘 {{ timeRangeOf(selectedActivity) }}</text>
              <text class="hero-event-meta">📍 {{ selectedActivity.location || '地点待定' }}</text>
            </view>

            <view class="hero-stats">
              <view class="hero-stat">
                <text class="hero-stat-num num hero-stat-num--teal">{{ stats.checkedIn }}</text>
                <text class="hero-stat-label">已签到</text>
              </view>
              <view class="hero-stat-sep"></view>
              <view class="hero-stat">
                <text class="hero-stat-num num">{{ stats.approved }}</text>
                <text class="hero-stat-label">应到（已通过）</text>
              </view>
              <view class="hero-stat-sep"></view>
              <view class="hero-stat">
                <text class="hero-stat-num num">{{ checkinPct }}<text class="hero-stat-unit">%</text></text>
                <text class="hero-stat-label">签到率</text>
              </view>
            </view>

            <view class="hero-progress">
              <view class="hero-progress-head">
                <text class="hero-progress-label">现场签到进度</text>
                <text class="hero-progress-value num">{{ stats.checkedIn }} / {{ stats.approved }}</text>
              </view>
              <view class="hero-progress-track">
                <view class="hero-progress-fill" :style="{ width: checkinPct + '%' }"></view>
              </view>
              <text class="hero-progress-hint">{{ progressHint }}</text>
            </view>

            <view class="hero-chips-head">
              <text class="hero-chips-label">选择活动</text>
              <text class="hero-chips-count">共 {{ activities.length }} 场 · 左右滑动切换</text>
            </view>
            <scroll-view class="hero-scroll" scroll-x :show-scrollbar="false">
              <view class="hero-chips">
                <view
                  v-for="act in activities"
                  :key="act.id"
                  class="hero-chip"
                  :class="{ 'is-active': act.id === selectedId }"
                  hover-class="hero-chip--pressed"
                  :hover-stay-time="60"
                  @click="selectActivity(act)"
                >
                  <text class="hero-chip-emoji">{{ categoryEmoji(act) }}</text>
                  <text class="hero-chip-text">{{ truncate(act.title || '未命名活动', 7) }}</text>
                  <view v-if="waitingCountOf(act.id) > 0" class="hero-chip-dot"></view>
                </view>
              </view>
            </scroll-view>
          </template>
        </view>
      </view>

      <!-- 无活动空态 -->
      <view v-if="activities.length === 0" class="body empty-body">
        <view class="card empty-card fade-up">
          <EmptyState
            emoji="📭"
            title="还没有可核验的活动"
            description="先发布一场活动，等同学们报名并通过审核后，就可以回到这里进行现场签到核验了。"
            action-text="去发布活动"
            @action="goEditor"
          />
        </view>
      </view>

      <view v-else class="body">
        <!-- 签到码核验区 -->
        <view class="verify-card card fade-up">
          <view class="verify-head">
            <view class="verify-icon"><text>🎫</text></view>
            <view class="verify-title-texts">
              <text class="verify-title">签到码核验</text>
              <text class="verify-sub">输入同学出示的 6 位数字签到码，快速完成入场核销</text>
            </view>
          </view>

          <view class="code-field" :class="{ 'is-focus': codeFocused, 'is-error': !!errorTip }">
            <input
              class="code-input num"
              type="number"
              :value="codeInput"
              maxlength="6"
              placeholder="请输入 6 位签到码"
              placeholder-style="color:#A3ADBD;font-size:15px;font-weight:500;letter-spacing:1px;"
              confirm-type="done"
              @input="onCodeInput"
              @focus="codeFocused = true"
              @blur="codeFocused = false"
              @confirm="verifyCode"
            />
            <view v-if="codeInput" class="code-clear" hover-class="mini-pressed" @click="clearCode">
              <text>×</text>
            </view>
            <view class="code-count">
              <text class="num">{{ codeInput.length }}</text>
              <text>/6</text>
            </view>
          </view>
          <view v-if="errorTip" class="verify-error">
            <view class="verify-error-ico"><text>!</text></view>
            <text class="verify-error-text">{{ errorTip }}</text>
          </view>

          <view class="verify-actions">
            <view class="verify-btn verify-btn--primary" :class="{ 'is-disabled': !canVerify }" hover-class="verify-btn--pressed" @click="verifyCode">
              <text class="verify-btn-ico">✓</text>
              <text>{{ verifying ? '核验中…' : '核验签到' }}</text>
            </view>
            <view class="verify-btn verify-btn--ghost" hover-class="verify-btn--pressed" @click="demoFill">
              <text class="verify-btn-ico">📷</text>
              <text>模拟扫码填入</text>
            </view>
          </view>
          <view class="demo-note">
            <text class="demo-tag">演示模式</text>
            <text class="demo-text">不会调用真实摄像头，仅自动填入一位待签到同学的签到码，再点击「核验签到」完成核销。</text>
          </view>

          <!-- 绿色签到成功卡 + 彩带 -->
          <view v-if="successInfo" class="success-wrap pop-in">
            <view class="success-card">
              <view class="success-ribbon"></view>
              <view class="confetti c1"></view>
              <view class="confetti c2"></view>
              <view class="confetti c3"></view>
              <view class="confetti c4"></view>
              <view class="confetti c5"></view>
              <view class="confetti c6"></view>
              <view class="confetti c7"></view>
              <view class="confetti c8"></view>
              <view class="success-main">
                <view class="success-check"><text>✓</text></view>
                <view class="success-texts">
                  <text class="success-title">签到成功</text>
                  <text class="success-name">{{ successInfo.name }} 已顺利入场</text>
                  <text class="success-meta ellipsis">学号 {{ successInfo.studentId || '—' }}{{ successInfo.majorClass ? ' · ' + successInfo.majorClass : '' }}</text>
                </view>
              </view>
              <view class="success-foot">
                <view class="success-foot-left">
                  <text class="success-time-label">核销时间</text>
                  <text class="success-time num">{{ successInfo.time }}</text>
                </view>
                <view class="success-again" hover-class="success-again--pressed" @click="dismissSuccess">
                  <text>继续核验</text>
                  <text class="success-again-arrow">›</text>
                </view>
              </view>
            </view>
          </view>
        </view>

        <!-- 名单手动核验区 -->
        <SectionTitle title="名单手动核验" subtitle="找不到签到码？在名单中搜索并手动核销" />

        <view class="list-card card fade-up">
          <view class="tabs">
            <view
              v-for="f in filters"
              :key="f.key"
              class="tab"
              :class="{ 'is-active': activeFilter === f.key }"
              hover-class="tab--pressed"
              :hover-stay-time="60"
              @click="switchFilter(f.key)"
            >
              <text class="tab-label">{{ f.label }}</text>
              <text class="tab-count num">{{ f.count }}</text>
            </view>
          </view>

          <view class="search-box" :class="{ 'is-focus': searchFocused }">
            <view class="search-ico"></view>
            <input
              class="search-input"
              type="text"
              :value="keyword"
              placeholder="搜索姓名 / 学号"
              placeholder-class="input-placeholder"
              confirm-type="search"
              @input="onSearchInput"
              @focus="searchFocused = true"
              @blur="searchFocused = false"
            />
            <view v-if="keyword" class="search-clear" hover-class="mini-pressed" @click="clearKeyword">
              <text>×</text>
            </view>
          </view>

          <view class="list-summary">
            <text class="list-summary-text">{{ summaryText }}</text>
            <text v-if="keyword || activeFilter !== 'all'" class="list-reset" hover-class="mini-pressed" @click="resetList">重置筛选</text>
          </view>

          <view v-if="filteredRegs.length === 0" class="list-empty">
            <EmptyState
              v-if="regs.length === 0"
              emoji="📋"
              title="该活动还没有报名记录"
              description="等有同学报名并通过审核后，这里就会出现可核销的名单。"
            />
            <EmptyState
              v-else
              emoji="🔍"
              :title="emptyTitle"
              :description="emptyDesc"
              :action-text="emptyActionText"
              @action="handleEmptyListAction"
            />
          </view>

          <view v-else class="reg-list">
            <view
              v-for="(reg, idx) in filteredRegs"
              :key="reg.id"
              class="reg-card fade-in"
              :style="{ animationDelay: Math.min(idx, 7) * 0.04 + 's' }"
            >
              <view class="reg-top">
                <view class="reg-avatar" :style="{ backgroundImage: avatarBg(reg.name) }">
                  <text class="reg-avatar-text">{{ firstChar(reg.name) }}</text>
                </view>
                <view class="reg-info">
                  <view class="reg-name-row">
                    <text class="reg-name ellipsis">{{ reg.name || '未填写姓名' }}</text>
                    <text class="reg-class ellipsis">{{ reg.majorClass || '班级未填写' }}</text>
                  </view>
                  <text class="reg-sub ellipsis">学号 {{ reg.studentId || '—' }}{{ reg.college ? ' · ' + reg.college : '' }}</text>
                </view>
                <StatusBadge v-if="reg.status === 'approved'" tone="success" text="待签到" :status="reg.status" size="sm" />
                <StatusBadge v-else :status="reg.status" type="registration" size="sm" />
              </view>
              <view class="reg-bottom">
                <view class="reg-time-wrap">
                  <text class="reg-time-emoji">🕘</text>
                  <text class="reg-time" :class="{ 'is-danger': reg.status === 'rejected' }">{{ timeTextOf(reg) }}</text>
                </view>
                <view
                  v-if="reg.status === 'approved'"
                  class="act-btn act-btn--check"
                  hover-class="act-btn--pressed"
                  @click.stop="manualCheckIn(reg)"
                >
                  <text class="act-btn-ico">✓</text>
                  <text>{{ submittingId === reg.id ? '签到中…' : '核销签到' }}</text>
                </view>
                <view
                  v-else-if="reg.status === 'checked_in'"
                  class="act-btn act-btn--cancel"
                  hover-class="act-btn--pressed"
                  @click.stop="confirmCancelCheckIn(reg)"
                >
                  <text>撤销签到</text>
                </view>
              </view>
            </view>
          </view>
        </view>

        <view class="checkin-footer">
          <text class="checkin-footer-text">拾光校园 · 现场签到核验台 · 数据实时更新</text>
        </view>
      </view>
    </template>
  </view>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue';
import { onLoad, onShow } from '@dcloudio/uni-app';
import { useAppStore } from '@/store/app.js';
import { formatShortDate, formatDateTime, formatDateTimeRange, truncate } from '@/utils/format.js';
import { CATEGORY_META } from '@/utils/status.js';
import AppHeader from '@/components/AppHeader.vue';
import StatusBadge from '@/components/StatusBadge.vue';
import SectionTitle from '@/components/SectionTitle.vue';
import EmptyState from '@/components/EmptyState.vue';

const store = useAppStore();
store.init();

const ready = ref(false);
const selectedId = ref('');
let preferId = '';

const codeInput = ref('');
const codeFocused = ref(false);
const errorTip = ref('');
const verifying = ref(false);
const successInfo = ref(null);

const activeFilter = ref('pending');
const keyword = ref('');
const searchFocused = ref(false);
const submittingId = ref('');

const EMPTY_STATS = {
  capacity: 0, approved: 0, pending: 0, rejected: 0, cancelled: 0,
  checkedIn: 0, totalValid: 0, checkinRate: 0, fillRate: 0,
};
const AVATAR_BG = [
  'linear-gradient(135deg, #2F6BFF 0%, #5B8CFF 100%)',
  'linear-gradient(135deg, #0FA99A 0%, #2BC7B4 100%)',
  'linear-gradient(135deg, #7C5CFC 0%, #A78BFA 100%)',
  'linear-gradient(135deg, #F97316 0%, #FBBF24 100%)',
  'linear-gradient(135deg, #E11D48 0%, #FB7185 100%)',
];

const user = computed(() => store.currentUser);
const userLine = computed(() => {
  const u = user.value;
  if (!u) return '';
  return u.name + ' · ' + (u.organization || u.subtitle || '活动运营负责人');
});
const todayText = computed(() => formatShortDate(Date.now(), true));

const activities = computed(() => {
  const u = store.currentUser;
  if (!u || u.role !== 'organizer') return [];
  return store.getOrganizerActivities(u.id);
});
const selectedActivity = computed(() => activities.value.find((a) => a.id === selectedId.value) || null);
const regs = computed(() => (selectedActivity.value ? store.registrationsForActivity(selectedActivity.value.id) : []));
const stats = computed(() => (selectedActivity.value ? store.statsForActivity(selectedActivity.value.id) : EMPTY_STATS));

/** 任意计数比值转 0–100 整数百分比；分母为 0 / 非法值一律返回 0，避免 NaN */
function ratioPct(numerator, denominator) {
  const n = Number(numerator) || 0;
  const d = Number(denominator) || 0;
  if (d <= 0 || n <= 0) return 0;
  const value = Math.round((n / d) * 100);
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

const checkinPct = computed(() => ratioPct(stats.value.checkedIn, stats.value.approved));
const progressHint = computed(() => {
  const s = stats.value;
  const left = Math.max(s.approved - s.checkedIn, 0);
  if (s.approved === 0) return '暂无已通过的报名，可先到报名审核页处理待审核申请。';
  if (left === 0) return '全部已通过的同学均已完成签到，现场核验完成 🎉';
  if (s.checkedIn === 0) return '已有 ' + s.approved + ' 位同学应到，等待第一位同学签到。';
  return '还有 ' + left + ' 位已通过的同学待签到。';
});
const canVerify = computed(() => !!selectedActivity.value && codeInput.value.length === 6 && !verifying.value);

const filters = computed(() => {
  const list = regs.value;
  return [
    { key: 'pending', label: '待签到', count: list.filter((r) => r.status === 'approved').length },
    { key: 'checked_in', label: '已签到', count: list.filter((r) => r.status === 'checked_in').length },
    { key: 'all', label: '全部', count: list.length },
  ];
});

const filteredRegs = computed(() => {
  let list = regs.value;
  if (activeFilter.value === 'pending') list = list.filter((r) => r.status === 'approved');
  else if (activeFilter.value === 'checked_in') list = list.filter((r) => r.status === 'checked_in');
  const kw = keyword.value.trim().toLowerCase();
  if (kw) {
    list = list.filter((r) => String(r.name || '').toLowerCase().includes(kw) || String(r.studentId || '').toLowerCase().includes(kw));
  }
  return list;
});

const summaryText = computed(() => {
  const total = regs.value.length;
  if (total === 0) return '当前活动暂无报名记录';
  const shown = filteredRegs.value.length;
  return '当前显示 ' + shown + ' 条 · 共 ' + total + ' 条报名记录';
});

const emptyTitle = computed(() => {
  if (keyword.value.trim()) return '没有找到匹配的同学';
  if (activeFilter.value === 'pending') return '暂无待签到的同学';
  if (activeFilter.value === 'checked_in') return '暂无已签到的同学';
  return '暂无符合条件的同学';
});
const emptyDesc = computed(() => {
  if (keyword.value.trim()) return '试试更换筛选条件，或检查姓名 / 学号是否输入正确。';
  if (activeFilter.value === 'pending') return '已通过的同学都已经完成签到，可切换到「已签到」查看记录。';
  if (activeFilter.value === 'checked_in') return '还没有同学完成签到，可切换到「待签到」开始核验。';
  return '换个筛选条件或搜索关键词试试。';
});
const emptyActionText = computed(() => (keyword.value.trim() ? '清空搜索关键词' : activeFilter.value === 'pending' ? '查看已签到名单' : '查看全部报名'));

function categoryEmoji(act) {
  const meta = (act && CATEGORY_META[act.category]) || null;
  return meta ? meta.emoji : '✨';
}
function timeRangeOf(act) {
  if (!act) return '时间待定';
  return formatDateTimeRange(act.startTime, act.endTime) || '时间待定';
}
function waitingCountOf(activityId) {
  return store.registrationsForActivity(activityId).filter((r) => r.status === 'approved' && !r.checkedIn).length;
}
function firstChar(name) {
  const s = String(name || '同').trim();
  return s ? s.slice(0, 1) : '同';
}
function avatarBg(name) {
  const s = String(name || '同');
  let sum = 0;
  for (let i = 0; i < s.length; i += 1) sum += s.charCodeAt(i);
  return AVATAR_BG[sum % AVATAR_BG.length];
}
function timeTextOf(reg) {
  if (!reg) return '';
  if (reg.status === 'checked_in') {
    return '签到于 ' + (formatDateTime(reg.checkedInAt, 'MM月DD日 HH:mm') || '时间未记录');
  }
  if (reg.status === 'approved') {
    return '报名于 ' + (formatDateTime(reg.createdAt, 'MM月DD日 HH:mm') || '时间未记录') + ' · 待现场签到';
  }
  if (reg.status === 'pending') {
    return '报名于 ' + (formatDateTime(reg.createdAt, 'MM月DD日 HH:mm') || '时间未记录') + ' · 等待组织者审核';
  }
  if (reg.status === 'rejected') {
    return '未通过审核' + (reg.reviewReason ? '：' + reg.reviewReason : '');
  }
  if (reg.status === 'cancelled') {
    return '已取消报名' + (reg.cancelledAt ? ' · ' + formatDateTime(reg.cancelledAt, 'MM月DD日 HH:mm') : '');
  }
  return formatDateTime(reg.createdAt, 'MM月DD日 HH:mm') || '';
}

function toast(title) {
  uni.showToast({ title: String(title || ''), icon: 'none', duration: 1800 });
}
function setError(message) {
  errorTip.value = message;
  toast(message);
}
function clearError() {
  if (errorTip.value) errorTip.value = '';
}

function onCodeInput(e) {
  const raw = e && e.detail && e.detail.value !== undefined ? String(e.detail.value) : '';
  const digits = raw.replace(/[^0-9]/g, '').slice(0, 6);
  errorTip.value = '';
  if (successInfo.value) successInfo.value = null;
  if (raw !== digits) {
    // type=number 在 H5 下可能输入 e / + / - / .，强制受控值回写，确保只保留数字
    codeInput.value = '';
    nextTick(() => { codeInput.value = digits; });
  } else {
    codeInput.value = digits;
  }
}
function clearCode() {
  codeInput.value = '';
  errorTip.value = '';
  successInfo.value = null;
  codeFocused.value = false;
}

/** 演示模式：不使用摄像头，只挑选一位待签到的已通过报名并填入其签到码 */
function demoFill() {
  if (!selectedActivity.value) { toast('请先选择活动'); return; }
  const waitingAll = regs.value.filter((r) => r.status === 'approved' && !r.checkedIn);
  const withCode = waitingAll.filter((r) => r.checkinCode !== undefined && r.checkinCode !== null && String(r.checkinCode) !== '');
  if (withCode.length === 0) {
    toast(waitingAll.length > 0 ? '待签到同学暂未生成签到码，请使用名单手动核验' : '当前活动没有待签到的已通过报名');
    return;
  }
  const reg = withCode[0];
  codeInput.value = String(reg.checkinCode);
  errorTip.value = '';
  successInfo.value = null;
  codeFocused.value = false;
  toast('已填入 ' + (reg.name || '该同学') + ' 的签到码，点击「核验签到」');
}

function showSuccess(reg) {
  const timeIso = reg && reg.checkedInAt ? reg.checkedInAt : Date.now();
  successInfo.value = {
    id: reg && reg.id ? reg.id : '',
    name: (reg && reg.name) || '同学',
    studentId: (reg && reg.studentId) || '',
    majorClass: (reg && reg.majorClass) || '',
    time: formatDateTime(timeIso, 'MM月DD日 HH:mm'),
  };
  toast('签到成功 · ' + ((reg && reg.name) || '同学'));
}
function dismissSuccess() {
  successInfo.value = null;
  errorTip.value = '';
}

async function verifyCode() {
  if (verifying.value) return;
  if (!selectedActivity.value) { setError('请先选择要核验的活动'); return; }
  const code = String(codeInput.value || '').trim();
  if (!/^[0-9]{6}$/.test(code)) { setError('请输入 6 位数字签到码'); return; }
  const matches = regs.value.filter((r) => r.checkinCode !== undefined && r.checkinCode !== null && String(r.checkinCode) === code);
  if (matches.length === 0) {
    successInfo.value = null;
    setError('签到码不正确，请核对后重试');
    return;
  }
  // 同一码若存在多条记录，优先匹配待签到的已通过报名
  const match = matches.find((r) => r.status === 'approved' && !r.checkedIn) || matches[0];
  if (match.status === 'checked_in') {
    successInfo.value = null;
    setError('该报名已完成签到，请勿重复操作');
    return;
  }
  if (match.status === 'pending') {
    successInfo.value = null;
    setError('该报名尚未通过审核，不能签到');
    return;
  }
  if (match.status === 'rejected') {
    successInfo.value = null;
    setError('该报名已被驳回，无法签到');
    return;
  }
  if (match.status === 'cancelled') {
    successInfo.value = null;
    setError('该报名已取消，无法签到');
    return;
  }
  if (match.status !== 'approved') {
    successInfo.value = null;
    setError('当前报名状态不可签到');
    return;
  }
  verifying.value = true;
  let res = null;
  try {
    res = await store.checkInRegistration(match.id, code);
  } catch (err) {
    res = { ok: false, message: '核验失败，请稍后重试' };
  }
  verifying.value = false;
  if (res && res.ok) {
    const updated = res.registration || { ...match, checkedInAt: formatDateTime(Date.now(), 'YYYY-MM-DD HH:mm') };
    codeInput.value = '';
    errorTip.value = '';
    showSuccess(updated);
  } else {
    successInfo.value = null;
    setError((res && res.message) || '核验失败，请稍后重试');
  }
}

function switchFilter(key) {
  if (activeFilter.value === key) return;
  activeFilter.value = key;
}
function onSearchInput(e) {
  const raw = e && e.detail && e.detail.value !== undefined ? String(e.detail.value) : '';
  keyword.value = raw;
}
function clearKeyword() {
  keyword.value = '';
}
function resetList() {
  keyword.value = '';
  activeFilter.value = 'pending';
}
function handleEmptyListAction() {
  if (keyword.value.trim()) {
    keyword.value = '';
    return;
  }
  activeFilter.value = activeFilter.value === 'pending' ? 'checked_in' : 'all';
}

function selectActivity(act) {
  if (!act || act.id === selectedId.value) return;
  selectedId.value = act.id;
  codeInput.value = '';
  errorTip.value = '';
  successInfo.value = null;
  verifying.value = false;
  submittingId.value = '';
  activeFilter.value = 'pending';
  keyword.value = '';
}

/** 手动核销：传入报名自身的签到码做校验；若该记录没有签到码则按 store 逻辑视为人工核销 */
function manualCheckIn(reg) {
  if (!reg || submittingId.value) return;
  if (reg.status !== 'approved') { toast('仅待签到的同学可以核销签到'); return; }
  if (!selectedActivity.value || reg.activityId !== selectedActivity.value.id) { toast('该报名不属于当前活动'); return; }
  const rawCode = reg.checkinCode;
  const code = rawCode === undefined || rawCode === null || rawCode === '' ? undefined : String(rawCode);
  uni.showModal({
    title: '确认核销签到',
    content: '确认为 ' + (reg.name || '该同学') + '（学号 ' + (reg.studentId || '—') + '）办理现场签到吗？',
    confirmText: '确认签到',
    cancelText: '再想想',
    confirmColor: '#0FA99A',
    success: async (modalRes) => {
      if (!modalRes.confirm || submittingId.value) return;
      submittingId.value = reg.id;
      let res = null;
      try {
        res = await store.checkInRegistration(reg.id, code);
      } catch (err) {
        res = { ok: false, message: '核销失败，请稍后重试' };
      }
      submittingId.value = '';
      if (res && res.ok) {
        showSuccess(res.registration || { ...reg, checkedInAt: Date.now() });
      } else {
        toast((res && res.message) || '核销失败，请稍后重试');
      }
    },
  });
}

function confirmCancelCheckIn(reg) {
  if (!reg || submittingId.value) return;
  if (reg.status !== 'checked_in') { toast('仅已签到的报名可以撤销签到'); return; }
  uni.showModal({
    title: '撤销签到',
    content: '撤销后，' + (reg.name || '该同学') + ' 将恢复为「已通过 / 待签到」。确定要撤销本次签到吗？',
    confirmText: '撤销签到',
    cancelText: '再想想',
    confirmColor: '#E11D48',
    success: async (modalRes) => {
      if (!modalRes.confirm || submittingId.value) return;
      submittingId.value = reg.id;
      let res = null;
      try {
        res = await store.cancelCheckIn(reg.id);
      } catch (err) {
        res = { ok: false, message: '撤销失败，请稍后重试' };
      }
      submittingId.value = '';
      if (res && res.ok) {
        toast(res.message || '已撤销签到');
        if (successInfo.value && successInfo.value.id === reg.id) successInfo.value = null;
      } else {
        toast((res && res.message) || '撤销失败，请稍后重试');
      }
    },
  });
}

/** 默认选中已发布且已有已通过报名的活动（其次为有已通过报名、有任意报名、列表首项）；onLoad 传入的 id 优先 */
function pickDefault() {
  if (!ready.value) return;
  const list = activities.value;
  if (!list.length) { selectedId.value = ''; return; }
  if (selectedId.value && list.some((a) => a.id === selectedId.value)) return;
  let target = '';
  if (preferId && list.some((a) => a.id === preferId)) target = preferId;
  if (!target) {
    const publishedWithApproved = list.find((a) => a.status === 'published' && store.statsForActivity(a.id).approved > 0);
    if (publishedWithApproved) {
      target = publishedWithApproved.id;
    } else {
      const withApproved = list.find((a) => store.statsForActivity(a.id).approved > 0);
      if (withApproved) {
        target = withApproved.id;
      } else {
        const withAny = list.find((a) => store.registrationsForActivity(a.id).length > 0);
        target = (withAny || list[0]).id;
      }
    }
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
.checkin-page { padding-bottom: calc(44px + env(safe-area-inset-bottom)); background: #F5F7FB; }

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
  animation: checkinSpin 0.8s linear infinite;
  margin-bottom: 14px;
}
.guard-title { font-size: 15px; font-weight: 800; color: #0F172A; }
.guard-desc { font-size: 12px; color: #8A94A6; margin-top: 5px; }
@keyframes checkinSpin { to { transform: rotate(360deg); } }

/* 深色取景框 Hero */
.hero {
  position: relative;
  margin: 0 calc(-1 * var(--page-pad));
  padding: 0 var(--page-pad) 48px;
  border-radius: 0 0 30px 30px;
  overflow: hidden;
  color: #FFFFFF;
  background: linear-gradient(165deg, #070D1D 0%, #0E1B3A 42%, #152F63 100%);
  box-shadow: 0 18px 36px rgba(8, 17, 40, 0.24);
}
.hero-scanlines {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  background-image: linear-gradient(rgba(255, 255, 255, 0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.045) 1px, transparent 1px);
  background-size: 24px 24px;
  opacity: 0.7;
  pointer-events: none;
}
.hero-orb { position: absolute; border-radius: 50%; pointer-events: none; }
.hero-orb--a {
  width: 220px;
  height: 220px;
  top: -110px;
  right: -70px;
  background: radial-gradient(circle at 45% 45%, rgba(47, 107, 255, 0.55), rgba(47, 107, 255, 0) 70%);
}
.hero-orb--b {
  width: 190px;
  height: 190px;
  top: 42%;
  left: -90px;
  background: radial-gradient(circle at 50% 50%, rgba(45, 212, 191, 0.24), rgba(45, 212, 191, 0) 70%);
}
.hero-body { position: relative; z-index: 2; }
.hero-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.live-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 26px;
  padding: 0 10px;
  border-radius: 999px;
  background: rgba(94, 234, 212, 0.1);
  border: 1px solid rgba(94, 234, 212, 0.26);
}
.live-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #5EEAD4;
  box-shadow: 0 0 0 4px rgba(94, 234, 212, 0.14), 0 0 10px rgba(94, 234, 212, 0.9);
  animation: livePulse 1.9s ease-in-out infinite;
}
.live-text { font-size: 9.5px; font-weight: 800; letter-spacing: 1.1px; color: #99F6E4; line-height: 1; }
.hero-date { font-size: 12px; font-weight: 600; color: rgba(255, 255, 255, 0.68); white-space: nowrap; }
@keyframes livePulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

.hero-event { margin-top: 14px; }
.hero-event-title { display: block; font-size: 20px; font-weight: 800; color: #FFFFFF; line-height: 1.35; letter-spacing: 0.2px; }
.hero-event-meta { display: block; margin-top: 3px; font-size: 11.5px; color: rgba(255, 255, 255, 0.62); line-height: 1.5; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.hero-none {
  margin-top: 16px;
  padding: 18px 16px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px dashed rgba(255, 255, 255, 0.2);
  text-align: center;
}
.hero-none-emoji { display: block; font-size: 30px; line-height: 1; margin-bottom: 7px; }
.hero-none-title { display: block; font-size: 14px; font-weight: 800; color: #FFFFFF; }
.hero-none-desc { display: block; margin-top: 4px; font-size: 11.5px; line-height: 1.6; color: rgba(255, 255, 255, 0.58); }

.hero-stats {
  display: flex;
  align-items: center;
  margin-top: 14px;
  padding: 14px 4px 12px;
  border-radius: 20px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.11) 0%, rgba(255, 255, 255, 0.055) 100%);
  border: 1px solid rgba(255, 255, 255, 0.14);
}
.hero-stat { flex: 1; min-width: 0; text-align: center; }
.hero-stat-sep { width: 1px; height: 32px; background: rgba(255, 255, 255, 0.14); flex-shrink: 0; }
.hero-stat-num { display: block; font-size: 28px; font-weight: 800; line-height: 1.15; letter-spacing: -0.5px; color: #FFFFFF; }
.hero-stat-num--teal { color: #5EEAD4; }
.hero-stat-unit { font-size: 15px; font-weight: 800; margin-left: 1px; }
.hero-stat-label { display: block; margin-top: 4px; font-size: 10.5px; color: rgba(255, 255, 255, 0.62); line-height: 1.4; }

.hero-progress { margin-top: 12px; }
.hero-progress-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 7px; }
.hero-progress-label { font-size: 11.5px; font-weight: 600; color: rgba(255, 255, 255, 0.74); letter-spacing: 0.2px; }
.hero-progress-value { font-size: 11.5px; font-weight: 800; color: #99F6E4; }
.hero-progress-track { width: 100%; height: 8px; border-radius: 999px; background: rgba(255, 255, 255, 0.13); overflow: hidden; }
.hero-progress-fill {
  height: 100%;
  min-width: 0;
  border-radius: 999px;
  background: linear-gradient(90deg, #2DD4BF 0%, #5EEAD4 60%, #A7F3D0 100%);
  box-shadow: 0 0 12px rgba(94, 234, 212, 0.45);
  transition: width 0.5s cubic-bezier(0.22, 0.8, 0.24, 1);
}
.hero-progress-hint { display: block; margin-top: 7px; font-size: 10.5px; line-height: 1.55; color: rgba(255, 255, 255, 0.58); }

.hero-chips-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 14px; margin-bottom: 8px; }
.hero-chips-label { font-size: 12px; font-weight: 700; color: rgba(255, 255, 255, 0.86); }
.hero-chips-count { font-size: 10.5px; color: rgba(255, 255, 255, 0.5); white-space: nowrap; }
.hero-scroll { width: 100%; white-space: nowrap; margin: 0 -2px; }
.hero-chips { display: inline-flex; align-items: center; gap: 8px; padding: 2px 2px 4px; }
.hero-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex-shrink: 0;
  height: 36px;
  padding: 0 13px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.13);
  color: rgba(255, 255, 255, 0.78);
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  transition: transform 0.18s ease, opacity 0.18s ease, background 0.2s ease, color 0.2s ease;
}
.hero-chip.is-active {
  background: #FFFFFF;
  border-color: #FFFFFF;
  color: #0F172A;
  font-weight: 800;
  box-shadow: 0 8px 18px rgba(0, 0, 0, 0.22);
}
.hero-chip-emoji { font-size: 13px; line-height: 1; }
.hero-chip-dot { width: 6px; height: 6px; border-radius: 50%; background: #FFB84D; flex-shrink: 0; }
.hero-chip.is-active .hero-chip-dot { background: #F97316; }
.hero-chip--pressed { transform: scale(0.96); opacity: 0.9; }

/* 白卡承接 */
.body { position: relative; z-index: 5; margin-top: -24px; }
.empty-body .empty-card { overflow: hidden; }

.verify-card { padding: 16px 16px 15px; border-radius: 24px; overflow: hidden; background: #FFFFFF; }
.verify-head { display: flex; align-items: center; gap: 10px; }
.verify-icon {
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  border-radius: 13px;
  background: linear-gradient(135deg, #EAF1FF 0%, #E3F8F5 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 19px;
  line-height: 1;
}
.verify-title-texts { flex: 1; min-width: 0; }
.verify-title { display: block; font-size: 16px; font-weight: 800; color: var(--c-text-strong); line-height: 1.35; }
.verify-sub { display: block; margin-top: 2px; font-size: 11px; color: var(--c-text-weak); line-height: 1.5; }

.code-field {
  position: relative;
  display: flex;
  align-items: center;
  height: 62px;
  margin-top: 14px;
  padding: 0 52px 0 10px;
  border-radius: 18px;
  background: #F7F9FD;
  border: 2px solid #E8EEF8;
  transition: border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;
}
.code-field.is-focus { background: #FFFFFF; border-color: #2F6BFF; box-shadow: 0 0 0 4px rgba(47, 107, 255, 0.1); }
.code-field.is-error { background: #FFF8F9; border-color: #FB7185; }
.code-input {
  flex: 1;
  width: 100%;
  height: 56px;
  padding: 0;
  font-size: 24px;
  font-weight: 800;
  letter-spacing: 8px;
  text-align: center;
  color: var(--c-text-strong);
  line-height: 56px;
}
.code-clear {
  position: absolute;
  right: 38px;
  top: 50%;
  width: 28px;
  height: 28px;
  margin-top: -14px;
  border-radius: 50%;
  background: #E9EEF6;
  color: #748095;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 17px;
  font-weight: 700;
  line-height: 1;
}
.code-count {
  position: absolute;
  right: 11px;
  bottom: 7px;
  display: flex;
  align-items: baseline;
  gap: 1px;
  font-size: 9px;
  font-weight: 600;
  color: #A3ADBD;
  line-height: 1;
}
.mini-pressed { transform: scale(0.9); opacity: 0.8; }

.verify-error {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  margin-top: 8px;
  padding: 8px 10px;
  border-radius: 11px;
  background: #FFF1F3;
  border: 1px solid #FFE0E6;
}
.verify-error-ico {
  width: 16px;
  height: 16px;
  margin-top: 1px;
  flex-shrink: 0;
  border-radius: 50%;
  background: #E11D48;
  color: #FFFFFF;
  font-size: 11px;
  font-weight: 800;
  line-height: 16px;
  text-align: center;
}
.verify-error-text { flex: 1; min-width: 0; font-size: 12px; font-weight: 600; color: #BE123C; line-height: 1.5; word-break: break-all; }

.verify-actions { display: flex; align-items: center; gap: 9px; margin-top: 14px; }
.verify-btn {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 48px;
  border-radius: 15px;
  font-size: 14px;
  font-weight: 800;
  line-height: 1;
  white-space: nowrap;
  transition: transform 0.18s ease, opacity 0.18s ease, box-shadow 0.2s ease;
}
.verify-btn--primary {
  flex: 1.08;
  color: #FFFFFF;
  background: linear-gradient(135deg, #2F6BFF 0%, #4F8BFF 100%);
  box-shadow: 0 10px 22px rgba(47, 107, 255, 0.28);
}
.verify-btn--primary.is-disabled { opacity: 0.48; box-shadow: none; }
.verify-btn--ghost { background: #F1F6FF; color: #1F4FD8; border: 1px solid #D7E4FF; }
.verify-btn--pressed { transform: scale(0.97); opacity: 0.9; }
.verify-btn-ico { font-size: 15px; line-height: 1; }

.demo-note {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  margin-top: 10px;
  padding: 8px 10px;
  border-radius: 12px;
  background: #F8FAFD;
  border: 1px dashed #E2E9F4;
}
.demo-tag {
  flex-shrink: 0;
  height: 19px;
  padding: 0 6px;
  border-radius: 6px;
  background: #EEF2F8;
  color: #5B6472;
  font-size: 9.5px;
  font-weight: 800;
  line-height: 19px;
  letter-spacing: 0.2px;
  white-space: nowrap;
}
.demo-text { flex: 1; min-width: 0; font-size: 10.5px; color: var(--c-text-weak); line-height: 1.6; }

/* 绿色成功卡 + 彩带 */
.success-wrap { margin-top: 13px; }
.success-card {
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  color: #FFFFFF;
  background: linear-gradient(135deg, #047857 0%, #059669 42%, #10B981 100%);
  box-shadow: 0 14px 28px rgba(5, 150, 105, 0.26);
}
.success-ribbon {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  background: repeating-linear-gradient(115deg, rgba(255, 255, 255, 0) 0, rgba(255, 255, 255, 0) 18px, rgba(255, 255, 255, 0.075) 18px, rgba(255, 255, 255, 0.075) 36px);
  pointer-events: none;
}
.success-main { position: relative; z-index: 3; display: flex; align-items: center; gap: 12px; padding: 16px 16px 8px; }
.success-check {
  width: 46px;
  height: 46px;
  flex-shrink: 0;
  border-radius: 50%;
  background: #FFFFFF;
  color: #059669;
  font-size: 26px;
  font-weight: 800;
  line-height: 46px;
  text-align: center;
  box-shadow: 0 6px 14px rgba(0, 0, 0, 0.14);
}
.success-texts { flex: 1; min-width: 0; }
.success-title { display: block; font-size: 18px; font-weight: 800; letter-spacing: 0.5px; line-height: 1.3; color: #FFFFFF; }
.success-name { display: block; margin-top: 2px; font-size: 13.5px; font-weight: 700; color: rgba(255, 255, 255, 0.95); line-height: 1.45; }
.success-meta { display: block; margin-top: 2px; font-size: 11px; color: rgba(255, 255, 255, 0.78); line-height: 1.5; }
.success-foot {
  position: relative;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin: 4px 14px 14px;
  padding: 10px 12px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.2);
}
.success-foot-left { min-width: 0; }
.success-time-label { display: block; font-size: 10px; color: rgba(255, 255, 255, 0.75); line-height: 1.4; }
.success-time { display: block; font-size: 13px; font-weight: 700; color: #FFFFFF; line-height: 1.45; }
.success-again {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 32px;
  padding: 0 12px;
  border-radius: 999px;
  background: #FFFFFF;
  color: #047857;
  font-size: 12px;
  font-weight: 800;
  line-height: 1;
}
.success-again--pressed { transform: scale(0.95); opacity: 0.9; }
.success-again-arrow { font-size: 15px; line-height: 1; }

.confetti {
  position: absolute;
  z-index: 2;
  top: -14px;
  width: 6px;
  height: 11px;
  border-radius: 2px;
  opacity: 0;
  pointer-events: none;
  animation: confettiFall 1.5s ease-out both;
}
.confetti.c1 { left: 6%; background: #FDE68A; animation-delay: 0.05s; }
.confetti.c2 { left: 17%; background: #FCA5A5; animation-delay: 0.22s; width: 5px; }
.confetti.c3 { left: 29%; background: #93C5FD; animation-delay: 0.12s; }
.confetti.c4 { left: 42%; background: #F9A8D4; animation-delay: 0.3s; width: 7px; height: 7px; border-radius: 50%; }
.confetti.c5 { left: 55%; background: #A7F3D0; animation-delay: 0.17s; }
.confetti.c6 { left: 67%; background: #FDE68A; animation-delay: 0.36s; width: 5px; }
.confetti.c7 { left: 80%; background: #FCA5A5; animation-delay: 0.1s; }
.confetti.c8 { left: 92%; background: #93C5FD; animation-delay: 0.26s; width: 7px; height: 7px; border-radius: 50%; }
@keyframes confettiFall {
  0% { opacity: 0; transform: translateY(0) rotate(0deg); }
  12% { opacity: 1; }
  72% { opacity: 0.95; }
  100% { opacity: 0; transform: translateY(150px) rotate(460deg); }
}

/* 名单手动核验 */
.list-card { padding: 14px 14px 6px; border-radius: 24px; overflow: hidden; background: #FFFFFF; }
.tabs { display: flex; align-items: center; gap: 6px; padding: 4px; border-radius: 16px; background: #F3F6FB; }
.tab {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 38px;
  border-radius: 12px;
  color: var(--c-text-sub);
  font-size: 12.5px;
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
  transition: background 0.2s ease, color 0.2s ease, box-shadow 0.2s ease, transform 0.18s ease;
}
.tab.is-active { background: #FFFFFF; color: #0F172A; font-weight: 800; box-shadow: 0 4px 12px rgba(31, 54, 110, 0.1); }
.tab-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: #E6ECF6;
  color: #6B7689;
  font-size: 10px;
  font-weight: 800;
  line-height: 1;
}
.tab.is-active .tab-count { background: #EAF1FF; color: #1F4FD8; }
.tab--pressed { transform: scale(0.97); opacity: 0.9; }

.search-box {
  position: relative;
  display: flex;
  align-items: center;
  height: 44px;
  margin-top: 10px;
  padding: 0 12px 0 36px;
  border-radius: 14px;
  background: #F7F9FD;
  border: 1.5px solid transparent;
  transition: border-color 0.2s ease, background 0.2s ease;
}
.search-box.is-focus { background: #FFFFFF; border-color: #BFD4FF; }
.search-ico {
  position: absolute;
  left: 14px;
  top: 50%;
  width: 12px;
  height: 12px;
  margin-top: -7px;
  border: 2px solid #8A94A6;
  border-radius: 50%;
}
.search-ico::after {
  content: '';
  position: absolute;
  right: -4px;
  bottom: -4px;
  width: 2px;
  height: 6px;
  border-radius: 2px;
  background: #8A94A6;
  transform: rotate(-45deg);
}
.search-input { flex: 1; width: 100%; height: 40px; font-size: 13px; color: var(--c-text); }
.search-clear {
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #E9EEF6;
  color: #748095;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  font-weight: 700;
  line-height: 1;
}

.list-summary { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 2px 7px; }
.list-summary-text { font-size: 10.5px; color: var(--c-text-weak); line-height: 1.5; }
.list-reset { flex-shrink: 0; font-size: 10.5px; font-weight: 700; color: var(--c-primary-dark); line-height: 1.5; padding: 2px 0; }

.list-empty { padding: 2px 0 8px; }

.reg-list { padding-bottom: 2px; }
.reg-card { padding: 13px 0 12px; border-bottom: 1px solid #EFF2F8; }
.reg-card:last-child { border-bottom: none; }
.reg-top { display: flex; align-items: center; gap: 10px; }
.reg-avatar {
  width: 42px;
  height: 42px;
  flex-shrink: 0;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 10px rgba(31, 54, 110, 0.14);
}
.reg-avatar-text { font-size: 17px; font-weight: 800; color: #FFFFFF; line-height: 1; }
.reg-info { flex: 1; min-width: 0; }
.reg-name-row { display: flex; align-items: baseline; gap: 6px; min-width: 0; }
.reg-name { flex-shrink: 0; max-width: 58%; font-size: 14px; font-weight: 800; color: var(--c-text-strong); line-height: 1.4; }
.reg-class { flex: 1; min-width: 0; font-size: 10.5px; color: var(--c-text-weak); line-height: 1.4; }
.reg-sub { display: block; margin-top: 2px; font-size: 11px; color: var(--c-text-sub); line-height: 1.5; }

.reg-bottom { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 8px; }
.reg-time-wrap { flex: 1; min-width: 0; display: flex; align-items: flex-start; gap: 5px; }
.reg-time-emoji { flex-shrink: 0; font-size: 11px; line-height: 1.65; }
.reg-time { flex: 1; min-width: 0; font-size: 11px; line-height: 1.6; color: var(--c-text-weak); word-break: break-all; }
.reg-time.is-danger { color: #BE123C; }

.act-btn {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 38px;
  padding: 0 15px;
  border-radius: 12px;
  font-size: 12.5px;
  font-weight: 800;
  line-height: 1;
  white-space: nowrap;
  transition: transform 0.18s ease, opacity 0.18s ease, box-shadow 0.2s ease;
}
.act-btn--check { color: #FFFFFF; background: linear-gradient(135deg, #0FA99A 0%, #16B981 100%); box-shadow: 0 8px 16px rgba(15, 169, 154, 0.24); }
.act-btn--cancel { color: #BE123C; background: #FFF1F3; border: 1px solid #FFD5DD; }
.act-btn--pressed { transform: scale(0.96); opacity: 0.88; }
.act-btn-ico { font-size: 12px; font-weight: 800; line-height: 1; }

.checkin-footer { padding: 20px 0 6px; text-align: center; }
.checkin-footer-text { font-size: 10.5px; letter-spacing: 0.5px; color: #A3ADBD; }

@media (max-width: 345px) {
  .verify-btn { font-size: 12.5px; gap: 4px; }
  .verify-actions { gap: 7px; }
  .hero-stat-num { font-size: 25px; }
  .hero-event-title { font-size: 18px; }
}
</style>
