<template>
  <view class="page page--no-nav signup-page">
    <AppHeader title="活动报名" eyebrow="EVENT SIGN-UP" show-back />

    <!-- 初始化骨架 -->
    <view v-if="!ready" class="signup-skeleton">
      <view class="sk sk-summary"></view>
      <view class="sk sk-steps"></view>
      <view class="sk-form">
        <view class="sk sk-form-title"></view>
        <view class="sk sk-label"></view>
        <view class="sk sk-input"></view>
        <view class="sk sk-label"></view>
        <view class="sk sk-input"></view>
        <view class="sk sk-label"></view>
        <view class="sk sk-input"></view>
        <view class="sk sk-label"></view>
        <view class="sk sk-input"></view>
        <view class="sk sk-submit"></view>
      </view>
    </view>

    <template v-else>
      <!-- 活动摘要小卡 -->
      <view v-if="showSummary" class="summary-card card fade-in">
        <view class="mini-cover" :style="{ background: cover.gradient }">
          <view class="cover-pattern" :class="'pattern-' + cover.pattern"></view>
          <text class="mini-cover-emoji">{{ cover.emoji }}</text>
          <view class="mini-cover-tag"><text>{{ activity.category || '活动' }}</text></view>
        </view>
        <view class="summary-main">
          <text class="summary-title">{{ activity.title }}</text>
          <view class="summary-line">
            <text class="summary-line-icon">🕒</text>
            <text class="summary-line-text">{{ timeRange }}</text>
          </view>
          <view class="summary-line">
            <text class="summary-line-icon">📍</text>
            <text class="summary-line-text">{{ activity.location || '地点待公布' }}</text>
          </view>
          <view class="summary-foot">
            <view class="summary-quota" :class="{ 'is-tight': quotaChipTone === 'tight', 'is-closed': quotaChipTone === 'closed' }">
              <view class="summary-quota-dot"></view>
              <text class="summary-quota-text">{{ quotaChipText }}</text>
            </view>
            <text class="summary-deadline">{{ deadlineChipText }}</text>
          </view>
        </view>
      </view>

      <!-- 步骤条 -->
      <view v-if="showSteps" class="steps-card card fade-in">
        <view v-for="(s, i) in stepItems" :key="s.key" class="step" :class="'is-' + stepStates[i]">
          <view v-if="i < stepItems.length - 1" class="step-line" :class="{ 'is-done': stepStates[i] === 'done' }"></view>
          <view class="step-dot">
            <text v-if="stepStates[i] === 'done'" class="step-check">✓</text>
            <text v-else class="step-num">{{ i + 1 }}</text>
          </view>
          <text class="step-label">{{ s.label }}</text>
          <text class="step-desc">{{ s.desc }}</text>
        </view>
      </view>

      <!-- 游客 / 非学生 / 活动无效 / 不可报名 -->
      <view v-if="isBlockedState" class="blocked-card card fade-in">
        <EmptyState
          :emoji="blockInfo.emoji"
          :title="blockInfo.title"
          :description="blockInfo.description"
          :action-text="blockInfo.actionText"
          @action="handleBlockedAction"
        />
        <view v-if="blockInfo.secondaryText" class="blocked-secondary" hover-class="tap-pressed" @click="handleBlockedSecondary">
          <text class="blocked-secondary-text">{{ blockInfo.secondaryText }}</text>
          <view class="blocked-secondary-arrow"></view>
        </view>
      </view>

      <!-- 已报名（避免重复提交） -->
      <view v-else-if="pageState === 'existing'" class="existing-card card fade-in">
        <EmptyState
          emoji="🎟️"
          title="你已报名此活动"
          :description="existingDesc"
          action-text="查看我的报名"
          @action="goMy"
        />
        <view class="existing-status">
          <StatusBadge :status="existingReg.status" size="md" />
          <text class="existing-status-text">{{ existingStatusHint }}</text>
        </view>
        <view class="existing-actions">
          <view class="existing-link" hover-class="tap-pressed" @click="goDetail">
            <text>返回活动详情</text>
            <view class="existing-link-arrow"></view>
          </view>
        </view>
      </view>

      <!-- 报名成功视图 -->
      <template v-else-if="pageState === 'success'">
        <view class="success-hero fade-in">
          <view class="confetti-layer">
            <view
              v-for="(c, i) in confettiPieces"
              :key="i"
              class="confetti"
              :style="{ left: c.left, top: c.top, width: c.w, height: c.h, backgroundColor: c.color, borderRadius: c.radius, animationDelay: c.delay + 's', animationDuration: c.duration + 's' }"
            ></view>
          </view>
          <view class="success-badge">
            <view class="success-ring success-ring--outer"></view>
            <view class="success-ring success-ring--inner"></view>
            <view class="success-check"><view class="success-check-stroke"></view></view>
          </view>
          <text class="success-title">{{ successTitle }}</text>
          <text class="success-sub">{{ successPending ? '组织者会尽快审核，请耐心等待并留意通知' : '这份心动，已经为你留好位置' }}</text>
          <view class="success-pills">
            <StatusBadge :status="successReg.status" size="md" />
            <view class="success-pill" :class="{ 'is-pending': successPending }">
              <text class="success-pill-icon">{{ successPending ? '⏳' : '✓' }}</text>
              <text>{{ successPending ? '待组织者审核' : '报名已通过' }}</text>
            </view>
          </view>
        </view>

        <view class="success-info card fade-in">
          <view class="success-event">
            <view class="mini-cover mini-cover--sm" :style="{ background: cover.gradient }">
              <view class="cover-pattern" :class="'pattern-' + cover.pattern"></view>
              <text class="mini-cover-emoji">{{ cover.emoji }}</text>
            </view>
            <view class="success-event-main">
              <text class="success-event-title">{{ activity.title }}</text>
              <view class="mini-meta-line">
                <text class="mini-meta-icon">🕒</text>
                <text class="mini-meta-text">{{ timeRange }}</text>
              </view>
              <view class="mini-meta-line">
                <text class="mini-meta-icon">📍</text>
                <text class="mini-meta-text">{{ activity.location || '地点待公布' }}</text>
              </view>
            </view>
          </view>
          <view class="success-divider"></view>
          <view class="success-rows">
            <view class="success-row">
              <text class="success-row-label">报名编号</text>
              <text class="success-row-value success-row-value--num">{{ successReg.id }}</text>
            </view>
            <view class="success-row">
              <text class="success-row-label">报名状态</text>
              <view class="success-row-value"><StatusBadge :status="successReg.status" /></view>
            </view>
            <view class="success-row">
              <text class="success-row-label">报名人</text>
              <text class="success-row-value">{{ successReg.name }} · {{ successReg.studentId }}</text>
            </view>
            <view class="success-row">
              <text class="success-row-label">联系方式</text>
              <text class="success-row-value">{{ successReg.phone }}</text>
            </view>
          </view>
        </view>

        <view class="next-card fade-in">
          <view class="next-head">
            <view class="next-bar"></view>
            <text class="next-title">下一步</text>
            <text class="next-en">WHAT'S NEXT</text>
          </view>
          <view class="next-list">
            <view v-for="(s, i) in successNextSteps" :key="i" class="next-item">
              <view class="next-num"><text>{{ i + 1 }}</text></view>
              <text class="next-text">{{ s }}</text>
            </view>
          </view>
        </view>

        <view class="success-actions">
          <view class="btn btn-primary btn-lg btn-block success-btn" hover-class="btn-pressed" @click="goMy">
            <text>查看我的报名</text>
          </view>
          <view class="btn btn-ghost btn-lg btn-block success-btn" hover-class="btn-pressed" @click="goDetail">
            <text>返回活动详情</text>
          </view>
        </view>
        <text class="success-foot">凭报名记录入场 · 请勿重复提交报名</text>
      </template>

      <!-- 报名表单 -->
      <view v-else class="form-card fade-in">
        <view class="form-head">
          <view class="form-head-left">
            <view class="form-head-bar"></view>
            <text class="form-head-title">报名信息</text>
          </view>
          <text class="form-head-note">带 * 为必填项</text>
        </view>

        <!-- 姓名（只读） -->
        <view class="field">
          <view class="field-head">
            <view class="field-label-line"><text class="field-label">姓名</text><text class="field-req">*</text></view>
            <text class="field-note">🔒 来自校园账号</text>
          </view>
          <view class="field-input field-input--readonly" :class="{ 'is-error': !!errors.name }">
            <text class="readonly-value">{{ form.name || '未填写' }}</text>
            <text class="readonly-badge">只读</text>
          </view>
          <text v-if="errors.name" class="field-error">{{ errors.name }}</text>
        </view>

        <!-- 学号（只读） -->
        <view class="field">
          <view class="field-head">
            <view class="field-label-line"><text class="field-label">学号</text><text class="field-req">*</text></view>
            <text class="field-note">🔒 来自校园账号</text>
          </view>
          <view class="field-input field-input--readonly" :class="{ 'is-error': !!errors.studentId }">
            <text class="readonly-value readonly-value--num">{{ form.studentId || '未填写' }}</text>
            <text class="readonly-badge">只读</text>
          </view>
          <text v-if="errors.studentId" class="field-error">{{ errors.studentId }}</text>
        </view>

        <!-- 学院 -->
        <view class="field">
          <view class="field-head">
            <view class="field-label-line"><text class="field-label">学院</text><text class="field-req">*</text></view>
            <text class="field-note">可修改</text>
          </view>
          <input
            v-model="form.college"
            class="field-input"
            :class="{ 'is-error': !!errors.college }"
            type="text"
            :maxlength="30"
            placeholder="请输入所在学院"
            placeholder-class="input-placeholder"
            @input="onEdit('college')"
            @blur="onBlur('college')"
          />
          <text v-if="errors.college" class="field-error">{{ errors.college }}</text>
        </view>

        <!-- 班级 -->
        <view class="field">
          <view class="field-head">
            <view class="field-label-line"><text class="field-label">班级</text><text class="field-req">*</text></view>
            <text class="field-note">可修改</text>
          </view>
          <input
            v-model="form.majorClass"
            class="field-input"
            :class="{ 'is-error': !!errors.majorClass }"
            type="text"
            :maxlength="30"
            placeholder="请输入专业班级，如 软件工程2402"
            placeholder-class="input-placeholder"
            @input="onEdit('majorClass')"
            @blur="onBlur('majorClass')"
          />
          <text v-if="errors.majorClass" class="field-error">{{ errors.majorClass }}</text>
        </view>

        <!-- 手机号 -->
        <view class="field">
          <view class="field-head">
            <view class="field-label-line"><text class="field-label">手机号</text><text class="field-req">*</text></view>
            <text class="field-note">用于接收活动通知</text>
          </view>
          <input
            :value="form.phone"
            class="field-input"
            :class="{ 'is-error': !!errors.phone }"
            type="number"
            :maxlength="11"
            placeholder="请输入 11 位手机号"
            placeholder-class="input-placeholder"
            @input="onPhoneInput"
            @blur="handlePhoneBlur"
          />
          <text v-if="errors.phone" class="field-error">{{ errors.phone }}</text>
        </view>

        <!-- 备注 -->
        <view class="field field--remark">
          <view class="field-head">
            <view class="field-label-line"><text class="field-label">备注</text><text class="field-optional">选填</text></view>
            <text class="field-count" :class="{ 'is-limit': remarkLength >= 100 }">{{ remarkLength }}/100</text>
          </view>
          <textarea
            :value="form.remark"
            class="field-textarea"
            :class="{ 'is-error': !!errors.remark }"
            :maxlength="100"
            placeholder="告诉我们你的特长、期待，或需要主办方了解的事项"
            placeholder-class="input-placeholder"
            @input="onRemarkInput"
          ></textarea>
          <text v-if="errors.remark" class="field-error">{{ errors.remark }}</text>
        </view>

        <!-- 协议勾选 -->
        <view class="agree-row">
          <view class="agree-box" :class="{ 'is-checked': agreed, 'is-error': !!errors.agree }" hover-class="tap-pressed" @click="toggleAgree">
            <text v-if="agreed" class="agree-check">✓</text>
          </view>
          <view class="agree-text-wrap" @click="toggleAgree">
            <text class="agree-text">我已阅读并同意</text>
            <text class="agree-link" @click.stop="openNotice">《报名须知与个人信息使用说明》</text>
          </view>
        </view>
        <text v-if="errors.agree" class="field-error field-error--agree">{{ errors.agree }}</text>

        <view v-if="activity.auditRequired" class="audit-hint">
          <text class="audit-hint-icon">⏳</text>
          <text class="audit-hint-text">本活动报名需经组织者审核，审核通过后方可参加，请留意审核结果。</text>
        </view>

        <view v-if="submitError" class="submit-alert">
          <view class="submit-alert-icon"><text>!</text></view>
          <view class="submit-alert-body">
            <text class="submit-alert-title">提交未成功</text>
            <text class="submit-alert-text">{{ submitError }}</text>
          </view>
        </view>

        <view
          class="submit-btn"
          :class="{ 'is-loading': submitting }"
          :hover-class="submitting ? 'none' : 'submit-btn--pressed'"
          @click="handleSubmit"
        >
          <view v-if="submitting" class="submit-spinner"></view>
          <text class="submit-btn-text">{{ submitting ? '正在提交报名…' : '提交报名' }}</text>
          <view v-if="!submitting" class="submit-btn-arrow"></view>
        </view>
        <text class="submit-safe">🔒 你的信息仅用于本次活动报名、审核与签到</text>
      </view>
    </template>

    <!-- 报名须知底部弹层 -->
    <view v-if="noticeOpen" class="notice-mask" @click="closeNotice">
      <view class="notice-panel" @click.stop>
        <view class="notice-head">
          <view class="notice-head-texts">
            <text class="notice-eyebrow">BEFORE YOU SIGN UP</text>
            <text class="notice-title">报名须知</text>
          </view>
          <view class="notice-close" hover-class="tap-pressed" @click.stop="closeNotice"><text class="notice-close-x">×</text></view>
        </view>
        <scroll-view class="notice-scroll" scroll-y :show-scrollbar="false">
          <view class="notice-scroll-inner">
            <view v-for="(n, i) in noticeLines" :key="i" class="notice-item">
              <view class="notice-num"><text>{{ numberLabel(i + 1) }}</text></view>
              <text class="notice-text">{{ n }}</text>
            </view>
            <text v-if="!noticeLines.length" class="notice-text">请按主办方现场安排参加活动，如有疑问可联系主办方。</text>
            <view class="notice-privacy">
              <text class="notice-privacy-title">个人信息使用说明</text>
              <text class="notice-privacy-text">提交报名即表示你同意将姓名、学号、学院、班级、手机号及备注用于本次活动的报名、资格审核、现场签到与必要联系。信息仅在本活动范围内使用，请如实填写。</text>
            </view>
          </view>
        </scroll-view>
        <view class="notice-btn" hover-class="notice-btn--pressed" @click="acceptNotice">
          <text>我已阅读并同意</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, reactive, computed } from 'vue';
