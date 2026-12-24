<template>
  <view class="page editor-page">
    <!-- 身份校验中 -->
    <view v-if="!authorized" class="guard-wrap">
      <view class="guard-card">
        <view v-if="!denied" class="guard-spinner"></view>
        <text v-else class="guard-emoji">🔐</text>
        <text class="guard-title">{{ denied ? '仅组织者可以发布活动' : '正在确认组织者身份…' }}</text>
        <text class="guard-desc">{{ denied ? '即将为你跳转到登录页，请选择「组织者」演示身份。' : '请稍候，编辑器马上就好' }}</text>
        <view v-if="denied" class="btn btn-primary btn-sm guard-btn" hover-class="btn-pressed" @click="goLoginNow">去登录页</view>
      </view>
    </view>

    <template v-else>
      <AppHeader :title="pageTitle" eyebrow="ORGANIZER STUDIO" :subtitle="pageSubtitle" show-back />

      <!-- 状态不可编辑 / 活动不存在 -->
      <view v-if="mode === 'locked' || mode === 'error'" class="state-wrap fade-in">
        <view class="state-card card">
          <EmptyState :emoji="stateInfo.emoji" :title="stateInfo.title" :description="stateInfo.description" action-text="返回工作台" @action="goWorkbench" />
        </view>
      </view>

      <view v-else class="editor-body">
        <!-- 发布身份 -->
        <view class="org-strip fade-in">
          <view class="org-avatar"><text>{{ orgAvatar }}</text></view>
          <view class="org-texts">
            <text class="org-line">以 <text class="org-strong">{{ organizerName }}</text> 的身份{{ isEdit ? '编辑活动' : '发布活动' }}</text>
            <text class="org-sub">{{ currentOrganization || '校园活动组织者' }}<text v-if="isEdit"> · {{ editStatusText }}</text></text>
          </view>
          <view class="org-pill"><text>{{ isEdit ? '编辑中' : '新建' }}</text></view>
        </view>

        <view v-if="initialRejectReason" class="reject-banner fade-in">
          <text class="rb-title">❗ 上次审核被驳回</text>
          <text class="rb-text">{{ initialRejectReason }}</text>
          <text class="rb-hint">按原因修改后，可直接保存草稿或重新提交审核。</text>
        </view>

        <!-- 封面实时预览 -->
        <view class="cover-preview fade-up" :style="{ background: cover.gradient, color: cover.accent || '#FFFFFF' }">
          <view class="cover-pattern" :class="'pattern-' + (cover.pattern || 'glow')"></view>
          <view class="cp-top">
            <text class="cp-kicker">{{ cover.kicker || 'SHIGUANG CAMPUS · 校园活动' }}</text>
            <view class="cp-cat glass"><text>{{ form.category || '活动分类' }}</text></view>
          </view>
          <view class="cp-emoji-wrap"><text class="cp-emoji">{{ cover.emoji || '✨' }}</text></view>
          <view class="cp-bottom">
            <text class="cp-title">{{ form.title.trim() || '你的活动标题' }}</text>
            <view class="cp-meta-row"><text class="cp-meta-item">🗓 {{ previewTimeText }}</text></view>
            <view class="cp-meta-row"><text class="cp-meta-item">📍 {{ form.location.trim() || '活动地点' }}</text></view>
          </view>
        </view>

        <!-- 封面主题 -->
        <view class="theme-head">
          <text class="theme-label">封面主题</text>
          <text class="theme-hint">选一个最贴合活动气质的主视觉</text>
        </view>
        <scroll-view scroll-x class="theme-scroll" :show-scrollbar="false">
          <view class="theme-row">
            <view v-for="t in themes" :key="t.key" class="theme-item" :class="{ 'is-active': selectedThemeKey === t.key }" hover-class="tap-pressed" @click="selectTheme(t)">
              <view class="theme-swatch" :style="{ background: t.gradient }">
                <view class="cover-pattern" :class="'pattern-' + t.pattern"></view>
                <text class="theme-emoji">{{ t.emoji }}</text>
                <view v-if="selectedThemeKey === t.key" class="theme-check"><text>✓</text></view>
              </view>
              <text class="theme-name">{{ t.name }}</text>
            </view>
          </view>
        </scroll-view>

        <!-- 基本信息 -->
        <view class="form-card card">
          <view class="fc-head">
            <view class="fc-icon fc-icon--blue"><text>📝</text></view>
            <view class="fc-titles"><text class="fc-title">基本信息</text><text class="fc-sub">告诉同学们这是一场什么活动</text></view>
          </view>
          <view class="form-item">
            <view class="label-row"><text class="form-label">活动标题<text class="req">*</text></text><text class="counter num">{{ form.title.length }}/40</text></view>
            <input class="form-input" :class="{ 'is-error': errors.title }" v-model="form.title" placeholder="例如：星火杯 · 校园歌手大赛决赛" placeholder-class="input-placeholder" maxlength="40" @input="clearError('title')" />
            <text v-if="errors.title" class="form-error">{{ errors.title }}</text>
          </view>
          <view class="form-item">
            <view class="label-row"><text class="form-label">副标题 / 一句话亮点</text><text class="counter num">{{ form.subtitle.length }}/60</text></view>
            <input class="form-input" v-model="form.subtitle" placeholder="用一句话勾起好奇心（选填）" placeholder-class="input-placeholder" maxlength="60" />
          </view>
          <view class="two-col">
            <view class="col-item">
              <text class="form-label">活动分类<text class="req">*</text></text>
              <picker mode="selector" :range="categoryOptions" :value="categoryIndex" @change="onCategoryChange">
                <view class="select-box" :class="{ 'is-error': errors.category }">
                  <text class="select-emoji">{{ categoryEmoji }}</text>
                  <text class="select-text">{{ form.category || '请选择' }}</text>
                  <view class="select-arrow"></view>
                </view>
              </picker>
              <text v-if="errors.category" class="form-error">{{ errors.category }}</text>
            </view>
            <view class="col-item">
              <text class="form-label">活动标签</text>
              <input class="form-input" v-model="form.tag" placeholder="如：热门讲座" placeholder-class="input-placeholder" maxlength="10" />
            </view>
          </view>
        </view>

        <!-- 时间与地点 -->
        <view class="form-card card">
          <view class="fc-head">
            <view class="fc-icon fc-icon--teal"><text>🗓️</text></view>
            <view class="fc-titles"><text class="fc-title">时间与地点</text><text class="fc-sub">报名截止需早于活动开始，且晚于当前时间</text></view>
          </view>
          <view class="form-item">
            <text class="form-label">活动开始<text class="req">*</text></text>
            <view class="dt-row">
              <picker class="dt-pick" mode="date" :value="form.startDate" @change="onPick('startDate', $event)">
                <view class="dt-box" :class="{ 'is-error': errors.start }"><text class="dt-ico">📅</text><text class="dt-text num">{{ form.startDate || '开始日期' }}</text></view>
              </picker>
              <picker class="dt-pick dt-pick--time" mode="time" :value="form.startClock" @change="onPick('startClock', $event)">
                <view class="dt-box" :class="{ 'is-error': errors.start }"><text class="dt-ico">🕖</text><text class="dt-text num">{{ form.startClock || '时间' }}</text></view>
              </picker>
            </view>
            <text v-if="errors.start" class="form-error">{{ errors.start }}</text>
          </view>
          <view class="form-item">
            <text class="form-label">活动结束<text class="req">*</text></text>
            <view class="dt-row">
              <picker class="dt-pick" mode="date" :value="form.endDate" @change="onPick('endDate', $event)">
                <view class="dt-box" :class="{ 'is-error': errors.end }"><text class="dt-ico">📅</text><text class="dt-text num">{{ form.endDate || '结束日期' }}</text></view>
              </picker>
              <picker class="dt-pick dt-pick--time" mode="time" :value="form.endClock" @change="onPick('endClock', $event)">
                <view class="dt-box" :class="{ 'is-error': errors.end }"><text class="dt-ico">🕘</text><text class="dt-text num">{{ form.endClock || '时间' }}</text></view>
              </picker>
            </view>
            <text v-if="errors.end" class="form-error">{{ errors.end }}</text>
          </view>
          <view class="form-item">
            <text class="form-label">报名截止<text class="req">*</text></text>
            <view class="dt-row">
              <picker class="dt-pick" mode="date" :value="form.deadlineDate" @change="onPick('deadlineDate', $event)">
                <view class="dt-box" :class="{ 'is-error': errors.deadline }"><text class="dt-ico">⏰</text><text class="dt-text num">{{ form.deadlineDate || '截止日期' }}</text></view>
              </picker>
              <picker class="dt-pick dt-pick--time" mode="time" :value="form.deadlineClock" @change="onPick('deadlineClock', $event)">
                <view class="dt-box" :class="{ 'is-error': errors.deadline }"><text class="dt-ico">🕕</text><text class="dt-text num">{{ form.deadlineClock || '时间' }}</text></view>
              </picker>
            </view>
            <text v-if="errors.deadline" class="form-error">{{ errors.deadline }}</text>
            <text v-else class="form-hint">报名截止后不再接受新报名，建议预留 1 天以上</text>
          </view>
          <view class="form-item">
            <text class="form-label">活动地点<text class="req">*</text></text>
            <view class="loc-box" :class="{ 'is-error': errors.location }">
              <text class="loc-ico">📍</text>
              <input class="loc-input" v-model="form.location" placeholder="例如：大学生活动中心 · 星光剧场" placeholder-class="input-placeholder" maxlength="40" @input="clearError('location')" />
            </view>
            <text v-if="errors.location" class="form-error">{{ errors.location }}</text>
          </view>
          <view class="form-item">
            <text class="form-label">人数上限<text class="req">*</text></text>
            <view class="cap-row">
              <view class="cap-btn" hover-class="cap-btn--pressed" @click="stepCapacity(-5)"><text class="cap-sign">−</text></view>
              <view class="cap-input-wrap" :class="{ 'is-error': errors.capacity }">
                <input class="cap-input num" type="number" v-model="form.capacity" placeholder="60" placeholder-class="input-placeholder" maxlength="6" @input="clearError('capacity')" />
                <text class="cap-unit">人</text>
              </view>
              <view class="cap-btn" hover-class="cap-btn--pressed" @click="stepCapacity(5)"><text class="cap-sign">＋</text></view>
            </view>
            <text v-if="errors.capacity" class="form-error">{{ errors.capacity }}</text>
            <text v-else class="form-hint">每次可增减 5 人，也可直接输入；待审核报名同样占用名额</text>
          </view>
          <view class="audit-row">
            <view class="audit-icon"><text>🛡️</text></view>
            <view class="audit-texts">
              <text class="audit-title">报名需审核</text>
              <text class="audit-desc">{{ form.auditRequired ? '开启后，同学报名进入待审核，需你通过才算报名成功' : '关闭后，同学报名自动通过，无需人工审核' }}</text>
            </view>
            <switch :checked="form.auditRequired" color="#2F6BFF" @change="onAuditChange" />
          </view>
        </view>

        <!-- 活动详情 -->
        <view class="form-card card">
          <view class="fc-head">
            <view class="fc-icon fc-icon--violet"><text>📖</text></view>
            <view class="fc-titles"><text class="fc-title">活动详情</text><text class="fc-sub">写得越具体，同学报名越安心</text></view>
          </view>
          <view class="form-item">
            <view class="label-row"><text class="form-label">活动介绍</text><text class="counter num">{{ form.description.length }}/1200</text></view>
            <textarea class="form-textarea ta" v-model="form.description" placeholder="介绍活动背景、流程与参与收获，空行可分段" placeholder-class="input-placeholder" maxlength="1200" auto-height />
            <text class="form-hint">支持多段，保存后按段落展示</text>
          </view>
          <view class="form-item">
            <view class="label-row"><text class="form-label">活动亮点</text><text class="counter num">已识别 {{ highlightCount }} 条</text></view>
            <textarea class="form-textarea ta" v-model="form.highlights" placeholder="每行一条亮点，例如：主题分享：一线嘉宾带来真实案例" placeholder-class="input-placeholder" maxlength="500" auto-height />
            <text class="form-hint">每行一条，保存后以列表形式展示</text>
          </view>
          <view class="form-item form-item--last">
            <view class="label-row"><text class="form-label">报名须知</text><text class="counter num">已识别 {{ noticeCount }} 条</text></view>
            <textarea class="form-textarea ta" v-model="form.notices" placeholder="每行一条须知，例如：请提前 10 分钟到场签到" placeholder-class="input-placeholder" maxlength="600" auto-height />
            <text class="form-hint">每行一条，提醒同学到场时间与取消规则</text>
          </view>
        </view>

        <!-- 更多信息 -->
        <view class="form-card card">
          <view class="fc-head">
            <view class="fc-icon fc-icon--warm"><text>✨</text></view>
            <view class="fc-titles"><text class="fc-title">更多信息</text><text class="fc-sub">选填，完善后活动信息更完整</text></view>
          </view>
          <view class="form-item">
            <text class="form-label">参与对象</text>
            <input class="form-input" v-model="form.targetAudience" placeholder="例如：全校师生、零基础友好" placeholder-class="input-placeholder" maxlength="30" />
          </view>
          <view class="form-item form-item--last">
            <text class="form-label">联系信息</text>
            <input class="form-input" v-model="form.contact" placeholder="例如：星火社团 顾言 13912345678" placeholder-class="input-placeholder" maxlength="40" />
          </view>
        </view>

        <view class="form-foot-note"><text>请确保活动信息真实合规，提交审核后由管理员把关。</text></view>
      </view>

      <BottomNav active="editor" />

      <!-- 底部双按钮 -->
      <view v-if="mode === 'form'" class="action-bar">
        <view class="ab-inner">
          <view class="ab-btn ab-btn--draft" :class="{ 'is-disabled': !!submitting }" hover-class="ab-btn--pressed" @click="handleSave(false)">
            <text class="ab-btn-ico">📝</text>
            <text class="ab-btn-label">{{ submitting === 'draft' ? '保存中…' : '保存草稿' }}</text>
          </view>
          <view class="ab-btn ab-btn--submit" :class="{ 'is-disabled': !!submitting }" hover-class="ab-btn--pressed" @click="handleSave(true)">
            <text class="ab-btn-ico">🚀</text>
            <text class="ab-btn-label">{{ submitting === 'submit' ? '提交中…' : '提交审核' }}</text>
          </view>
        </view>
      </view>
    </template>
  </view>
