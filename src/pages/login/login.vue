<template>
  <view class="login-page">
    <view class="login-bg">
      <view class="orb orb-1"></view>
      <view class="orb orb-2"></view>
      <view class="orb orb-3"></view>
    </view>

    <view class="login-inner">
      <!-- 品牌栏 -->
      <view class="top-row fade-in">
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
        <view class="term-pill">
          <view class="term-dot"></view>
          <text>2026 冬 · 演示版</text>
        </view>
      </view>

      <!-- 主标题 -->
      <view class="hero fade-in" style="animation-delay: 0.06s">
        <view class="hero-eyebrow">
          <view class="eyebrow-line"></view>
          <text>校园活动服务平台 · CAMPUS ACTIVITY PLATFORM</text>
        </view>
        <text class="hero-title">把每一场校园活动，</text>
        <view class="hero-title-row">
          <text class="hero-title hero-title--accent">装进你的口袋</text>
          <text class="hero-star">✦</text>
        </view>
        <text class="hero-desc">讲座、演出、志愿与热爱，在拾光校园一站遇见。</text>
      </view>

      <!-- 主题票根插画（纯 CSS，数据取自种子活动） -->
      <view class="stage fade-in" style="animation-delay: 0.12s">
        <view class="stage-back stage-back--teal"></view>
        <view class="stage-back stage-back--warm"></view>
        <view class="ticket">
          <view class="ticket-pattern"></view>
          <view class="ticket-top">
            <view class="ticket-kicker-line">
              <view class="ticket-kicker-dot"></view>
              <text class="ticket-kicker">{{ ticketKicker }}</text>
            </view>
            <text class="ticket-emoji">{{ ticketEmoji }}</text>
          </view>
          <text class="ticket-title">{{ ticketTitle }}</text>
          <view class="ticket-meta">
            <text class="ticket-meta-text">{{ ticketDate }}</text>
            <text class="ticket-meta-dot">·</text>
            <text class="ticket-meta-text">{{ ticketPlace }}</text>
          </view>
          <view class="ticket-stub">
            <view class="ticket-stub-left">
              <text class="ticket-chip">🎵 现场观众票</text>
              <text class="ticket-seat">ADMIT ONE · 冬日限定</text>
            </view>
            <view class="ticket-status">
              <view class="ticket-status-dot"></view>
              <text>{{ ticketState }}</text>
            </view>
          </view>
        </view>
        <view class="float-pill float-pill--tl">
          <text>🔥 人气 {{ ticketViews }}</text>
        </view>
        <view class="float-pill float-pill--br">
          <text class="float-heart">♥</text>
          <text>{{ ticketOccupied }} 人已报名</text>
        </view>
      </view>

      <!-- 角色演示卡 -->
      <view class="role-section">
        <view class="role-head fade-in" style="animation-delay: 0.18s">
          <view class="role-head-left">
            <text class="role-title">选择你的身份</text>
            <text class="role-subtitle">演示账号 · 免密一键体验</text>
          </view>
          <view class="role-count">
            <text class="role-count-num">3</text>
            <text class="role-count-text">ROLES</text>
          </view>
        </view>

        <view
          v-for="(r, idx) in roles"
          :key="r.key"
          class="role-card"
          :class="'role-card--' + r.key"
          :hover-class="entering ? 'none' : 'role-card--pressed'"
          :hover-stay-time="60"
          :style="{ animationDelay: 0.22 + idx * 0.07 + 's' }"
          @click="enter(r.key)"
        >
          <view class="role-icon-wrap" :style="{ backgroundColor: r.soft }">
            <text class="role-icon">{{ r.emoji }}</text>
          </view>
          <view class="role-info">
            <view class="role-name-line">
              <text class="role-name">{{ r.name }}</text>
              <view class="role-badge" :style="{ color: r.color, backgroundColor: r.soft }">{{ r.badge }}</view>
            </view>
            <text class="role-sub">{{ r.subtitle }}</text>
            <text class="role-desc">{{ r.desc }}</text>
            <view class="role-enter" :style="{ color: r.color }">
              <text>{{ entering === r.key ? '正在进入…' : r.enter }}</text>
              <view class="role-arrow" :style="{ borderColor: r.color }"></view>
            </view>
          </view>
        </view>
      </view>

      <!-- 游客入口 -->
      <view class="guest-row fade-in" style="animation-delay: 0.46s">
        <view class="guest-btn" hover-class="tap-pressed" @click="enterGuest">
          <text class="guest-main">先随便逛逛</text>
          <view class="guest-divider"></view>
          <text class="guest-sub">以游客身份进入大厅</text>
          <view class="guest-arrow"></view>
        </view>
      </view>

      <view class="login-footer fade-in" style="animation-delay: 0.52s">
        <view class="footer-line">
          <view class="footer-rule"></view>
          <text class="footer-text">拾一段校园时光，赴一场心动的约</text>
          <view class="footer-rule"></view>
        </view>
        <text class="footer-note">演示环境 · 无需密码 · 数据仅保存在本机设备</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useAppStore, DEMO_USERS, ROLE_HOME } from '@/store/app.js';