import { onLoad, onShow, onUnload } from '@dcloudio/uni-app';
import { useAppStore, ROLE_META } from '@/store/app.js';
import { formatDateTime, formatDateTimeRange, relativeDeadline } from '@/utils/format.js';
import { isOccupyingStatus } from '@/utils/status.js';
import AppHeader from '@/components/AppHeader.vue';
import EmptyState from '@/components/EmptyState.vue';
import StatusBadge from '@/components/StatusBadge.vue';

const DEFAULT_GRADIENT = 'linear-gradient(135deg, #1E3A8A 0%, #2F6BFF 55%, #5EA8FF 100%)';
const PHONE_RE = /^1[3-9]\d{9}$/;
const STUDENT_ID_RE = /^[A-Za-z0-9]{6,20}$/;

const confettiPieces = [
  { left: '7%', top: '20%', w: '7px', h: '11px', color: '#2F6BFF', radius: '2px', delay: 0.05, duration: 3.0 },
  { left: '14%', top: '12%', w: '8px', h: '8px', color: '#FFC94D', radius: '50%', delay: 0.5, duration: 2.8 },
  { left: '21%', top: '24%', w: '5px', h: '12px', color: '#16C7A8', radius: '3px', delay: 1.0, duration: 3.2 },
  { left: '28%', top: '8%', w: '8px', h: '8px', color: '#F26B93', radius: '50%', delay: 0.25, duration: 2.9 },
  { left: '75%', top: '9%', w: '7px', h: '11px', color: '#8B5CF6', radius: '2px', delay: 0.7, duration: 3.1 },
  { left: '82%', top: '21%', w: '8px', h: '8px', color: '#FF8A5B', radius: '50%', delay: 0.15, duration: 2.7 },
  { left: '89%', top: '11%', w: '6px', h: '12px', color: '#2F6BFF', radius: '3px', delay: 1.2, duration: 3.3 },
  { left: '94%', top: '26%', w: '7px', h: '7px', color: '#FFC94D', radius: '50%', delay: 0.85, duration: 2.8 },
  { left: '60%', top: '7%', w: '5px', h: '10px', color: '#16C7A8', radius: '2px', delay: 1.45, duration: 3.0 },
  { left: '38%', top: '6%', w: '6px', h: '6px', color: '#FF8A5B', radius: '50%', delay: 1.7, duration: 2.6 },
  { left: '10%', top: '32%', w: '5px', h: '9px', color: '#F26B93', radius: '2px', delay: 1.9, duration: 3.2 },
  { left: '84%', top: '33%', w: '5px', h: '10px', color: '#FFC94D', radius: '2px', delay: 1.55, duration: 2.9 },
];