</template>

<script setup>
import { ref, reactive, computed } from 'vue';
import { onLoad, onShow, onUnload } from '@dcloudio/uni-app';
import { useAppStore } from '@/store/app.js';
import { ACTIVITY_CATEGORIES, CATEGORY_META } from '@/utils/status.js';
import AppHeader from '@/components/AppHeader.vue';
import BottomNav from '@/components/BottomNav.vue';
import EmptyState from '@/components/EmptyState.vue';

const store = useAppStore();

const WORKBENCH_URL = '/pages/organizer/workbench/workbench';
const LOGIN_URL = '/pages/login/login';

const COVER_THEMES = [
  { key: 'ocean', name: '星海蓝', emoji: '🌌', gradient: 'linear-gradient(135deg, #142B6F 0%, #2F6BFF 52%, #5BA8FF 100%)', accent: '#BBD8FF', kicker: 'SHIGUANG CAMPUS · 校园活动', pattern: 'glow' },
  { key: 'violet', name: '暮光紫', emoji: '🔮', gradient: 'linear-gradient(135deg, #2E1065 0%, #7C3AED 52%, #C084FC 100%)', accent: '#EDE0FF', kicker: 'SHIGUANG CAMPUS · 校园活动', pattern: 'dots' },
  { key: 'aurora', name: '极光青', emoji: '🌿', gradient: 'linear-gradient(135deg, #0B3D3A 0%, #0F8F82 48%, #6EE7B7 100%)', accent: '#D8FFE2', kicker: 'SHIGUANG CAMPUS · 校园活动', pattern: 'waves' },
  { key: 'sunset', name: '落日橙', emoji: '🌅', gradient: 'linear-gradient(135deg, #7C2D12 0%, #EA580C 50%, #FBBF24 100%)', accent: '#FFE8C7', kicker: 'SHIGUANG CAMPUS · 校园活动', pattern: 'rings' },
  { key: 'sakura', name: '樱粉霞', emoji: '🌸', gradient: 'linear-gradient(135deg, #831843 0%, #DB2777 50%, #FB923C 100%)', accent: '#FFE1EC', kicker: 'SHIGUANG CAMPUS · 校园活动', pattern: 'glow' },
  { key: 'forest', name: '森野绿', emoji: '🏕️', gradient: 'linear-gradient(135deg, #14532D 0%, #16A34A 52%, #86EFAC 100%)', accent: '#DCFCE7', kicker: 'SHIGUANG CAMPUS · 校园活动', pattern: 'diagonal' },
  { key: 'ink', name: '墨夜黑', emoji: '🎬', gradient: 'linear-gradient(135deg, #0F172A 0%, #334155 55%, #64748B 100%)', accent: '#E2E8F0', kicker: 'SHIGUANG CAMPUS · 校园活动', pattern: 'grid' },
  { key: 'candy', name: '棉花糖', emoji: '🍭', gradient: 'linear-gradient(135deg, #1E3A8A 0%, #6366F1 45%, #F472B6 100%)', accent: '#FFE4F3', kicker: 'SHIGUANG CAMPUS · 校园活动', pattern: 'dots' },
];
const themes = COVER_THEMES;