import { formatDateTime, formatNumber } from '@/utils/format.js';

const store = useAppStore();
store.init();

const entering = ref('');

const roles = [
  {
    key: 'student',
    name: DEMO_USERS.student.name,
    badge: '学生',
    emoji: '🎓',
    color: '#2F6BFF',
    soft: '#EAF1FF',
    subtitle: '软件工程2402 · 2026010218',
    desc: '逛展、听讲座，报名每一场心动',
    enter: '以学生身份进入',
  },
  {
    key: 'organizer',
    name: DEMO_USERS.organizer.name,
    badge: '组织者',
    emoji: '🎪',
    color: '#0B9A8C',
    soft: '#E3F8F5',
    subtitle: '星火社团 · 活动运营负责人',
    desc: '发起活动，管理报名与现场签到',
    enter: '以组织者身份进入',
  },
  {
    key: 'admin',
    name: DEMO_USERS.admin.name,
    badge: '院系管理员',
    emoji: '🛡️',
    color: '#6D4DE8',
    soft: '#F0ECFF',
    subtitle: '人工智能与计算机学院',
    desc: '审核活动，守护每一份校园精彩',
    enter: '以管理员身份进入',
  },
];

const ticket = computed(() => store.getActivity('act_singer_final'));
const ticketCover = computed(() => (ticket.value && ticket.value.cover) || {});
const ticketKicker = computed(() => ticketCover.value.kicker || 'SHIGUANG FINALS · 巅峰之夜');
const ticketEmoji = computed(() => ticketCover.value.emoji || '🎤');
const ticketTitle = computed(() => (ticket.value && ticket.value.title) || '星火杯 · 校园歌手大赛决赛');
const ticketDate = computed(() => (ticket.value ? formatDateTime(ticket.value.startTime, 'MM.DD HH:mm') : '12.31 18:30'));
const ticketPlace = computed(() => {
  const loc = (ticket.value && ticket.value.location) || '星光剧场';
  const parts = loc.split('·');
  return parts[parts.length - 1].trim();
});
const ticketInfo = computed(() => (ticket.value ? store.getRemaining(ticket.value) : { stateLabel: '名额紧张', occupied: 78 }));
const ticketState = computed(() => ticketInfo.value.stateLabel || '报名中');
const ticketOccupied = computed(() => formatNumber(ticketInfo.value.occupied || 0));
const ticketViews = computed(() => formatNumber((ticket.value && ticket.value.views) || 0));

async function enter(role) {
  if (entering.value) return;
  entering.value = role;
  const res = await store.loginAs(role);
  if (!res || !res.ok) {
    entering.value = '';
    uni.showToast({ title: (res && res.message) || '登录失败，请稍后再试', icon: 'none' });
    return;
  }
  uni.reLaunch({
    url: ROLE_HOME[role],
    fail: () => {
      entering.value = '';
      uni.showToast({ title: '页面跳转失败，请重试', icon: 'none' });
    },
  });
}