const store = useAppStore();
store.init();

const ready = ref(false);
const id = ref('');
const nowTick = ref(Date.now());
let alive = true;
let submitTimer = null;

const form = reactive({
  name: '',
  studentId: '',
  college: '',
  majorClass: '',
  phone: '',
  remark: '',
});
const errors = reactive({
  name: '',
  studentId: '',
  college: '',
  majorClass: '',
  phone: '',
  remark: '',
  agree: '',
});
const agreed = ref(false);
const submitting = ref(false);
const submitError = ref('');
const successReg = ref(null);
const noticeOpen = ref(false);

// ------------------------------------------------------------------ 基础数据
const activity = computed(() => {
  if (!id.value) return null;
  const act = store.getActivity(id.value);
  return act && act.status === 'published' ? act : null;
});
const user = computed(() => store.currentUser);
const role = computed(() => (user.value ? user.value.role : 'guest'));
const roleLabel = computed(() => {
  const meta = ROLE_META[role.value];
  return meta ? meta.label : '当前';
});

const cover = computed(() => {
  const c = (activity.value && activity.value.cover) || {};
  return {
    gradient: c.gradient || DEFAULT_GRADIENT,
    emoji: c.emoji || '✨',
    pattern: c.pattern || 'glow',
    kicker: c.kicker || 'SHIGUANG CAMPUS · 校园活动',
  };
});

const info = computed(() => {
  nowTick.value;
  return activity.value ? store.getRemaining(activity.value) : null;
});
const timeRange = computed(() => (activity.value ? formatDateTimeRange(activity.value.startTime, activity.value.endTime) : ''));
const remarkLength = computed(() => (form.remark || '').length);

const isTight = computed(() => {
  const i = info.value;
  const act = activity.value;
  if (!i || !act) return false;
  const cap = Math.max(0, Number(act.capacity) || 0);
  return cap > 0 && i.remaining > 0 && i.remaining / cap <= 0.2;
});

const quotaChipTone = computed(() => {
  const i = info.value;
  if (!i) return 'closed';
  if (!i.canSignup) return 'closed';
  return isTight.value ? 'tight' : 'normal';
});
const quotaChipText = computed(() => {
  const i = info.value;
  if (!i) return '';
  if (i.canSignup) {
    if (isTight.value) return '名额紧张 · 仅剩 ' + i.remaining + ' 席';
    return '余 ' + i.remaining + ' 席 / 共 ' + i.occupied + ' 人已报名';
  }
  return i.stateLabel || '暂不可报名';
});
const deadlineChipText = computed(() => {
  if (!activity.value) return '';
  return relativeDeadline(activity.value.registrationDeadline, nowTick.value);
});

// ------------------------------------------------------------------ 我的报名记录
const myRegs = computed(() => {
  const u = user.value;
  if (!u || u.role !== 'student' || !activity.value) return [];
  return (store.registrations || [])
    .filter((r) => r.activityId === activity.value.id && r.userId === u.id)
    .slice()
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
});
const existingReg = computed(() => myRegs.value.find((r) => isOccupyingStatus(r.status)) || null);

const pageState = computed(() => {
  if (successReg.value) return 'success';
  const act = activity.value;
  if (!act) return 'invalid';
  const u = user.value;
  if (!u) return 'login';
  if (u.role !== 'student') return 'role';
  if (existingReg.value) return 'existing';
  const i = info.value;
  if (!i) return 'unavailable';
  if (i.isEnded) return 'ended';
  if (i.isDeadlinePassed) return i.isStarted ? 'started' : 'closed';
  if (i.isStarted) return 'started';
  if (i.isFull) return 'full';
  if (!i.canSignup) return 'unavailable';
  return 'form';
});

const BLOCKED_STATES = ['invalid', 'login', 'role', 'ended', 'started', 'closed', 'full', 'unavailable'];
const isBlockedState = computed(() => BLOCKED_STATES.indexOf(pageState.value) !== -1);
const showSummary = computed(() => ready.value && !!activity.value && pageState.value !== 'success');
const showSteps = computed(() => !isBlockedState.value && ['form', 'existing', 'success'].indexOf(pageState.value) !== -1);