const DEFAULT_DESC = [
  '本次活动面向全校同学开放，希望通过主题分享、互动体验与自由交流，让大家在轻松的氛围中收获知识、结识伙伴。',
  '活动流程与具体安排请以现场工作人员指引为准，期待与你相见。',
].join('\n');
const DEFAULT_HIGHLIGHTS = [
  '主题分享：干货满满的内容，带你快速了解活动主题',
  '互动体验：动手参与，在实践与交流中收获乐趣',
  '自由交流：结识志同道合的朋友，留下属于你的校园记忆',
].join('\n');
const DEFAULT_NOTICES = [
  '请提前 10 分钟到场签到，活动开始后请保持安静并将手机调至静音。',
  '如需取消报名，请在报名截止前操作，把名额留给其他同学。',
  '请遵守现场工作人员的安排，文明参与活动。',
].join('\n');

const STATE_TEXT = {
  pending_review: { emoji: '⏳', title: '活动正在审核中，暂不可编辑', description: '管理员审核通过后即可上架；审核期间如需调整内容，请等待审核结果。' },
  approved: { emoji: '🎉', title: '活动已通过审核，等待上架', description: '请回到工作台点击「立即上架」，上架后学生即可看见并报名。已通过审核的活动暂不支持编辑。' },
  published: { emoji: '📢', title: '活动已发布，暂不可编辑', description: '已发布的活动请先在工作台将其下架；如下线后仍需修改内容，可删除后重新创建活动。' },
  offline: { emoji: '📦', title: '活动已下架，不支持再次编辑', description: '已下线的活动不支持编辑或重新上架。你可以回到工作台删除它，或新建一场活动。' },
  forbidden: { emoji: '🔒', title: '无权编辑该活动', description: '这场活动不在你的名下，请返回工作台管理自己的活动。' },
  unknown: { emoji: '🔒', title: '当前状态暂不可编辑', description: '请返回工作台查看活动的最新状态。' },
};
const NOT_FOUND = { emoji: '🔍', title: '活动不存在或已被删除', description: '没有找到这场活动，可能已被删除。请返回工作台查看你名下的活动列表。' };