async function enterGuest() {
  if (entering.value) return;
  entering.value = 'guest';
  if (store.currentUser) await store.logout();
  uni.reLaunch({
    url: '/pages/hall/hall',
    fail: () => {
      entering.value = '';
      uni.showToast({ title: '页面跳转失败，请重试', icon: 'none' });
    },
  });
}
</script>

<style scoped>
.login-page {
  position: relative;
  width: 100%;
  max-width: 460px;
  min-height: 100vh;
  margin: 0 auto;
  padding: calc(env(safe-area-inset-top) + 18px) 22px calc(24px + env(safe-area-inset-bottom));
  background: linear-gradient(180deg, #E9F1FF 0%, #EFF5FF 22%, #F5F7FB 52%, #F1F7F7 100%);
  overflow: hidden;
  box-sizing: border-box;
}
.login-bg { position: absolute; left: 0; top: 0; right: 0; bottom: 0; overflow: hidden; pointer-events: none; }
.orb { position: absolute; border-radius: 50%; }
.orb-1 {
  width: 300px;
  height: 300px;
  top: -120px;
  right: -110px;
  background: radial-gradient(circle at 40% 40%, rgba(64, 128, 255, 0.38) 0%, rgba(64, 128, 255, 0) 68%);
}
.orb-2 {
  width: 260px;
  height: 260px;
  top: 150px;
  left: -150px;
  background: radial-gradient(circle at 55% 45%, rgba(24, 190, 172, 0.3) 0%, rgba(24, 190, 172, 0) 68%);
}
.orb-3 {
  width: 240px;
  height: 240px;
  bottom: -90px;
  right: -100px;
  background: radial-gradient(circle at 40% 40%, rgba(255, 172, 92, 0.26) 0%, rgba(255, 172, 92, 0) 68%);
}
.login-inner { position: relative; z-index: 1; display: flex; flex-direction: column; }

/* 品牌 */
.top-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.brand { display: flex; align-items: center; gap: 10px; }
.brand-mark {
  position: relative;
  width: 38px;
  height: 38px;
  border-radius: 12px;
  background: linear-gradient(140deg, #2F6BFF 0%, #4F8BFF 48%, #18B7A6 100%);
  box-shadow: 0 8px 18px rgba(47, 107, 255, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.brand-glyph { color: #FFFFFF; font-size: 20px; font-weight: 900; line-height: 1; transform: translateY(-1px); }
.brand-spark { position: absolute; top: 6px; right: 6px; width: 5px; height: 5px; border-radius: 50%; background: #FFE38A; box-shadow: 0 0 8px rgba(255, 227, 138, 0.9); }
.brand-texts { display: flex; flex-direction: column; }
.brand-name { font-size: 17px; font-weight: 800; color: var(--c-text-strong); line-height: 1.3; letter-spacing: 0.3px; }
.brand-en { font-size: 8.5px; font-weight: 800; letter-spacing: 1.8px; color: var(--c-text-weak); line-height: 1.3; margin-top: 2px; }
.term-pill {
  display: flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.95);
  box-shadow: 0 2px 8px rgba(37, 70, 140, 0.05);
  font-size: 10.5px;
  font-weight: 700;
  color: var(--c-text-sub);
  white-space: nowrap;
}
.term-dot { width: 5px; height: 5px; border-radius: 50%; background: var(--c-accent); box-shadow: 0 0 0 3px rgba(15, 169, 154, 0.14); flex-shrink: 0; }

/* 主标题 */
.hero { margin-top: 22px; }
.hero-eyebrow { display: flex; align-items: center; gap: 7px; margin-bottom: 10px; }
.eyebrow-line { width: 16px; height: 2px; border-radius: 2px; background: var(--c-primary); flex-shrink: 0; }
.hero-eyebrow text { font-size: 9px; font-weight: 800; letter-spacing: 1.2px; color: var(--c-primary-dark); line-height: 1.5; white-space: nowrap; }
.hero-title {
  display: block;
  font-size: 30px;
  font-weight: 900;
  line-height: 1.34;
  letter-spacing: 0.4px;
  color: #0F172A;
  white-space: nowrap;
}
.hero-title-row { display: flex; align-items: center; gap: 6px; }
.hero-title--accent { color: #2A5BFF; }
.hero-star {
  font-size: 21px;
  line-height: 1;
  color: #0FA99A;
  margin-top: 2px;
  animation: sgStarPulse 2.8s ease-in-out infinite;
}
@keyframes sgStarPulse {
  0%, 100% { transform: scale(0.9) rotate(0deg); opacity: 0.75; }
  50% { transform: scale(1.15) rotate(18deg); opacity: 1; }
}
.hero-desc { display: block; margin-top: 9px; font-size: 13px; line-height: 1.65; color: var(--c-text-sub); letter-spacing: 0.2px; }

/* 票根插画 */
.stage { position: relative; height: 160px; margin-top: 10px; }
.stage-back {
  position: absolute;
  left: 24px;
  right: 24px;
  top: 16px;
  height: 122px;
  border-radius: 20px;
  opacity: 0.9;
}
.stage-back--teal { background: linear-gradient(135deg, #BDEBE6 0%, #DDF8F3 100%); transform: rotate(5.5deg) translate(8px, 2px); }
.stage-back--warm { background: linear-gradient(135deg, #FFE2C3 0%, #FFF0DC 100%); transform: rotate(-5deg) translate(-8px, 4px); }
.ticket {
  position: absolute;
  left: 12px;
  right: 12px;
  top: 4px;
  padding: 12px 15px 11px;
  border-radius: 19px;
  background: linear-gradient(135deg, #21103D 0%, #641A52 46%, #C53F4D 100%);
  box-shadow: 0 16px 32px rgba(41, 18, 70, 0.3), 0 2px 4px rgba(41, 18, 70, 0.2);
  overflow: hidden;
  color: #FFFFFF;
  transform: rotate(-1.6deg);
  animation: sgTicketFloat 5.6s ease-in-out infinite;
  box-sizing: border-box;
}
@keyframes sgTicketFloat {
  0%, 100% { transform: rotate(-1.6deg) translateY(0); }
  50% { transform: rotate(-1.1deg) translateY(-4px); }
}
.ticket-pattern {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  background-image: radial-gradient(rgba(255, 255, 255, 0.17) 1.3px, transparent 1.4px), radial-gradient(circle at 88% 16%, rgba(255, 208, 140, 0.34), transparent 36%);
  background-size: 15px 15px, 100% 100%;
  pointer-events: none;
}
.ticket-top { position: relative; z-index: 1; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.ticket-kicker-line { display: flex; align-items: center; gap: 5px; min-width: 0; }
.ticket-kicker-dot { width: 5px; height: 5px; border-radius: 50%; background: #FFE08A; flex-shrink: 0; }
.ticket-kicker { font-size: 8.5px; font-weight: 800; letter-spacing: 1.2px; color: rgba(255, 255, 255, 0.82); line-height: 1.4; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ticket-emoji { font-size: 23px; line-height: 1; flex-shrink: 0; filter: drop-shadow(0 4px 6px rgba(0, 0, 0, 0.25)); }
.ticket-title { position: relative; z-index: 1; display: block; margin-top: 5px; font-size: 18px; font-weight: 800; line-height: 1.35; letter-spacing: 0.3px; color: #FFFFFF; text-shadow: 0 2px 8px rgba(20, 8, 35, 0.3); }
.ticket-meta { position: relative; z-index: 1; display: flex; align-items: center; gap: 5px; margin-top: 4px; }
.ticket-meta-text { font-size: 11px; font-weight: 600; color: rgba(255, 255, 255, 0.82); line-height: 1.4; letter-spacing: 0.3px; }
.ticket-meta-dot { font-size: 11px; color: rgba(255, 255, 255, 0.55); }
.ticket-stub { position: relative; z-index: 1; display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 8px; padding-top: 8px; border-top: 1px dashed rgba(255, 255, 255, 0.28); }
.ticket-stub-left { display: flex; align-items: center; gap: 8px; min-width: 0; }
.ticket-chip { display: inline-flex; align-items: center; height: 22px; padding: 0 8px; border-radius: 7px; background: rgba(255, 255, 255, 0.16); border: 1px solid rgba(255, 255, 255, 0.16); font-size: 10.5px; font-weight: 700; line-height: 1; color: #FFFFFF; white-space: nowrap; }
.ticket-seat { font-size: 8px; font-weight: 700; letter-spacing: 1.1px; color: rgba(255, 255, 255, 0.55); line-height: 1.3; white-space: nowrap; }
.ticket-status { display: inline-flex; align-items: center; gap: 4px; height: 23px; padding: 0 9px; border-radius: 999px; background: rgba(255, 255, 255, 0.94); color: #B42318; font-size: 10.5px; font-weight: 800; line-height: 1; white-space: nowrap; flex-shrink: 0; }
.ticket-status-dot { width: 5px; height: 5px; border-radius: 50%; background: #F97316; }
.float-pill {
  position: absolute;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 4px;
  height: 27px;
  padding: 0 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.95);
  box-shadow: 0 6px 16px rgba(31, 54, 110, 0.16);
  border: 1px solid rgba(255, 255, 255, 0.9);
  font-size: 10.5px;
  font-weight: 700;
  color: var(--c-text);
  white-space: nowrap;
  line-height: 1;
}
.float-pill--tl { left: 0; top: 84px; animation: sgPillA 4.8s ease-in-out infinite; }
.float-pill--br { right: 0; bottom: 2px; animation: sgPillB 5.2s ease-in-out infinite; }
.float-heart { color: #E11D48; font-size: 12px; line-height: 1; }
@keyframes sgPillA {
  0%, 100% { transform: rotate(-4deg) translateY(0); }
  50% { transform: rotate(-3deg) translateY(-4px); }
}
@keyframes sgPillB {
  0%, 100% { transform: rotate(3deg) translateY(0); }
  50% { transform: rotate(2deg) translateY(4px); }
}

/* 角色区 */
.role-section { margin-top: 6px; }
.role-head { display: flex; align-items: flex-end; justify-content: space-between; margin-bottom: 10px; padding: 0 2px; }
.role-head-left { display: flex; flex-direction: column; }
.role-title { font-size: 17px; font-weight: 800; color: var(--c-text-strong); line-height: 1.35; letter-spacing: 0.2px; }
.role-subtitle { margin-top: 2px; font-size: 11.5px; color: var(--c-text-weak); line-height: 1.5; }
.role-count { display: flex; align-items: baseline; gap: 3px; }
.role-count-num { font-size: 19px; font-weight: 900; color: var(--c-primary); line-height: 1; font-variant-numeric: tabular-nums; }
.role-count-text { font-size: 8px; font-weight: 800; letter-spacing: 1.2px; color: var(--c-text-weak); }
.role-card {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 13px;
  margin-bottom: 10px;
  border-radius: 20px;
  background: #FFFFFF;
  border: 1px solid rgba(226, 232, 240, 0.6);
  box-shadow: 0 8px 24px rgba(37, 70, 140, 0.07), 0 1px 2px rgba(37, 70, 140, 0.04);
  overflow: hidden;
  transition: transform 0.2s cubic-bezier(0.22, 0.8, 0.24, 1), box-shadow 0.2s ease, background 0.2s ease;
  animation: sgFadeUp 0.55s cubic-bezier(0.22, 0.8, 0.24, 1) both;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.role-card::before {
  content: '';
  position: absolute;
  right: -28px;
  top: -34px;
  width: 108px;
  height: 108px;
  border-radius: 50%;
  opacity: 0.55;
  pointer-events: none;
}
.role-card--student::before { background: radial-gradient(circle, rgba(47, 107, 255, 0.16) 0%, rgba(47, 107, 255, 0) 70%); }
.role-card--organizer::before { background: radial-gradient(circle, rgba(15, 169, 154, 0.18) 0%, rgba(15, 169, 154, 0) 70%); }
.role-card--admin::before { background: radial-gradient(circle, rgba(124, 92, 252, 0.16) 0%, rgba(124, 92, 252, 0) 70%); }
.role-card--pressed { transform: scale(0.982); background: #FBFDFF; box-shadow: 0 3px 10px rgba(37, 70, 140, 0.07); }
.role-icon-wrap { position: relative; z-index: 1; width: 46px; height: 46px; border-radius: 15px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.role-icon { font-size: 24px; line-height: 1; }
.role-info { position: relative; z-index: 1; flex: 1; min-width: 0; display: flex; flex-direction: column; }
.role-name-line { display: flex; align-items: center; gap: 7px; }
.role-name { font-size: 16.5px; font-weight: 800; color: var(--c-text-strong); line-height: 1.35; letter-spacing: 0.2px; }
.role-badge { display: inline-flex; align-items: center; height: 19px; padding: 0 7px; border-radius: 6px; font-size: 10px; font-weight: 700; line-height: 1; white-space: nowrap; }
.role-sub { margin-top: 2px; font-size: 11.5px; color: var(--c-text-weak); line-height: 1.5; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.role-desc { margin-top: 2px; font-size: 12px; color: var(--c-text-sub); line-height: 1.5; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.role-enter { display: flex; align-items: center; gap: 3px; margin-top: 5px; font-size: 11.5px; font-weight: 800; line-height: 1.4; letter-spacing: 0.2px; }
.role-arrow { width: 5px; height: 5px; border-top: 1.7px solid; border-right: 1.7px solid; transform: rotate(45deg); margin-left: 1px; margin-top: -1px; border-radius: 0.5px; }

/* 游客入口与页脚 */
.guest-row { display: flex; justify-content: center; margin-top: 4px; }
.guest-btn { display: inline-flex; align-items: center; gap: 8px; height: 44px; padding: 0 16px; border-radius: 999px; background: rgba(255, 255, 255, 0.66); border: 1px solid rgba(255, 255, 255, 0.95); box-shadow: 0 4px 14px rgba(37, 70, 140, 0.05); transition: transform 0.18s ease, opacity 0.18s ease; }
.guest-main { font-size: 12.5px; font-weight: 800; color: var(--c-text); }
.guest-divider { width: 1px; height: 11px; background: rgba(138, 148, 166, 0.4); }
.guest-sub { font-size: 11.5px; color: var(--c-text-weak); font-weight: 500; }
.guest-arrow { width: 5px; height: 5px; border-top: 1.5px solid var(--c-text-weak); border-right: 1.5px solid var(--c-text-weak); transform: rotate(45deg); margin-left: 1px; }
.login-footer { margin-top: 18px; display: flex; flex-direction: column; align-items: center; }
.footer-line { display: flex; align-items: center; gap: 9px; width: 100%; justify-content: center; }
.footer-rule { width: 22px; height: 1px; background: rgba(138, 148, 166, 0.35); flex-shrink: 0; }
.footer-text { font-size: 10.5px; color: var(--c-text-weak); letter-spacing: 0.4px; white-space: nowrap; font-weight: 500; }
.footer-note { margin-top: 5px; font-size: 9.5px; color: #A6B0C0; letter-spacing: 0.3px; text-align: center; line-height: 1.6; }

@media (max-width: 350px) {
  .login-page { padding-left: 17px; padding-right: 17px; }
  .hero { margin-top: 18px; }
  .hero-title { font-size: 26px; letter-spacing: 0.2px; }
  .hero-desc { font-size: 12px; }
  .hero-star { font-size: 18px; }
  .ticket { left: 8px; right: 8px; padding-left: 13px; padding-right: 13px; }
  .ticket-title { font-size: 16.5px; }
  .ticket-seat { display: none; }
  .role-card { padding: 11px 11px; gap: 10px; }
  .role-icon-wrap { width: 42px; height: 42px; border-radius: 13px; }
  .role-icon { font-size: 22px; }
  .role-name { font-size: 16px; }
  .term-pill { padding: 0 8px; font-size: 10px; }
  .float-pill { height: 25px; padding: 0 8px; font-size: 10px; }
}
</style>