const blockInfo = computed(() => {
  const state = pageState.value;
  const u = user.value;
  if (state === 'invalid') {
    return {
      emoji: '🔎', title: '活动不存在或已下架',
      description: '这场活动可能已被删除、下架或尚未正式发布，暂时无法报名。去大厅看看其他精彩活动吧。',
      actionText: '返回活动大厅', action: 'hall', secondaryText: '', secondaryAction: '',
    };
  }
  if (state === 'login') {
    return {
      emoji: '🔐', title: '登录后即可报名',
      description: '请选择学生演示账号登录，填写报名信息，锁定你的活动席位。',
      actionText: '去登录', action: 'login', secondaryText: '返回活动详情', secondaryAction: 'detail',
    };
  }
  if (state === 'role') {
    return {
      emoji: '🎓', title: '仅学生账号可以报名',
      description: '当前登录的是' + roleLabel.value + '账号，无法提交学生报名。请切换到学生账号后重试。',
      actionText: '切换为学生账号', action: 'login', secondaryText: '返回活动详情', secondaryAction: 'detail',
    };
  }
  if (state === 'ended') {
    return {
      emoji: '🌙', title: '活动已结束',
      description: '这场活动已经结束，感谢关注。去大厅看看其他正在进行的精彩活动吧。',
      actionText: '去大厅逛逛', action: 'hall', secondaryText: '返回活动详情', secondaryAction: 'detail',
    };
  }
  if (state === 'started') {
    return {
      emoji: '🎬', title: '活动已开始',
      description: '活动正在进行中，不再接受新的报名。可以关注主办方的后续活动，或去大厅看看其他精彩。',
      actionText: '返回活动详情', action: 'detail', secondaryText: '去大厅逛逛', secondaryAction: 'hall',
    };
  }
  if (state === 'closed') {
    return {
      emoji: '⏳', title: '报名已截止',
      description: '很遗憾，本次活动的报名通道已经关闭。下次记得早点报名，或去大厅看看其他活动吧。',
      actionText: '返回活动详情', action: 'detail', secondaryText: '去大厅逛逛', secondaryAction: 'hall',
    };
  }
  if (state === 'full') {
    return {
      emoji: '🔒', title: '名额已满',
      description: '当前报名名额已全部占满，可以关注主办方的后续活动，或返回大厅看看其他精彩。',
      actionText: '去大厅看看', action: 'hall', secondaryText: '返回活动详情', secondaryAction: 'detail',
    };
  }
  if (state === 'unavailable') {
    return {
      emoji: '📋', title: '当前暂不可报名',
      description: '活动状态可能刚刚发生变化，请返回活动详情查看最新信息，或去大厅看看其他活动。',
      actionText: '返回活动详情', action: 'detail', secondaryText: '去大厅逛逛', secondaryAction: 'hall',
    };
  }
  return {
    emoji: '✨', title: '报名信息准备中', description: '请稍候，或返回活动详情重新进入报名页。',
    actionText: '返回活动详情', action: 'detail', secondaryText: '', secondaryAction: '',
  };
});

const existingDesc = computed(() => {
  const reg = existingReg.value;
  if (!reg) return '';
  if (reg.status === 'pending') return '你的报名信息已提交，正在等待组织者审核。审核结果可在「我的报名」中查看，请耐心等待。';
  if (reg.status === 'approved') return '你已成功报名这场活动，请按时参加。报名凭证与签到码可在「我的报名」中查看。';
  if (reg.status === 'checked_in') return '你已经完成签到参加这场活动啦，感谢你的到来。详细信息可在「我的报名」中查看。';
  return '你已报名这场活动，详细信息可在「我的报名」中查看。';
});
const existingStatusHint = computed(() => {
  const reg = existingReg.value;
  if (!reg) return '';
  if (reg.status === 'pending') return '待组织者审核，请留意后续通知';
  if (reg.status === 'approved') return '报名已通过，请准时参加活动';
  if (reg.status === 'checked_in') return '已签到，感谢参与';
  return '';
});

// ------------------------------------------------------------------ 步骤条
const successPending = computed(() => !!(successReg.value && successReg.value.status === 'pending'));

const stepItems = computed(() => {
  const state = pageState.value;
  if (state === 'success' || state === 'existing') {
    const reg = state === 'success' ? successReg.value : existingReg.value;
    const pending = !!(reg && reg.status === 'pending');
    return [
      { key: 'form', label: '填写信息', desc: '资料已提交' },
      { key: 'review', label: '资格审核', desc: pending ? '组织者审核中' : '审核已完成' },
      { key: 'done', label: '报名成功', desc: pending ? '待审核通过' : '报名已成功' },
    ];
  }
  return [
    { key: 'form', label: '填写信息', desc: '确认报名资料' },
    { key: 'review', label: '资格审核', desc: '组织者确认' },
    { key: 'done', label: '报名成功', desc: '凭凭证入场' },
  ];
});
const stepStates = computed(() => {
  const state = pageState.value;
  if (state === 'success') {
    return successPending.value ? ['done', 'active', 'todo'] : ['done', 'done', 'active'];
  }
  if (state === 'existing') {
    const pending = !!(existingReg.value && existingReg.value.status === 'pending');
    return pending ? ['done', 'active', 'todo'] : ['done', 'done', 'done'];
  }
  return ['active', 'todo', 'todo'];
});

// ------------------------------------------------------------------ 表单初始化与校验
function fillFormFromUser() {
  const u = store.currentUser;
  form.name = u && u.role === 'student' && u.name ? String(u.name) : '';
  form.studentId = u && u.role === 'student' && u.studentId ? String(u.studentId) : '';
  form.college = u && u.role === 'student' && u.college ? String(u.college) : '';
  form.majorClass = u && u.role === 'student' ? String(u.majorClass || u.className || '') : '';
  form.phone = u && u.role === 'student' && u.phone ? String(u.phone) : '';
  form.remark = '';
}

function validateField(field) {
  let msg = '';
  if (field === 'name') {
    msg = String(form.name || '').trim().length < 2 ? '请填写真实姓名（至少 2 个字）' : '';
  } else if (field === 'studentId') {
    msg = STUDENT_ID_RE.test(String(form.studentId || '').trim()) ? '' : '学号格式不正确，请输入 6–20 位数字或字母';
  } else if (field === 'college') {
    msg = String(form.college || '').trim() ? '' : '请填写所在学院';
  } else if (field === 'majorClass') {
    msg = String(form.majorClass || '').trim() ? '' : '请填写专业班级';
  } else if (field === 'phone') {
    const v = String(form.phone || '').trim();
    if (!v) msg = '请填写手机号';
    else if (!PHONE_RE.test(v)) msg = '手机号格式不正确，请输入 11 位大陆手机号';
  } else if (field === 'remark') {
    msg = String(form.remark || '').trim().length > 100 ? '备注不能超过 100 个字' : '';
  } else if (field === 'agree') {
    msg = agreed.value ? '' : '请先阅读并同意《报名须知与个人信息使用说明》';
  }
  errors[field] = msg;
  return !msg;
}

function validateAll() {
  const fields = ['name', 'studentId', 'college', 'majorClass', 'phone', 'remark', 'agree'];
  let ok = true;
  fields.forEach((f) => {
    const valid = validateField(f);
    if (!valid) ok = false;
  });
  return ok;
}

const firstError = computed(() => {
  const order = ['name', 'studentId', 'college', 'majorClass', 'phone', 'remark', 'agree'];
  for (let i = 0; i < order.length; i += 1) {
    if (errors[order[i]]) return errors[order[i]];
  }
  return '';
});

function clearSubmitError() {
  if (submitError.value) submitError.value = '';
}
function onEdit(field) {
  if (errors[field]) errors[field] = '';
  clearSubmitError();
}
function onBlur(field) {
  if (submitting.value) return;
  validateField(field);
}
function handlePhoneBlur() {
  onBlur('phone');
}
function onPhoneInput(e) {
  const raw = e && e.detail && e.detail.value !== undefined ? String(e.detail.value) : '';
  form.phone = raw.replace(/[^0-9]/g, '').slice(0, 11);
  onEdit('phone');
}
function onRemarkInput(e) {
  const raw = e && e.detail && e.detail.value !== undefined ? String(e.detail.value) : '';
  form.remark = raw.slice(0, 100);
  onEdit('remark');
}

function toggleAgree() {
  agreed.value = !agreed.value;
  if (agreed.value) {
    errors.agree = '';
    clearSubmitError();
  }
}
function openNotice() {
  noticeOpen.value = true;
}
function closeNotice() {
  noticeOpen.value = false;
}
function acceptNotice() {
  agreed.value = true;
  errors.agree = '';
  clearSubmitError();
  noticeOpen.value = false;
}