const mode = ref('form');
const activityId = ref('');
const lockKey = ref('');
const authorized = ref(false);
const denied = ref(false);
const submitting = ref('');
const initialRejectReason = ref('');
const errors = reactive({});

const form = reactive({
  title: '', subtitle: '', category: ACTIVITY_CATEGORIES[0], tag: '',
  startDate: '', startClock: '19:00', endDate: '', endClock: '21:00', deadlineDate: '', deadlineClock: '18:00',
  location: '', capacity: '60', auditRequired: true,
  description: '', highlights: '', notices: '', contact: '', targetAudience: '',
});
const cover = reactive({ gradient: '', accent: '', emoji: '', kicker: '', pattern: '' });

let guardTimer = null;
let doneTimer = null;

const currentUser = computed(() => store.currentUser || null);
const organizerName = computed(() => {
  const u = currentUser.value;
  return (u && (u.name || '组织者')) || '组织者';
});
const currentOrganization = computed(() => {
  const u = currentUser.value;
  return (u && (u.organization || u.subtitle || u.name)) || '';
});
const orgAvatar = computed(() => {
  const u = currentUser.value;
  return (u && (u.avatarText || String(u.name || '拾').slice(0, 1))) || '拾';
});
const isEdit = computed(() => !!activityId.value);
const pageTitle = computed(() => (isEdit.value ? '编辑活动' : '发布活动'));
const pageSubtitle = computed(() => {
  if (!isEdit.value) return '从封面到须知，把好点子变成一场精彩活动';
  return initialRejectReason.value ? '按驳回意见修改后，可重新提交审核' : '继续完善草稿，确认无误后提交审核';
});
const editStatusText = computed(() => (initialRejectReason.value ? '已驳回 · 修改中' : '草稿 · 编辑中'));
const stateInfo = computed(() => (mode.value === 'error' ? NOT_FOUND : (STATE_TEXT[lockKey.value] || STATE_TEXT.unknown)));

const categoryOptions = ACTIVITY_CATEGORIES;
const categoryIndex = computed(() => {
  const i = ACTIVITY_CATEGORIES.indexOf(form.category);
  return i >= 0 ? i : 0;
});
const categoryEmoji = computed(() => {
  const meta = CATEGORY_META[form.category];
  return (meta && meta.emoji) || '🏷️';
});
const selectedThemeKey = computed(() => {
  const t = COVER_THEMES.find((x) => x.gradient === cover.gradient && x.emoji === cover.emoji);
  return t ? t.key : '';
});
const highlightCount = computed(() => toLines(form.highlights).length);
const noticeCount = computed(() => toLines(form.notices).length);