// ------------------------------------------------------------------ 提交
function handleSubmit() {
  if (submitting.value) return;
  clearSubmitError();
  if (!validateAll()) {
    uni.showToast({ title: firstError.value || '请检查报名信息', icon: 'none' });
    return;
  }
  submitting.value = true;
  if (submitTimer) clearTimeout(submitTimer);
  submitTimer = setTimeout(async () => {
    submitTimer = null;
    if (!alive) return;
    let res = null;
    try {
      const payload = {
        name: String(form.name || '').trim(),
        studentId: String(form.studentId || '').trim(),
        college: String(form.college || '').trim(),
        majorClass: String(form.majorClass || '').trim(),
        phone: String(form.phone || '').trim(),
        remark: String(form.remark || '').trim(),
      };
      res = await store.registerActivity(id.value, payload);
    } catch (err) {
      res = { ok: false, message: '报名提交失败，请稍后重试' };
    }
    submitting.value = false;
    nowTick.value = Date.now();
    if (res && res.ok && res.registration) {
      successReg.value = res.registration;
      uni.pageScrollTo({ scrollTop: 0, duration: 240 });
      return;
    }
    const msg = (res && res.message) || '报名提交失败，请稍后重试';
    submitError.value = msg;
    uni.showToast({ title: msg, icon: 'none' });
  }, 360);
}

// ------------------------------------------------------------------ 跳转
function goMy() {
  uni.reLaunch({ url: '/pages/my/my' });
}
function goDetail() {
  const aid = id.value || (activity.value && activity.value.id) || '';
  if (!aid) {
    uni.reLaunch({ url: '/pages/hall/hall' });
    return;
  }
  uni.redirectTo({
    url: '/pages/activity/detail?id=' + encodeURIComponent(aid),
    fail: () => { uni.reLaunch({ url: '/pages/hall/hall' }); },
  });
}
function goHall() {
  uni.reLaunch({ url: '/pages/hall/hall' });
}
function goLogin() {
  uni.reLaunch({ url: '/pages/login/login' });
}
function runAction(action) {
  if (action === 'hall') { goHall(); return; }
  if (action === 'login') { goLogin(); return; }
  if (action === 'detail') { goDetail(); return; }
  if (action === 'my') { goMy(); return; }
}
function handleBlockedAction() {
  runAction(blockInfo.value.action);
}
function handleBlockedSecondary() {
  runAction(blockInfo.value.secondaryAction);
}

// ------------------------------------------------------------------ 须知内容与成功引导
const noticeLines = computed(() => {
  const raw = activity.value ? activity.value.notices : null;
  if (Array.isArray(raw)) return raw.map((s) => String(s === null || s === undefined ? '' : s).trim()).filter(Boolean);
  if (typeof raw === 'string') return raw.split(/\r?\n+/).map((s) => s.replace(/^[\s•·\-*]+/, '').trim()).filter(Boolean);
  return [];
});
function numberLabel(n) {
  return n < 10 ? '0' + n : String(n);
}

const successTitle = computed(() => (successPending.value ? '报名已提交，等待组织者审核' : '报名成功'));
const successNextSteps = computed(() => {
  const reg = successReg.value;
  const act = activity.value;
  if (!reg || !act) return [];
  if (reg.status === 'pending') {
    return [
      '等待审核：组织者会尽快审核你的报名信息，请保持手机畅通。',
      '查看结果：审核结果与电子报名凭证可在「我的报名」中查看。',
      '准时参加：审核通过后请按活动时间准时到场，并在现场签到入场。',
    ];
  }
  const when = formatDateTime(act.startTime, 'MM月DD日 HH:mm');
  const where = act.location || '活动地点';
  return [
    '保存凭证：报名凭证与签到码可在「我的报名」中查看，请提前截图保存。',
    '准时到场：请于 ' + when + ' 前往 ' + where + '，建议提前 15 分钟入场。',
    '温馨提示：如行程有变，请在报名截止前取消报名，把名额留给其他同学。',
  ];
});

// ------------------------------------------------------------------ 生命周期
onLoad((options) => {
  alive = true;
  ready.value = false;
  try {
    store.init();
  } catch (err) {
    // store 自身有兜底；忽略此处异常，后续状态会给出友好引导
  }
  let decoded = options && options.id ? String(options.id) : '';
  try {
    decoded = decodeURIComponent(decoded);
  } catch (err) {
    // 保留原值
  }
  id.value = decoded;
  nowTick.value = Date.now();
  successReg.value = null;
  submitError.value = '';
  submitting.value = false;
  noticeOpen.value = false;
  agreed.value = false;
  Object.keys(errors).forEach((k) => { errors[k] = ''; });
  fillFormFromUser();
  ready.value = true;
});

onShow(() => {
  nowTick.value = Date.now();
});

onUnload(() => {
  alive = false;
  if (submitTimer) {
    clearTimeout(submitTimer);
    submitTimer = null;
  }
});
</script>

<style scoped>
.signup-page {
  background: linear-gradient(180deg, #EDF3FF 0px, #F4F7FC 250px, #F5F7FB 430px);
  padding-bottom: calc(36px + env(safe-area-inset-bottom));
}

/* ---------------- 骨架 ---------------- */
.signup-skeleton { padding-top: 6px; }
.sk { background: #E4EBF5; border-radius: 12px; animation: skPulse 1.25s ease-in-out infinite; }
.sk-summary { height: 136px; border-radius: 22px; }
.sk-steps { height: 92px; margin-top: 12px; border-radius: 20px; }
.sk-form { margin-top: 12px; padding: 17px 16px; border-radius: 24px; background: #FFFFFF; box-shadow: 0 10px 30px rgba(37, 70, 140, 0.06); }
.sk-form-title { width: 100px; height: 18px; margin-bottom: 16px; }
.sk-label { width: 56px; height: 11px; margin-top: 14px; border-radius: 6px; }
.sk-input { height: 46px; margin-top: 7px; border-radius: 14px; }
.sk-submit { height: 52px; margin-top: 22px; border-radius: 16px; }
@keyframes skPulse {
  0%, 100% { opacity: 0.55; }
  50% { opacity: 1; }
}

/* ---------------- 活动摘要 ---------------- */
.summary-card {
  display: flex; align-items: stretch; gap: 12px; margin-top: 6px; padding: 10px;
  background: #FFFFFF; border-radius: 22px; border: 1px solid rgba(226, 232, 240, 0.65);
  box-shadow: 0 10px 28px rgba(37, 70, 140, 0.08);
}
.mini-cover {
  position: relative; overflow: hidden; width: 92px; height: 116px; flex-shrink: 0;
  border-radius: 16px; display: flex; align-items: center; justify-content: center;
  box-shadow: 0 6px 14px rgba(31, 54, 110, 0.14);
}
.mini-cover-emoji { position: relative; z-index: 1; font-size: 40px; line-height: 1; transform: rotate(-5deg); filter: drop-shadow(0 5px 8px rgba(10, 18, 40, 0.22)); }
.mini-cover-tag {
  position: absolute; z-index: 2; left: 8px; bottom: 8px; height: 20px; padding: 0 7px; border-radius: 6px;
  background: rgba(10, 18, 40, 0.28); border: 1px solid rgba(255, 255, 255, 0.18);
  color: rgba(255, 255, 255, 0.95); font-size: 9.5px; font-weight: 700; line-height: 20px; white-space: nowrap;
}
.summary-main { flex: 1; min-width: 0; display: flex; flex-direction: column; padding: 3px 2px 2px 0; }
.summary-title {
  margin-top: 0; font-size: 14.5px; font-weight: 800; line-height: 1.45; color: #0F172A;
  display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; word-break: break-word;
}
.summary-line { display: flex; align-items: flex-start; gap: 4px; margin-top: 4px; }
.summary-line-icon { flex-shrink: 0; font-size: 10px; line-height: 1.65; }
.summary-line-text { flex: 1; min-width: 0; font-size: 11px; line-height: 1.55; color: #68758C; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.summary-foot { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 4px 8px; margin-top: auto; padding-top: 6px; }
.summary-quota { display: inline-flex; align-items: center; gap: 4px; height: 22px; padding: 0 8px; border-radius: 999px; background: #EAF1FF; color: #1F4FD8; }
.summary-quota-dot { width: 5px; height: 5px; flex-shrink: 0; border-radius: 50%; background: currentColor; }
.summary-quota-text { font-size: 10px; font-weight: 700; line-height: 1; white-space: nowrap; }
.summary-quota.is-tight { background: #FFF4E3; color: #C2410C; }
.summary-quota.is-closed { background: #EEF1F6; color: #64748B; }
.summary-deadline { font-size: 10px; font-weight: 700; line-height: 1.4; color: #7B8AA1; white-space: nowrap; }

/* ---------------- 步骤条 ---------------- */
.steps-card {
  display: flex; align-items: flex-start; margin-top: 12px; padding: 14px 6px 12px;
  background: #FFFFFF; border-radius: 20px; border: 1px solid rgba(226, 232, 240, 0.65);
  box-shadow: 0 8px 24px rgba(37, 70, 140, 0.06);
}
.step { position: relative; flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; text-align: center; }
.step-line { position: absolute; top: 12px; left: calc(50% + 18px); right: calc(-50% + 18px); height: 2px; border-radius: 2px; background: #E6ECF4; }
.step-line.is-done { background: #9ADFC6; }
.step-dot {
  position: relative; z-index: 1; width: 26px; height: 26px; border-radius: 50%; box-sizing: border-box;
  display: flex; align-items: center; justify-content: center;
  background: #FFFFFF; border: 2px solid #DCE4EF; color: #94A0B4;
  font-size: 11px; font-weight: 800; line-height: 1;
  transition: background 0.2s ease, border-color 0.2s ease, color 0.2s ease;
}
.step.is-active .step-dot { background: linear-gradient(135deg, #2F6BFF 0%, #4F8BFF 100%); border-color: transparent; color: #FFFFFF; box-shadow: 0 5px 12px rgba(47, 107, 255, 0.28); }
.step.is-done .step-dot { background: #E8F8F1; border-color: #8FDCC0; color: #0F8F6F; }
.step-check { font-size: 12px; font-weight: 900; line-height: 1; margin-top: -1px; }
.step-label { margin-top: 7px; font-size: 11.5px; font-weight: 700; line-height: 1.4; color: #8A94A6; white-space: nowrap; }
.step.is-active .step-label { color: #1F4FD8; font-weight: 800; }
.step.is-done .step-label { color: #0F8F6F; font-weight: 800; }
.step-desc { margin-top: 2px; max-width: 100%; font-size: 9.5px; line-height: 1.4; color: #A3AEC0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.step.is-active .step-desc { color: #5B8CFF; }
.step.is-done .step-desc { color: #62A58D; }

/* ---------------- 引导 / 空状态 ---------------- */
.blocked-card {
  margin-top: 12px; padding: 14px 10px 16px; background: #FFFFFF; border-radius: 26px;
  border: 1px solid rgba(226, 232, 240, 0.65); box-shadow: 0 12px 32px rgba(37, 70, 140, 0.08);
}
.blocked-secondary { display: flex; align-items: center; justify-content: center; gap: 4px; height: 40px; margin: -6px 0 2px; color: #5B6B85; font-size: 12px; font-weight: 700; }
.blocked-secondary-text { line-height: 1; }
.blocked-secondary-arrow { width: 5px; height: 5px; margin-left: 1px; border-top: 1.6px solid #7B8AA1; border-right: 1.6px solid #7B8AA1; transform: rotate(45deg); }

.existing-card {
  margin-top: 12px; padding: 8px 10px 18px; background: #FFFFFF; border-radius: 26px;
  border: 1px solid rgba(226, 232, 240, 0.65); box-shadow: 0 12px 32px rgba(37, 70, 140, 0.08);
}
.existing-status { display: flex; flex-direction: column; align-items: center; gap: 6px; margin-top: -14px; padding: 0 16px; }
.existing-status-text { font-size: 12px; line-height: 1.6; color: #5B6472; text-align: center; }
.existing-actions { display: flex; justify-content: center; margin-top: 14px; }
.existing-link { display: inline-flex; align-items: center; gap: 4px; height: 40px; padding: 0 16px; border-radius: 999px; background: #F6F8FC; border: 1px solid #E9EEF5; color: #3D4C66; font-size: 12.5px; font-weight: 700; line-height: 1; transition: transform 0.18s ease, opacity 0.18s ease; }
.existing-link-arrow { width: 5px; height: 5px; margin-left: 1px; border-top: 1.6px solid #7B8AA1; border-right: 1.6px solid #7B8AA1; transform: rotate(45deg); }

/* ---------------- 报名表单 ---------------- */
.form-card {
  margin-top: 12px; padding: 17px 16px 16px; background: #FFFFFF; border-radius: 24px;
  border: 1px solid rgba(226, 232, 240, 0.65); box-shadow: 0 10px 30px rgba(37, 70, 140, 0.07);
}
.form-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 15px; }
.form-head-left { display: flex; align-items: center; gap: 7px; }
.form-head-bar { width: 4px; height: 15px; border-radius: 4px; background: linear-gradient(180deg, #2F6BFF 0%, #0FA99A 100%); }
.form-head-title { font-size: 16px; font-weight: 800; line-height: 1.4; color: #0F172A; }
.form-head-note { font-size: 10px; line-height: 1.4; color: #98A3B5; }

.field { margin-bottom: 15px; }
.field--remark { margin-bottom: 13px; }
.field-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 7px; }
.field-label-line { display: flex; align-items: center; }
.field-label { font-size: 12.5px; font-weight: 700; line-height: 1.4; color: #24324A; }
.field-req { margin-left: 3px; font-size: 12.5px; font-weight: 800; line-height: 1.4; color: #E11D48; }
.field-optional { margin-left: 6px; padding: 1px 6px; border-radius: 6px; background: #F0F3F8; color: #7B879B; font-size: 9.5px; font-weight: 700; line-height: 1.5; }
.field-note { display: flex; align-items: center; gap: 3px; font-size: 10px; line-height: 1.4; color: #98A3B5; white-space: nowrap; }
.field-count { font-size: 10.5px; font-weight: 700; line-height: 1.4; color: #98A3B5; font-variant-numeric: tabular-nums; }
.field-count.is-limit { color: #D97706; }

.field-input {
  width: 100%; height: 48px; padding: 0 13px; box-sizing: border-box;
  border-radius: 14px; background: #F6F8FC; border: 1px solid #E9EEF5;
  font-size: 15px; color: #0F172A; line-height: 1.4;
  transition: border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;
}
.field-input:focus { background: #FFFFFF; border-color: #7FA5FF; box-shadow: 0 0 0 3px rgba(47, 107, 255, 0.08); }
.field-input.is-error { background: #FFF8F9; border-color: #F0718A; box-shadow: 0 0 0 3px rgba(225, 29, 72, 0.06); }
.field-input--readonly { display: flex; align-items: center; justify-content: space-between; gap: 8px; background: #F0F3F8; border-color: #EDF1F6; }
.field-input--readonly:focus { background: #F0F3F8; border-color: #EDF1F6; box-shadow: none; }
.field-input--readonly.is-error { background: #FFF8F9; border-color: #F0718A; box-shadow: 0 0 0 3px rgba(225, 29, 72, 0.06); }
.readonly-value { flex: 1; min-width: 0; font-size: 15px; font-weight: 700; line-height: 1.4; color: #4B586E; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.readonly-value--num { letter-spacing: 0.3px; font-variant-numeric: tabular-nums; }
.readonly-badge { flex-shrink: 0; padding: 2px 6px; border-radius: 6px; background: #E4E9F1; color: #7B879B; font-size: 9.5px; font-weight: 700; line-height: 1.4; }

.field-textarea {
  width: 100%; height: 102px; padding: 11px 13px; box-sizing: border-box;
  border-radius: 14px; background: #F6F8FC; border: 1px solid #E9EEF5;
  font-size: 14.5px; line-height: 1.65; color: #0F172A;
  transition: border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;
}
.field-textarea:focus { background: #FFFFFF; border-color: #7FA5FF; box-shadow: 0 0 0 3px rgba(47, 107, 255, 0.08); }
.field-textarea.is-error { background: #FFF8F9; border-color: #F0718A; box-shadow: 0 0 0 3px rgba(225, 29, 72, 0.06); }

.field-error { display: block; margin-top: 6px; font-size: 11.5px; line-height: 1.5; color: #E11D48; word-break: break-word; }
.field-error--agree { padding-left: 28px; }

.agree-row { display: flex; align-items: flex-start; gap: 8px; padding: 2px 0; }
.agree-box {
  width: 20px; height: 20px; flex-shrink: 0; margin-top: 1px; box-sizing: border-box;
  border-radius: 50%; border: 1.8px solid #C6D0DE; background: #FFFFFF;
  display: flex; align-items: center; justify-content: center;
  transition: transform 0.18s ease, background 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
}
.agree-box.is-checked { background: linear-gradient(135deg, #2F6BFF 0%, #4F8BFF 100%); border-color: transparent; box-shadow: 0 4px 10px rgba(47, 107, 255, 0.24); }
.agree-box.is-error { border-color: #F0718A; background: #FFF8F9; }
.agree-box.is-checked .agree-check { color: #FFFFFF; }
.agree-check { font-size: 12px; font-weight: 900; line-height: 1; margin-top: -1px; animation: agreePop 0.24s ease both; }
@keyframes agreePop { from { transform: scale(0.4); opacity: 0; } to { transform: scale(1); opacity: 1; } }
.agree-text-wrap { flex: 1; min-width: 0; font-size: 12px; line-height: 1.65; color: #5B6472; word-break: break-word; }
.agree-text { color: #5B6472; }
.agree-link { color: #1F4FD8; font-weight: 700; }

.audit-hint { display: flex; align-items: flex-start; gap: 6px; margin-top: 12px; padding: 9px 11px; border-radius: 12px; background: #FFF9EF; border: 1px solid #FBEBCF; }
.audit-hint-icon { flex-shrink: 0; font-size: 12px; line-height: 1.55; }
.audit-hint-text { flex: 1; min-width: 0; font-size: 11px; font-weight: 600; line-height: 1.6; color: #996515; }

.submit-alert { display: flex; align-items: flex-start; gap: 9px; margin-top: 13px; padding: 11px 12px; border-radius: 14px; background: #FFF5F6; border: 1px solid #FFD9DF; }
.submit-alert-icon { width: 18px; height: 18px; flex-shrink: 0; margin-top: 1px; border-radius: 50%; background: #E11D48; display: flex; align-items: center; justify-content: center; }
.submit-alert-icon text { color: #FFFFFF; font-size: 11px; font-weight: 800; line-height: 1; }
.submit-alert-body { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.submit-alert-title { display: block; font-size: 12px; font-weight: 800; line-height: 1.5; color: #BE123C; }
.submit-alert-text { display: block; margin-top: 2px; font-size: 11.5px; line-height: 1.6; color: #A8354C; word-break: break-word; }

.submit-btn {
  display: flex; align-items: center; justify-content: center; gap: 6px; height: 52px; margin-top: 16px;
  border-radius: 16px; background: linear-gradient(135deg, #2F6BFF 0%, #4F8BFF 100%); color: #FFFFFF;
  box-shadow: 0 10px 24px rgba(47, 107, 255, 0.28);
  transition: transform 0.18s ease, opacity 0.18s ease;
  -webkit-tap-highlight-color: transparent;
}
.submit-btn.is-loading { opacity: 0.8; }
.submit-btn--pressed { transform: scale(0.975); opacity: 0.92; }
.submit-btn-text { font-size: 15px; font-weight: 800; letter-spacing: 0.5px; line-height: 1.2; }
.submit-btn-arrow { width: 7px; height: 7px; margin-left: 1px; border-top: 2px solid #FFFFFF; border-right: 2px solid #FFFFFF; transform: rotate(45deg); }
.submit-spinner { width: 15px; height: 15px; box-sizing: border-box; border-radius: 50%; border: 2px solid rgba(255, 255, 255, 0.35); border-top-color: #FFFFFF; animation: submitSpin 0.8s linear infinite; }
@keyframes submitSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
.submit-safe { display: block; margin-top: 11px; text-align: center; font-size: 10.5px; line-height: 1.5; color: #98A3B5; }

/* ---------------- 成功视图 ---------------- */
.success-hero {
  position: relative; overflow: hidden; margin-top: 12px; padding: 24px 18px 20px; border-radius: 26px;
  background: linear-gradient(165deg, #EAF3FF 0%, #EFF8FF 42%, #E9FBF5 100%);
  border: 1px solid rgba(255, 255, 255, 0.9); box-shadow: 0 12px 32px rgba(37, 70, 140, 0.08);
  display: flex; flex-direction: column; align-items: center; text-align: center;
}
.confetti-layer { position: absolute; left: 0; top: 0; right: 0; bottom: 0; overflow: hidden; pointer-events: none; }
.confetti { position: absolute; display: block; opacity: 0; animation-name: confettiFall; animation-timing-function: cubic-bezier(0.22, 0.6, 0.36, 1); animation-iteration-count: infinite; animation-fill-mode: both; }
@keyframes confettiFall {
  0% { opacity: 0; transform: translate3d(0, -26px, 0) rotate(0deg) scale(0.6); }
  12% { opacity: 1; }
  55% { opacity: 0.95; }
  100% { opacity: 0; transform: translate3d(0, 210px, 0) rotate(400deg) scale(1); }
}
.success-badge {
  position: relative; z-index: 2; width: 88px; height: 88px; border-radius: 50%;
  background: rgba(255, 255, 255, 0.82); display: flex; align-items: center; justify-content: center;
  box-shadow: 0 16px 34px rgba(47, 107, 255, 0.16);
  animation: successBadgeIn 0.62s cubic-bezier(0.22, 1.28, 0.36, 1) both;
}
.success-ring { position: absolute; border-radius: 50%; pointer-events: none; }
.success-ring--outer { width: 114px; height: 114px; border: 1.5px dashed rgba(47, 107, 255, 0.26); animation: successRingSpin 16s linear infinite; }
.success-ring--inner { width: 98px; height: 98px; border: 1.5px solid rgba(255, 255, 255, 0.9); }
.success-check {
  position: relative; z-index: 2; width: 54px; height: 54px; border-radius: 50%;
  background: linear-gradient(135deg, #2F6BFF 0%, #19B8AA 100%);
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 10px 20px rgba(47, 107, 255, 0.3);
}
.success-check-stroke {
  width: 23px; height: 12px; margin-top: -3px; border-left: 3.5px solid #FFFFFF; border-bottom: 3.5px solid #FFFFFF;
  border-radius: 2px; transform-origin: 50% 50%;
  animation: successCheckIn 0.46s 0.3s cubic-bezier(0.22, 1.4, 0.36, 1) both;
}
@keyframes successBadgeIn {
  0% { opacity: 0; transform: scale(0.5); }
  62% { opacity: 1; transform: scale(1.06); }
  100% { opacity: 1; transform: scale(1); }
}
@keyframes successRingSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
@keyframes successCheckIn {
  from { opacity: 0; transform: rotate(-45deg) translate(1px, -2px) scale(0); }
  to { opacity: 1; transform: rotate(-45deg) translate(1px, -2px) scale(1); }
}
.success-title { position: relative; z-index: 2; margin-top: 20px; font-size: 21px; font-weight: 900; line-height: 1.42; letter-spacing: 0.2px; color: #0F172A; }
.success-sub { position: relative; z-index: 2; margin-top: 6px; font-size: 12px; line-height: 1.65; color: #64748B; }
.success-pills { position: relative; z-index: 2; display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.success-pill { display: inline-flex; align-items: center; gap: 4px; height: 28px; padding: 0 12px; border-radius: 999px; background: #E8F7EE; color: #15803D; font-size: 11.5px; font-weight: 700; line-height: 1; }
.success-pill.is-pending { background: #FFF5E5; color: #B45309; }
.success-pill-icon { font-size: 11px; line-height: 1; }

.success-info { margin-top: 12px; padding: 14px; background: #FFFFFF; border-radius: 24px; border: 1px solid rgba(226, 232, 240, 0.65); box-shadow: 0 10px 28px rgba(37, 70, 140, 0.07); }
.success-event { display: flex; align-items: center; gap: 12px; }
.mini-cover--sm { width: 64px; height: 72px; border-radius: 14px; }
.mini-cover--sm .mini-cover-emoji { font-size: 30px; }
.success-event-main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.success-event-title { margin-bottom: 3px; font-size: 14px; font-weight: 800; line-height: 1.45; color: #0F172A; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; word-break: break-word; }
.mini-meta-line { display: flex; align-items: flex-start; gap: 4px; margin-top: 3px; }
.mini-meta-icon { flex-shrink: 0; font-size: 10px; line-height: 1.6; }
.mini-meta-text { flex: 1; min-width: 0; font-size: 11px; line-height: 1.55; color: #68758C; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.success-divider { height: 1px; margin: 13px 0 11px; background: rgba(226, 232, 240, 0.8); }
.success-rows { display: flex; flex-direction: column; }
.success-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 5px 0; }
.success-row-label { flex-shrink: 0; font-size: 11.5px; line-height: 1.6; color: #8A94A6; }
.success-row-value { flex: 1; min-width: 0; text-align: right; font-size: 12px; font-weight: 700; line-height: 1.6; color: #24324A; word-break: break-all; }
.success-row-value--num { font-size: 11.5px; letter-spacing: 0.2px; font-variant-numeric: tabular-nums; }

.next-card { margin-top: 12px; padding: 15px 15px 14px; border-radius: 24px; background: linear-gradient(150deg, #FFFFFF 0%, #F8FBFF 100%); border: 1px solid rgba(226, 232, 240, 0.7); box-shadow: 0 8px 24px rgba(37, 70, 140, 0.05); }
.next-head { display: flex; align-items: center; gap: 7px; margin-bottom: 11px; }
.next-bar { width: 4px; height: 14px; border-radius: 4px; background: linear-gradient(180deg, #2F6BFF 0%, #0FA99A 100%); }
.next-title { font-size: 15px; font-weight: 800; line-height: 1.4; color: #0F172A; }
.next-en { margin-left: auto; font-size: 8.5px; font-weight: 800; letter-spacing: 1.5px; line-height: 1.4; color: #A3AEC0; }
.next-list { display: flex; flex-direction: column; }
.next-item { display: flex; align-items: flex-start; gap: 9px; }
.next-item + .next-item { margin-top: 9px; }
.next-num { width: 20px; height: 20px; flex-shrink: 0; margin-top: 1px; border-radius: 50%; background: #EAF1FF; color: #1F4FD8; display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 800; line-height: 1; font-variant-numeric: tabular-nums; }
.next-text { flex: 1; min-width: 0; font-size: 12px; line-height: 1.72; color: #4B586E; word-break: break-word; }

.success-actions { margin-top: 18px; }
.success-btn { width: 100%; min-height: 50px; border-radius: 16px; box-sizing: border-box; }
.success-actions .success-btn + .success-btn { margin-top: 10px; }
.success-foot { display: block; margin-top: 14px; text-align: center; font-size: 10.5px; line-height: 1.5; color: #98A3B5; }

/* ---------------- 须知底部弹层 ---------------- */
.notice-mask { position: fixed; left: 0; top: 0; right: 0; bottom: 0; z-index: 100; background: rgba(15, 23, 42, 0.52); display: flex; align-items: flex-end; justify-content: center; animation: maskIn 0.22s ease both; }
.notice-panel { width: 100%; max-width: var(--app-width); padding: 18px 20px calc(16px + env(safe-area-inset-bottom)); background: #FFFFFF; border-radius: 28px 28px 0 0; box-shadow: 0 -18px 44px rgba(15, 23, 42, 0.22); box-sizing: border-box; animation: panelUp 0.3s cubic-bezier(0.22, 0.8, 0.24, 1) both; }
.notice-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; margin-bottom: 10px; }
.notice-head-texts { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.notice-eyebrow { font-size: 9px; font-weight: 800; letter-spacing: 1.4px; line-height: 1.4; color: #2F6BFF; }
.notice-title { margin-top: 2px; font-size: 18px; font-weight: 900; line-height: 1.4; color: #0F172A; }
.notice-close { width: 32px; height: 32px; flex-shrink: 0; border-radius: 50%; background: #F2F5FA; display: flex; align-items: center; justify-content: center; transition: transform 0.18s ease, opacity 0.18s ease; }
.notice-close-x { font-size: 20px; font-weight: 400; line-height: 1; color: #7B879B; margin-top: -2px; }
.notice-scroll { height: 42vh; min-height: 170px; max-height: 340px; }
.notice-scroll-inner { padding: 4px 2px 8px; }
.notice-item { display: flex; align-items: flex-start; gap: 9px; }
.notice-item + .notice-item { margin-top: 10px; }
.notice-num { width: 22px; height: 22px; flex-shrink: 0; margin-top: 1px; border-radius: 50%; background: #FFF3E3; color: #C2670E; display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 800; line-height: 1; font-variant-numeric: tabular-nums; }
.notice-text { flex: 1; min-width: 0; font-size: 13px; line-height: 1.72; color: #42506A; word-break: break-word; }
.notice-privacy { margin-top: 14px; padding: 11px 12px; border-radius: 14px; background: #F4F8FF; border: 1px solid #E6EFFB; }
.notice-privacy-title { display: block; font-size: 12px; font-weight: 800; line-height: 1.5; color: #1F4FD8; }
.notice-privacy-text { display: block; margin-top: 4px; font-size: 11.5px; line-height: 1.72; color: #5B6B85; }
.notice-btn { display: flex; align-items: center; justify-content: center; height: 50px; margin-top: 14px; border-radius: 16px; background: linear-gradient(135deg, #2F6BFF 0%, #4F8BFF 100%); color: #FFFFFF; font-size: 14.5px; font-weight: 800; letter-spacing: 0.3px; box-shadow: 0 10px 24px rgba(47, 107, 255, 0.26); transition: transform 0.18s ease, opacity 0.18s ease; }
.notice-btn--pressed { transform: scale(0.98); opacity: 0.92; }
@keyframes maskIn { from { opacity: 0; } to { opacity: 1; } }
@keyframes panelUp { from { opacity: 0.6; transform: translateY(28px); } to { opacity: 1; transform: translateY(0); } }

@media (max-width: 350px) {
  .success-title { font-size: 19px; }
  .step-label { font-size: 11px; }
  .step-desc { font-size: 9px; }
  .mini-cover { width: 84px; height: 112px; }
  .summary-title { font-size: 13.5px; }
}
</style>