// ---------------------------------------------------------------- 日期工具
const pad2 = (n) => String(n).padStart(2, '0');
function ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function hm(d) { return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
function daysFromNow(days, h, m) {
  const d = new Date();
  d.setHours(h, m, 0, 0);
  d.setDate(d.getDate() + days);
  return d;
}
/** 把 picker 的 date + time 组合成本地 Date；无效返回 null */
function toLocal(dateStr, clockStr) {
  if (!dateStr || !clockStr) return null;
  const dp = String(dateStr).split('-').map(Number);
  const tp = String(clockStr).split(':').map(Number);
  if (dp.length < 3 || tp.length < 2) return null;
  if (dp.concat(tp).some((n) => !Number.isFinite(n))) return null;
  const d = new Date(dp[0], dp[1] - 1, dp[2], tp[0], tp[1], 0, 0);
  if (Number.isNaN(d.getTime())) return null;
  if (d.getFullYear() !== dp[0] || d.getMonth() !== dp[1] - 1 || d.getDate() !== dp[2] || d.getHours() !== tp[0] || d.getMinutes() !== tp[1]) return null;
  return d;
}
function compose(dateStr, clockStr) {
  const d = toLocal(dateStr, clockStr);
  return d ? ymd(d) + ' ' + hm(d) : '';
}

const previewTimeText = computed(() => {
  const s = toLocal(form.startDate, form.startClock);
  if (!s) return '活动时间待定';
  const e = toLocal(form.endDate, form.endClock);
  let text = (s.getMonth() + 1) + '月' + s.getDate() + '日 ' + hm(s);
  if (e) {
    const sameDay = s.getFullYear() === e.getFullYear() && s.getMonth() === e.getMonth() && s.getDate() === e.getDate();
    text += sameDay ? '–' + hm(e) : ' – ' + (e.getMonth() + 1) + '月' + e.getDate() + '日 ' + hm(e);
  }
  return text;
});

// ---------------------------------------------------------------- 表单初始化
function toLines(text) {
  return String(text || '').split(/\r?\n/).map((s) => s.replace(/^[\s•·\-*]+/, '').trim()).filter(Boolean);
}
function clearError(key) { if (key && errors[key]) delete errors[key]; }
function clearAllErrors() { Object.keys(errors).forEach((k) => { delete errors[k]; }); }

function applyDefaults() {
  const s = daysFromNow(5, 19, 0);
  const e = new Date(s.getTime()); e.setHours(21, 0, 0, 0);
  const dl = daysFromNow(4, 18, 0);
  form.title = ''; form.subtitle = ''; form.category = ACTIVITY_CATEGORIES[0]; form.tag = '';
  form.startDate = ymd(s); form.startClock = hm(s);
  form.endDate = ymd(e); form.endClock = hm(e);
  form.deadlineDate = ymd(dl); form.deadlineClock = hm(dl);
  form.location = ''; form.capacity = '60'; form.auditRequired = true;
  form.description = DEFAULT_DESC; form.highlights = DEFAULT_HIGHLIGHTS; form.notices = DEFAULT_NOTICES;
  form.contact = ''; form.targetAudience = '';
  const t = COVER_THEMES[0];
  cover.gradient = t.gradient; cover.accent = t.accent; cover.emoji = t.emoji; cover.kicker = t.kicker; cover.pattern = t.pattern;
}

function populate(a) {
  form.title = a.title || '';
  form.subtitle = a.subtitle || '';
  form.category = a.category || ACTIVITY_CATEGORIES[0];
  form.tag = a.tag || '';
  const s = a.startTime ? new Date(a.startTime) : null;
  if (s && !Number.isNaN(s.getTime())) { form.startDate = ymd(s); form.startClock = hm(s); }
  const e = a.endTime ? new Date(a.endTime) : null;
  if (e && !Number.isNaN(e.getTime())) { form.endDate = ymd(e); form.endClock = hm(e); }
  const dl = a.registrationDeadline ? new Date(a.registrationDeadline) : null;
  if (dl && !Number.isNaN(dl.getTime())) { form.deadlineDate = ymd(dl); form.deadlineClock = hm(dl); }
  form.location = a.location || '';
  form.capacity = a.capacity ? String(a.capacity) : '';
  form.auditRequired = !!a.auditRequired;
  form.description = Array.isArray(a.description) ? a.description.join('\n') : String(a.description || '');
  form.highlights = Array.isArray(a.highlights) ? a.highlights.join('\n') : String(a.highlights || '');
  form.notices = Array.isArray(a.notices) ? a.notices.join('\n') : String(a.notices || '');
  form.contact = a.contact || '';
  form.targetAudience = a.targetAudience || '';
  const c = a.cover || {};
  const t = COVER_THEMES[0];
  cover.gradient = c.gradient || t.gradient;
  cover.accent = c.accent || t.accent;
  cover.emoji = c.emoji || t.emoji;
  cover.kicker = c.kicker || t.kicker;
  cover.pattern = c.pattern || t.pattern;
  initialRejectReason.value = a.status === 'rejected' ? (a.rejectReason || '管理员未通过本次提交，请修改后重新提交。') : '';
}

function canEditStatus(status) { return status === 'draft' || status === 'rejected'; }

function initFromLoad(id) {
  try { store.init(); } catch (err) { mode.value = 'error'; return; }
  activityId.value = id || '';
  initialRejectReason.value = '';
  clearAllErrors();
  if (!id) { applyDefaults(); mode.value = 'form'; return; }
  const a = store.getActivity(id);
  if (!a) { mode.value = 'error'; return; }
  const u = store.currentUser;
  if (u && u.role === 'organizer' && a.organizerId !== u.id) { mode.value = 'locked'; lockKey.value = 'forbidden'; return; }
  if (!canEditStatus(a.status)) { mode.value = 'locked'; lockKey.value = a.status; return; }
  mode.value = 'form';
  populate(a);
}

function selectTheme(t) {
  cover.gradient = t.gradient; cover.accent = t.accent; cover.emoji = t.emoji; cover.kicker = t.kicker; cover.pattern = t.pattern;
}
function onCategoryChange(e) {
  const idx = Number(e && e.detail ? e.detail.value : 0);
  form.category = ACTIVITY_CATEGORIES[idx] || ACTIVITY_CATEGORIES[0];
  clearError('category');
}
function onPick(key, e) {
  const val = e && e.detail ? e.detail.value : '';
  form[key] = val;
  if (key === 'startDate' || key === 'startClock') clearError('start');
  if (key === 'endDate' || key === 'endClock') clearError('end');
  if (key === 'deadlineDate' || key === 'deadlineClock') clearError('deadline');
}
function onAuditChange(e) { form.auditRequired = !!(e && e.detail && e.detail.value); }
function stepCapacity(delta) {
  const n = parseInt(String(form.capacity).trim(), 10);
  const base = Number.isFinite(n) && n > 0 ? n : 0;
  let next = base + delta;
  if (next < 1) next = 1;
  if (next > 99999) next = 99999;
  form.capacity = String(next);
  clearError('capacity');
}

// ---------------------------------------------------------------- 校验 / 保存
function validateForm() {
  const e = {};
  const title = form.title.trim();
  if (title.length < 2) e.title = '请填写活动标题（至少 2 个字）';
  if (!ACTIVITY_CATEGORIES.includes(form.category)) e.category = '请选择活动分类';
  const start = toLocal(form.startDate, form.startClock);
  const end = toLocal(form.endDate, form.endClock);
  const dl = toLocal(form.deadlineDate, form.deadlineClock);
  if (!start) e.start = '请选择有效的活动开始时间';
  if (!end) e.end = '请选择有效的活动结束时间';
  if (start && end && end.getTime() <= start.getTime()) e.end = '活动结束时间需晚于开始时间';
  if (!dl) e.deadline = '请选择有效的报名截止时间';
  if (dl && start && dl.getTime() >= start.getTime()) e.deadline = '报名截止时间需早于活动开始时间';
  if (dl && dl.getTime() <= Date.now()) e.deadline = '报名截止时间需晚于当前时间';
  if (!form.location.trim()) e.location = '请填写活动地点';
  const capRaw = String(form.capacity).trim();
  if (!/^\d+$/.test(capRaw) || Number(capRaw) <= 0) e.capacity = '活动容量需为大于 0 的整数';
  clearAllErrors();
  Object.keys(e).forEach((k) => { errors[k] = e[k]; });
  return Object.keys(e).length === 0;
}

function buildPayload() {
  const payload = {
    title: form.title.trim(),
    subtitle: form.subtitle.trim(),
    category: form.category,
    tag: form.tag.trim(),
    cover: { gradient: cover.gradient, accent: cover.accent, emoji: cover.emoji, kicker: cover.kicker, pattern: cover.pattern },
    startTime: compose(form.startDate, form.startClock),
    endTime: compose(form.endDate, form.endClock),
    registrationDeadline: compose(form.deadlineDate, form.deadlineClock),
    location: form.location.trim(),
    capacity: Number(String(form.capacity).trim()),
    auditRequired: !!form.auditRequired,
    description: toLines(form.description),
    highlights: toLines(form.highlights),
    notices: toLines(form.notices),
    contact: form.contact.trim(),
    targetAudience: form.targetAudience.trim(),
  };
  if (activityId.value) payload.id = activityId.value;
  return payload;
}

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
function toast(msg) { uni.showToast({ title: msg || '操作完成', icon: 'none', duration: 2000 }); }

async function handleSave(submit) {
  if (submitting.value) return;
  if (!validateForm()) {
    toast('请先完善标红的必填信息');
    return;
  }
  if (submit) {
    const ok = await confirmDialog({
      title: '提交审核？',
      content: '提交后活动将进入管理员审核，审核期间不可修改或删除，请确认活动信息填写无误。',
      confirmText: '确认提交',
      confirmColor: '#2F6BFF',
    });
    if (!ok) return;
  }
  if (submitting.value) return;
  submitting.value = submit ? 'submit' : 'draft';
  try {
    const payload = buildPayload();
    let res = await store.saveActivity(payload, { submit: !!submit });
    if (res && res.ok) {
      if (res.activity && res.activity.id) activityId.value = res.activity.id;
      uni.showToast({ title: res.message || (submit ? '已提交审核' : '草稿已保存'), icon: 'none', duration: 1600 });
      clearTimeout(doneTimer);
      doneTimer = setTimeout(() => { uni.reLaunch({ url: WORKBENCH_URL }); }, 780);
      return;
    }
    submitting.value = '';
    toast((res && res.message) || '保存失败，请稍后重试');
  } catch (err) {
    submitting.value = '';
    toast('保存失败，请稍后重试');
  }
}

// ---------------------------------------------------------------- 导航 / 守卫
function goWorkbench() { uni.reLaunch({ url: WORKBENCH_URL }); }
function goLoginNow() {
  clearTimeout(guardTimer);
  uni.reLaunch({ url: LOGIN_URL });
}

function refresh() {
  try { store.init(); } catch (err) { authorized.value = true; mode.value = 'error'; return; }
  const u = store.currentUser;
  if (!u || u.role !== 'organizer') {
    authorized.value = false;
    denied.value = !!u;
    uni.showToast({ title: u ? '仅组织者可以使用活动编辑器' : '请先登录组织者账号', icon: 'none', duration: 1300 });
    clearTimeout(guardTimer);
    guardTimer = setTimeout(() => { uni.reLaunch({ url: LOGIN_URL }); }, 800);
    return;
  }
  clearTimeout(guardTimer);
  authorized.value = true;
  denied.value = false;
  // 再次回到页面时，若活动已被别处删除或状态变化，给出对应提示（不覆盖正在编辑的表单）
  if (mode.value === 'form' && activityId.value) {
    const latest = store.getActivity(activityId.value);
    if (!latest) { mode.value = 'error'; }
    else if (latest.organizerId !== u.id) { mode.value = 'locked'; lockKey.value = 'forbidden'; }
    else if (!canEditStatus(latest.status) && submitting.value === '') { mode.value = 'locked'; lockKey.value = latest.status; }
  }
}

onLoad((options) => {
  const raw = options && options.id ? String(options.id) : '';
  let id = raw;
  try { id = decodeURIComponent(raw); } catch (err) { id = raw; }
  initFromLoad(id);
});
onShow(refresh);
onUnload(() => {
  clearTimeout(guardTimer);
  clearTimeout(doneTimer);
});
</script>

<style scoped>
.editor-page { position: relative; padding-bottom: calc(214px + env(safe-area-inset-bottom)); }

/* ---------------- 身份守卫 ---------------- */
.guard-wrap { display: flex; justify-content: center; padding: 120px 0 40px; }
.guard-card { width: 100%; max-width: 300px; display: flex; flex-direction: column; align-items: center; text-align: center; padding: 30px 22px 26px; border-radius: 24px; background: #FFFFFF; box-shadow: var(--shadow-card); border: 1px solid rgba(226, 232, 240, 0.6); }
.guard-spinner { width: 34px; height: 34px; border-radius: 50%; border: 3px solid #E4ECFF; border-top-color: #2F6BFF; animation: edSpin 0.8s linear infinite; margin-bottom: 16px; }
.guard-emoji { font-size: 38px; line-height: 1; margin-bottom: 12px; }
.guard-title { font-size: 15px; font-weight: 800; color: var(--c-text-strong); line-height: 1.5; }
.guard-desc { margin-top: 6px; font-size: 12px; color: var(--c-text-weak); line-height: 1.65; }
.guard-btn { margin-top: 16px; min-height: 40px; border-radius: 12px; }

.state-wrap { padding-top: 26px; }
.state-card { border-radius: 24px; padding: 12px 0; background: #FFFFFF; }

.editor-body { padding-top: 6px; }

/* ---------------- 身份条 ---------------- */
.org-strip { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 18px; background: linear-gradient(135deg, #F3F7FF 0%, #F7F5FF 100%); border: 1px solid rgba(47, 107, 255, 0.1); margin-bottom: 13px; }
.org-avatar { width: 36px; height: 36px; border-radius: 12px; background: linear-gradient(140deg, #2F6BFF 0%, #5B8CFF 55%, #7C5CFC 100%); display: flex; align-items: center; justify-content: center; flex-shrink: 0; box-shadow: 0 5px 12px rgba(47, 107, 255, 0.24); }
.org-avatar .text, .org-avatar text { color: #FFFFFF; font-size: 15px; font-weight: 800; line-height: 1; }
.org-texts { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.org-line { font-size: 12px; color: var(--c-text-sub); line-height: 1.5; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.org-strong { font-weight: 800; color: var(--c-text-strong); }
.org-sub { margin-top: 1px; font-size: 10.5px; color: var(--c-text-weak); line-height: 1.45; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.org-pill { display: inline-flex; align-items: center; height: 24px; padding: 0 9px; border-radius: 999px; background: #FFFFFF; color: #1F4FD8; font-size: 10.5px; font-weight: 800; line-height: 1; flex-shrink: 0; border: 1px solid rgba(47, 107, 255, 0.14); }

/* ---------------- 驳回提示 ---------------- */
.reject-banner { display: flex; flex-direction: column; gap: 3px; padding: 11px 13px; margin-bottom: 13px; border-radius: 16px; background: #FFF1F4; border: 1px solid rgba(225, 29, 72, 0.14); }
.rb-title { font-size: 12px; font-weight: 800; color: #BE123C; line-height: 1.45; }
.rb-text { font-size: 12px; color: #9F1239; line-height: 1.65; word-break: break-all; }
.rb-hint { font-size: 10.5px; color: #BE123C; opacity: 0.78; line-height: 1.55; }

/* ---------------- 封面预览 ---------------- */
.cover-preview { position: relative; display: flex; flex-direction: column; min-height: 186px; padding: 16px 16px 15px; border-radius: 25px; overflow: hidden; box-shadow: 0 16px 34px rgba(31, 54, 110, 0.2), 0 2px 6px rgba(31, 54, 110, 0.08); transition: background 0.35s ease; }
.cover-preview .cover-pattern { z-index: 0; }
.cp-top { position: relative; z-index: 1; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.cp-kicker { flex: 1; min-width: 0; font-size: 9.5px; font-weight: 800; letter-spacing: 1.6px; line-height: 1.4; opacity: 0.9; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cp-cat { display: inline-flex; align-items: center; height: 24px; padding: 0 10px; border-radius: 999px; font-size: 10.5px; font-weight: 700; line-height: 1; color: #FFFFFF; flex-shrink: 0; }
.cp-emoji-wrap { position: relative; z-index: 1; display: flex; justify-content: flex-end; margin-top: -2px; margin-bottom: -10px; pointer-events: none; }
.cp-emoji { font-size: 66px; line-height: 1; opacity: 0.95; transform: rotate(-8deg); text-shadow: 0 12px 24px rgba(8, 20, 60, 0.22); }
.cp-bottom { position: relative; z-index: 1; margin-top: auto; }
.cp-title { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; font-size: 21px; font-weight: 800; color: #FFFFFF; line-height: 1.32; letter-spacing: 0.3px; word-break: break-all; text-shadow: 0 2px 10px rgba(8, 20, 60, 0.22); }
.cp-meta-row { display: flex; align-items: center; margin-top: 4px; }
.cp-meta-item { font-size: 11.5px; font-weight: 600; line-height: 1.55; color: rgba(255, 255, 255, 0.92); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* ---------------- 主题选择 ---------------- */
.theme-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin: 15px 2px 9px; }
.theme-label { font-size: 13px; font-weight: 800; color: var(--c-text-strong); line-height: 1.4; }
.theme-hint { font-size: 10.5px; color: var(--c-text-weak); line-height: 1.4; }
.theme-scroll { width: 100%; white-space: nowrap; }
.theme-row { display: inline-flex; align-items: flex-start; gap: 10px; padding: 4px 4px 6px; }
.theme-item { display: inline-flex; flex-direction: column; align-items: center; width: 58px; flex-shrink: 0; transition: transform 0.18s ease, opacity 0.18s ease; }
.theme-swatch { position: relative; width: 48px; height: 48px; border-radius: 15px; display: flex; align-items: center; justify-content: center; overflow: hidden; box-shadow: 0 5px 12px rgba(31, 54, 110, 0.16); transition: box-shadow 0.2s ease, transform 0.2s ease; }
.theme-emoji { position: relative; z-index: 1; font-size: 22px; line-height: 1; }
.theme-check { position: absolute; right: 2px; bottom: 2px; z-index: 2; width: 17px; height: 17px; border-radius: 50%; background: #FFFFFF; color: #2F6BFF; font-size: 10px; font-weight: 800; display: flex; align-items: center; justify-content: center; line-height: 1; box-shadow: 0 2px 6px rgba(15, 23, 42, 0.24); }
.theme-name { margin-top: 5px; font-size: 10.5px; font-weight: 600; color: var(--c-text-sub); line-height: 1.4; white-space: nowrap; }
.theme-item.is-active .theme-swatch { box-shadow: 0 0 0 2px #FFFFFF, 0 0 0 4px #2F6BFF, 0 8px 16px rgba(47, 107, 255, 0.26); transform: translateY(-1px); }
.theme-item.is-active .theme-name { color: #1F4FD8; font-weight: 800; }

/* ---------------- 表单卡片 ---------------- */
.form-card { margin-top: 13px; padding: 16px 15px 6px; border-radius: 23px; background: #FFFFFF; border: 1px solid rgba(226, 232, 240, 0.7); box-shadow: 0 8px 24px rgba(37, 70, 140, 0.06), 0 1px 2px rgba(37, 70, 140, 0.03); }
.fc-head { display: flex; align-items: center; gap: 10px; margin-bottom: 15px; }
.fc-icon { width: 36px; height: 36px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 17px; line-height: 1; flex-shrink: 0; }
.fc-icon--blue { background: #EAF1FF; }
.fc-icon--teal { background: #E3F8F5; }
.fc-icon--violet { background: #F0ECFF; }
.fc-icon--warm { background: #FFF1E5; }
.fc-titles { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.fc-title { font-size: 15.5px; font-weight: 800; color: var(--c-text-strong); line-height: 1.4; letter-spacing: 0.1px; }
.fc-sub { margin-top: 2px; font-size: 10.5px; color: var(--c-text-weak); line-height: 1.45; }
.form-item { margin-bottom: 15px; }
.form-item--last { margin-bottom: 10px; }
.label-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
.label-row .form-label { margin-bottom: 0; }
.counter { font-size: 10.5px; font-weight: 600; color: var(--c-text-weak); line-height: 1.4; flex-shrink: 0; }
.form-input.is-error, .form-textarea.is-error, .select-box.is-error, .dt-box.is-error, .cap-input-wrap.is-error, .loc-box.is-error { border-color: #E11D48; background: #FFF6F8; }
.two-col { display: flex; align-items: flex-start; gap: 10px; margin-bottom: 15px; }
.col-item { flex: 1; min-width: 0; }
.col-item .form-label { margin-bottom: 8px; }
.col-item picker { display: block; }
.select-box { display: flex; align-items: center; gap: 6px; height: 48px; padding: 0 12px; border-radius: 14px; background: #F5F7FB; border: 1px solid transparent; }
.select-emoji { font-size: 16px; line-height: 1; flex-shrink: 0; }
.select-text { flex: 1; min-width: 0; font-size: 14.5px; font-weight: 700; color: var(--c-text); line-height: 1.4; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.select-arrow { width: 6px; height: 6px; border-right: 1.8px solid #94A3B8; border-bottom: 1.8px solid #94A3B8; transform: rotate(45deg) translateY(-2px); flex-shrink: 0; }
.dt-row { display: flex; align-items: center; gap: 8px; }
.dt-pick { flex: 1.35; min-width: 0; display: block; }
.dt-pick--time { flex: 0.9; }
.dt-box { display: flex; align-items: center; gap: 6px; height: 46px; padding: 0 11px; border-radius: 14px; background: #F5F7FB; border: 1px solid transparent; }
.dt-ico { font-size: 14px; line-height: 1; flex-shrink: 0; }
.dt-text { flex: 1; min-width: 0; font-size: 13.5px; font-weight: 700; color: var(--c-text); line-height: 1.4; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.loc-box { display: flex; align-items: center; gap: 8px; height: 48px; padding: 0 12px; border-radius: 14px; background: #F5F7FB; border: 1px solid transparent; }
.loc-ico { font-size: 15px; line-height: 1; flex-shrink: 0; }
.loc-input { flex: 1; min-width: 0; height: 44px; font-size: 15px; color: var(--c-text); background: transparent; border: 0; }

/* 容量步进 */
.cap-row { display: flex; align-items: center; gap: 9px; }
.cap-btn { width: 46px; height: 46px; border-radius: 14px; background: #EAF1FF; color: #1F4FD8; display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: transform 0.15s ease, opacity 0.15s ease; cursor: pointer; }
.cap-sign { font-size: 22px; font-weight: 700; line-height: 1; transform: translateY(-1px); }
.cap-btn--pressed { transform: scale(0.92); opacity: 0.8; }
.cap-input-wrap { flex: 1; min-width: 0; display: flex; align-items: center; gap: 4px; height: 46px; padding: 0 13px; border-radius: 14px; background: #F5F7FB; border: 1px solid transparent; }
.cap-input { flex: 1; min-width: 0; height: 42px; font-size: 17px; font-weight: 800; color: var(--c-text-strong); background: transparent; border: 0; text-align: center; }
.cap-unit { font-size: 12.5px; font-weight: 600; color: var(--c-text-weak); line-height: 1; flex-shrink: 0; }

/* 审核开关 */
.audit-row { display: flex; align-items: center; gap: 10px; padding: 11px 0 13px; margin-top: 2px; border-top: 1px solid rgba(230, 234, 242, 0.8); }
.audit-icon { width: 34px; height: 34px; border-radius: 11px; background: #EAF1FF; display: flex; align-items: center; justify-content: center; font-size: 16px; line-height: 1; flex-shrink: 0; }
.audit-texts { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.audit-title { font-size: 13.5px; font-weight: 800; color: var(--c-text-strong); line-height: 1.45; }
.audit-desc { margin-top: 2px; font-size: 10.5px; color: var(--c-text-weak); line-height: 1.55; }

/* 文本域 */
.ta { min-height: 108px; padding: 11px 13px; font-size: 14px; line-height: 1.75; }

.form-foot-note { padding: 18px 8px 0; text-align: center; font-size: 10.5px; color: #9AA6B8; line-height: 1.65; letter-spacing: 0.2px; }

/* ---------------- 底部双按钮 ---------------- */
.action-bar { position: fixed; left: 50%; bottom: calc(88px + env(safe-area-inset-bottom)); z-index: 58; width: 100%; max-width: 460px; transform: translateX(-50%); padding: 0 20px; box-sizing: border-box; pointer-events: none; }
.ab-inner { pointer-events: auto; display: flex; align-items: center; gap: 9px; padding: 9px; border-radius: 25px; background: rgba(255, 255, 255, 0.94); border: 1px solid rgba(255, 255, 255, 0.96); box-shadow: 0 14px 36px rgba(31, 54, 110, 0.18), 0 2px 8px rgba(31, 54, 110, 0.06); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); }
.ab-btn { display: flex; align-items: center; justify-content: center; gap: 5px; height: 48px; border-radius: 17px; font-size: 14.5px; font-weight: 800; line-height: 1; letter-spacing: 0.2px; white-space: nowrap; transition: transform 0.16s ease, opacity 0.16s ease, box-shadow 0.16s ease; cursor: pointer; user-select: none; -webkit-tap-highlight-color: transparent; }
.ab-btn--draft { flex: 0.9; color: #1F4FD8; background: #EAF1FF; }
.ab-btn--submit { flex: 1.25; color: #FFFFFF; background: linear-gradient(135deg, #2F6BFF 0%, #4F8BFF 58%, #6D8CFF 100%); box-shadow: 0 10px 22px rgba(47, 107, 255, 0.3); }
.ab-btn-ico { font-size: 14px; line-height: 1; }
.ab-btn-label { line-height: 1; }
.ab-btn--pressed { transform: scale(0.97); opacity: 0.9; }
.ab-btn.is-disabled { opacity: 0.58; box-shadow: none; pointer-events: none; }

@keyframes edSpin { to { transform: rotate(360deg); } }

@media (max-width: 350px) {
  .cp-title { font-size: 19px; }
  .dt-box { padding: 0 8px; gap: 4px; }
  .dt-text { font-size: 12.5px; }
  .ab-btn { font-size: 13.5px; height: 46px; }
  .action-bar { padding: 0 14px; }
  .form-card { padding-left: 12px; padding-right: 12px; }
}
</style>
