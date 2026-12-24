/**
 * 拾光校园 · 全局 Pinia Store（defineStore('app')）
 * 所有页面共用：演示登录、活动浏览、报名、收藏、组织者与管理员业务。
 * 持久化：uni.setStorageSync('shiguang-campus-v1', { activities, registrations, favorites, currentUser })
 */
import { defineStore } from 'pinia';
import { initSeed } from '../data/seed.js';
import { DEMO_USERS, ROLE_HOME, ROLE_META } from '../data/users.js';
import { toISOPlus8 } from '../utils/format.js';
import {
  ACTIVITY_CATEGORIES, getRegistrationStatusMeta, getActivityStatusMeta, statusLabel,
  isOccupyingStatus,
} from '../utils/status.js';
import { getRemaining as calcRemaining, computeStats, computeOverview } from '../utils/activityRules.js';
import { api, getToken, setToken, clearToken, PROBE_TIMEOUT } from '../api/client.js';

// ------------------------------------------------------------------ API 模式探测（模块级，避免被 Pinia 响应式包装）
let apiProbePromise = null;
let apiProbeReady = null;
let apiProbePending = false;

function isForcedLocal() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.__SHIGUANG_FORCE_LOCAL__ === true) return true;
    if (typeof process !== 'undefined' && process.env && process.env.SHIGUANG_LOCAL_MODE === '1') return true;
  } catch (err) {
    // 环境探测失败时按正常流程处理
  }
  return false;
}

function apiFailMessage(err) {
  return err && err.message ? String(err.message) : '操作失败';
}

/** 后端健康检查整个应用只发一次；失败保持本地模式，不抛异常。 */
function probeBackendHealth() {
  if (!apiProbePromise) {
    apiProbePromise = Promise.resolve()
      .then(() => api.get('/health', { timeout: PROBE_TIMEOUT }))
      .then(() => true, () => false);
  }
  return apiProbePromise;
}

/** 首次 init 触发：健康检查通过后切到 api 模式并同步云端快照；不阻塞调用方。 */
function startApiProbe(store) {
  if (apiProbePending && apiProbeReady) return apiProbeReady;
  apiProbePending = true;
  apiProbeReady = probeBackendHealth()
    .then(async (ok) => {
      if (ok) {
        store.dataMode = 'api';
        try {
          await store.syncFromServer();
        } catch (err) {
          // syncFromServer 已内部兜底
        }
        return true;
      }
      if (store.dataMode !== 'api') store.dataMode = 'local';
      return false;
    })
    .catch(() => {
      if (store.dataMode !== 'api') store.dataMode = 'local';
      return false;
    })
    .then((ok) => {
      apiProbePending = false;
      return ok;
    });
  return apiProbeReady;
}

export const STORAGE_KEY = 'shiguang-campus-v1';
export { DEMO_USERS, ROLE_HOME, ROLE_META };

const clone = (val) => (val === undefined ? undefined : JSON.parse(JSON.stringify(val)));
const str = (v) => (v === undefined || v === null ? '' : String(v).trim());
const toBool = (v, fallback = false) => {
  if (v === undefined || v === null || v === '') return fallback;
  return v === true || v === 1 || v === '1' || v === 'true' || v === 'on';
};
const toList = (v) => {
  if (Array.isArray(v)) return v.map((s) => String(s ?? '').trim()).filter(Boolean);
  if (typeof v === 'string') return v.split(/\r?\n/).map((s) => s.replace(/^[\s•·\-*]+/, '').trim()).filter(Boolean);
  return [];
};

function readStorage() {
  try {
    if (typeof uni === 'undefined' || !uni || typeof uni.getStorageSync !== 'function') return null;
    const raw = uni.getStorageSync(STORAGE_KEY);
    if (!raw) return null;
    const obj = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return obj && typeof obj === 'object' ? obj : null;
  } catch (err) {
    return null;
  }
}

/** 把 'YYYY-MM-DD HH:mm' / 'YYYY-MM-DDTHH:mm' 归一化为 +08:00 的 ISO 字符串；其他输入原样返回 */
function normalizeDateTime(v) {
  if (v === undefined || v === null || v === '') return '';
  if (typeof v === 'number') return toISOPlus8(v);
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? '' : toISOPlus8(v.getTime());
  const s = String(v).trim();
  const m = s.match(/^(\d{4}-\d{1,2}-\d{1,2})[ T](\d{1,2}:\d{2})(?::(\d{2}))?$/);
  if (m) {
    const [y, mo, d] = m[1].split('-').map(Number);
    const [hh, mi] = m[2].split(':').map(Number);
    const sec = m[3] ? Number(m[3]) : 0;
    return toISOPlus8(new Date(y, mo - 1, d, hh, mi, sec).getTime());
  }
  return s;
}

const DEFAULT_COVER = {
  gradient: 'linear-gradient(135deg, #1E3A8A 0%, #2F6BFF 55%, #5EA8FF 100%)',
  accent: '#BBD8FF',
  emoji: '✨',
  kicker: 'SHIGUANG CAMPUS · 校园活动',
  pattern: 'glow',
};

function normalizeCover(cover, base) {
  const fallback = { ...DEFAULT_COVER, ...(base && typeof base === 'object' ? base : {}) };
  let src = cover;
  if (typeof src === 'string') src = { gradient: src };
  if (src === undefined || src === null) src = {};
  if (typeof src !== 'object') src = {};
  return {
    gradient: str(src.gradient) || fallback.gradient,
    accent: str(src.accent) || fallback.accent,
    emoji: str(src.emoji) || fallback.emoji,
    kicker: str(src.kicker) || fallback.kicker,
    pattern: str(src.pattern) || fallback.pattern,
  };
}

function makeActivityId(activities, now) {
  const base = 'act_' + now;
  let id = base;
  let i = 1;
  while (activities.some((a) => a.id === id)) { i += 1; id = base + '_' + i; }
  return id;
}

function makeRegId(registrations, now) {
  const base = 'reg_' + now;
  let id = base;
  let i = 1;
  while (registrations.some((r) => r.id === id)) { i += 1; id = base + '_' + i; }
  return id;
}

function makeCheckinCode(now, seq) {
  const n = (Math.abs(Math.floor(now)) + (seq + 1) * 7919) % 900000;
  return String(100000 + n);
}

/** 校验活动必填信息（用于提交审核）。返回错误文案数组 */
function validateActivityForSubmit(a) {
  const errors = [];
  const title = str(a.title);
  if (title.length < 2) errors.push('请填写活动标题（至少 2 个字）');
  if (!ACTIVITY_CATEGORIES.includes(a.category)) errors.push('请选择活动分类');
  const start = a.startTime ? new Date(a.startTime).getTime() : NaN;
  const end = a.endTime ? new Date(a.endTime).getTime() : NaN;
  const deadline = a.registrationDeadline ? new Date(a.registrationDeadline).getTime() : NaN;
  if (!Number.isFinite(start)) errors.push('请选择有效的活动开始时间');
  if (!Number.isFinite(end)) errors.push('请选择有效的活动结束时间');
  if (Number.isFinite(start) && Number.isFinite(end) && end <= start) errors.push('活动结束时间需晚于开始时间');
  if (!Number.isFinite(deadline)) errors.push('请选择有效的报名截止时间');
  if (Number.isFinite(deadline) && Number.isFinite(start) && deadline >= start) errors.push('报名截止时间需早于活动开始时间');
  if (Number.isFinite(deadline) && deadline <= Date.now()) errors.push('报名截止时间需晚于当前时间');
  if (!str(a.location)) errors.push('请填写活动地点');
  const cap = Number(a.capacity);
  if (!Number.isFinite(cap) || cap <= 0 || Math.floor(cap) !== cap) errors.push('活动容量需为大于 0 的整数');
  return errors;
}

export const useAppStore = defineStore('app', {
  state: () => ({
    currentUser: null,
    activities: [],
    registrations: [],
    favorites: [],
    seeded: false,
    resetAt: null,
    dataMode: 'local',
  }),

  getters: {
    isLoggedIn: (state) => !!state.currentUser,
    currentRole: (state) => (state.currentUser ? state.currentUser.role : 'guest'),
    publishedActivities: (state) => state.activities.filter((a) => a.status === 'published'),
  },

  actions: {
    // ------------------------------------------------------------------ 内部工具
    _ensureInit() {
      if (!this.seeded) this.init();
    },
    _persistState() {
      try {
        const payload = {
          activities: this.activities,
          registrations: this.registrations,
          favorites: this.favorites,
          currentUser: this.currentUser,
        };
        if (typeof uni !== 'undefined' && uni && typeof uni.setStorageSync === 'function') {
          uni.setStorageSync(STORAGE_KEY, payload);
        }
        return true;
      } catch (err) {
        return false;
      }
    },
    _canManageActivity(activity) {
      const u = this.currentUser;
      if (!u || !activity) return false;
      if (u.role === 'admin') return true;
      return u.role === 'organizer' && activity.organizerId === u.id;
    },

    // ------------------------------------------------------------------ 初始化 / 登录
    /** 应用启动时调用：有本地数据（或空活动列表也是有效数据）则恢复，否则写入种子数据 */
    init() {
      if (this.seeded) return;
      const stored = readStorage();
      if (stored && Array.isArray(stored.activities)) {
        this.activities = stored.activities;
        this.registrations = Array.isArray(stored.registrations) ? stored.registrations : [];
        this.favorites = Array.isArray(stored.favorites) ? stored.favorites : [];
        this.currentUser = stored.currentUser && stored.currentUser.role ? stored.currentUser : null;
        this.seeded = true;
        this.resetAt = toISOPlus8(Date.now());
      } else {
        const seed = initSeed(Date.now());
        this.activities = seed.activities;
        this.registrations = seed.registrations;
        this.favorites = seed.favorites;
        this.currentUser = null;
        this.seeded = true;
        this.resetAt = toISOPlus8(Date.now());
        this._persistState();
      }
      if (isForcedLocal()) return;
      startApiProbe(this);
    },
    /** 从后端 /bootstrap 拉取当前身份可见的快照并覆盖本地缓存；网络失败返回 false 且不改动本地状态。 */
    async syncFromServer() {
      const fetchBootstrap = () => api.get('/bootstrap');
      try {
        let res;
        try {
          res = await fetchBootstrap();
        } catch (err) {
          if (err && (err.status === 401 || err.status === 403) && getToken()) {
            clearToken();
            this.currentUser = null;
            res = await fetchBootstrap();
          } else {
            throw err;
          }
        }
        const data = res && typeof res === 'object' ? res : {};
        this.activities = Array.isArray(data.activities) ? data.activities : [];
        this.registrations = Array.isArray(data.registrations) ? data.registrations : [];
        this.favorites = Array.isArray(data.favorites) ? data.favorites : [];
        this.currentUser = data.currentUser || null;
        this.seeded = true;
        this.resetAt = data.serverTime || toISOPlus8(Date.now());
        this._persistState();
        return true;
      } catch (err) {
        return false;
      }
    },
    /** 演示登录：role 为 'student' | 'organizer' | 'admin' */
    loginAs(role) {
      this._ensureInit();
      if (apiProbePending && apiProbeReady) {
        // 探测尚未完成：等它决定模式（并同步完快照）后再走对应分支
        return apiProbeReady.then(() => this.loginAs(role));
      }
      const base = DEMO_USERS[role];
      if (!base) return { ok: false, message: '未知的演示角色' };
      if (this.dataMode === 'api') {
        return (async () => {
          try {
            const data = await api.post('/auth/login', { role });
            if (data && data.token) setToken(data.token);
            await this.syncFromServer();
            const name = (this.currentUser && this.currentUser.name) || (data && data.user && data.user.name) || base.name;
            return { ok: true, message: '欢迎回来，' + name, user: clone(this.currentUser), home: ROLE_HOME[role] };
          } catch (err) {
            if (err && err.isNetwork) {
              // 后端不可达：回退本地演示模式并继续原本地登录逻辑
              this.dataMode = 'local';
              return this.loginAs(role);
            }
            return { ok: false, message: apiFailMessage(err) };
          }
        })();
      }
      this.currentUser = clone(base);
      this._persistState();
      return { ok: true, message: '欢迎回来，' + base.name, user: clone(this.currentUser), home: ROLE_HOME[role] };
    },
    logout() {
      this._ensureInit();
      if (this.dataMode === 'api') {
        return (async () => {
          try {
            await api.post('/auth/logout');
          } catch (err) {
            // 无状态 JWT：退出接口失败也忽略，前端继续清理登录态
          }
          clearToken();
          this.currentUser = null;
          this._persistState();
          await this.syncFromServer();
          return { ok: true, message: '已退出登录' };
        })();
      }
      this.currentUser = null;
      this._persistState();
      return { ok: true, message: '已退出登录' };
    },
    /** 还原种子数据并退出登录（回到登录页） */
    resetDemoData() {
      if (this.dataMode === 'api') {
        return (async () => {
          try {
            await api.post('/demo/reset');
            clearToken();
            this.currentUser = null;
            this._persistState();
            await this.syncFromServer();
            return { ok: true, message: '演示数据已重置' };
          } catch (err) {
            return { ok: false, message: apiFailMessage(err) };
          }
        })();
      }
      const now = Date.now();
      const seed = initSeed(now);
      this.activities = seed.activities;
      this.registrations = seed.registrations;
      this.favorites = seed.favorites;
      this.currentUser = null;
      this.seeded = true;
      this.resetAt = toISOPlus8(now);
      this._persistState();
      return { ok: true, message: '演示数据已重置' };
    },

    // ------------------------------------------------------------------ 活动读取
    getActivity(id) {
      this._ensureInit();
      return this.activities.find((a) => a.id === id) || null;
    },
    getRemaining(activity) {
      this._ensureInit();
      return calcRemaining(activity, this.registrations, Date.now());
    },
    incrementViews(id) {
      this._ensureInit();
      if (this.dataMode === 'api') {
        return api.get('/activities/' + id)
          .then((data) => {
            if (!data || typeof data !== 'object') return undefined;
            const views = Number(data.views) || 0;
            this.activities = this.activities.map((a) => (a.id === id ? { ...a, views } : a));
            this._persistState();
            return views;
          })
          .catch(() => undefined);
      }
      const act = this.activities.find((a) => a.id === id);
      if (!act) return false;
      const views = (Number(act.views) || 0) + 1;
      this.activities = this.activities.map((a) => (a.id === id ? { ...a, views } : a));
      this._persistState();
      return views;
    },
    getOrganizerActivities(organizerId) {
      this._ensureInit();
      let targetId = organizerId;
      if (!targetId) {
        if (!this.currentUser) return [];
        if (this.currentUser.role !== 'admin') targetId = this.currentUser.id;
      }
      const list = targetId ? this.activities.filter((a) => a.organizerId === targetId) : this.activities.slice();
      return list.slice().sort((a, b) => new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime());
    },
    registrationsForActivity(activityId) {
      this._ensureInit();
      return this.registrations.filter((r) => r.activityId === activityId).slice().sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    },
    pendingRegistrations(activityId) {
      this._ensureInit();
      const u = this.currentUser;
      if (!u) return [];
      if (u.role === 'student') return [];
      let list = this.registrations.filter((r) => r.status === 'pending');
      if (activityId) {
        list = list.filter((r) => r.activityId === activityId);
      }
      if (u.role !== 'admin') {
        const owned = new Set(this.activities.filter((a) => a.organizerId === u.id).map((a) => a.id));
        list = list.filter((r) => owned.has(r.activityId));
      }
      return list.slice().sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    },
    getRegistrationStatusMeta(status) {
      return getRegistrationStatusMeta(status);
    },
    getActivityStatusMeta(status) {
      return getActivityStatusMeta(status);
    },
    statusLabel(status, type) {
      return statusLabel(status, type);
    },

    // ------------------------------------------------------------------ 收藏
    isFavorite(activityId) {
      if (!this.currentUser || this.currentUser.role !== 'student') return false;
      return (this.favorites || []).includes(activityId);
    },
    /** 学生收藏 / 取消收藏；返回 boolean：当前是否已收藏 */
    toggleFavorite(activityId) {
      this._ensureInit();
      if (this.dataMode === 'api') {
        const current = this.currentUser;
        if (!current || current.role !== 'student') return false;
        return api.post('/activities/' + activityId + '/favorite')
          .then((data) => {
            const favorited = !!(data && data.favorited);
            const exists = this.favorites.includes(activityId);
            if (favorited && !exists) this.favorites = [...this.favorites, activityId];
            else if (!favorited && exists) this.favorites = this.favorites.filter((fid) => fid !== activityId);
            this._persistState();
            return favorited;
          })
          .catch(() => false);
      }
      const u = this.currentUser;
      if (!u || u.role !== 'student') return false;
      if (!this.activities.some((a) => a.id === activityId)) return false;
      const exists = this.favorites.includes(activityId);
      this.favorites = exists ? this.favorites.filter((id) => id !== activityId) : [...this.favorites, activityId];
      this._persistState();
      return !exists;
    },

    // ------------------------------------------------------------------ 学生报名
    /**
     * 报名活动。
     * @param {string} activityId
     * @param {object} form { name, studentId, college, majorClass, phone, remark? }
     * @returns {{ok:boolean,message:string,registration?:object}}
     */
    registerActivity(activityId, form = {}) {
      this._ensureInit();
      if (this.dataMode === 'api') {
        return (async () => {
          try {
            const payload = form && typeof form === 'object' ? form : {};
            const data = await api.post('/activities/' + activityId + '/register', payload);
            await this.syncFromServer();
            return {
              ok: true,
              message: data && data.status === 'pending' ? '报名已提交，请等待组织者审核' : '报名成功',
              registration: data,
            };
          } catch (err) {
            return { ok: false, message: apiFailMessage(err) };
          }
        })();
      }
      const fail = (message) => ({ ok: false, message });
      const u = this.currentUser;
      if (!u) return fail('请先登录后再报名');
      if (u.role !== 'student') return fail('仅学生账号可以报名活动');
      const activity = this.activities.find((a) => a.id === activityId);
      if (!activity) return fail('活动不存在或已被删除');
      if (activity.status !== 'published') {
        if (activity.status === 'offline') return fail('活动已下线，暂不可报名');
        return fail('活动尚未发布，暂不可报名');
      }
      const status = calcRemaining(activity, this.registrations, Date.now());
      if (status.isEnded) return fail('活动已结束，无法报名');
      if (status.isDeadlinePassed) return fail(status.isStarted ? '活动已开始，无法报名' : '报名已截止，下次要早一点哦');
      if (status.isStarted) return fail('活动已开始，无法报名');
      if (status.isFull) return fail('名额已满，可以看看其他活动');
      const duplicated = this.registrations.some((r) => r.activityId === activityId && r.userId === u.id && isOccupyingStatus(r.status));
      if (duplicated) return fail('你已报名该活动，请勿重复提交');

      const f = form && typeof form === 'object' ? form : {};
      const name = str(f.name) || str(u.name);
      const studentId = str(f.studentId) || str(u.studentId);
      const phone = str(f.phone) || str(u.phone);
      const college = str(f.college) || str(u.college);
      const majorClass = str(f.majorClass) || str(f.className) || str(u.className);
      const remark = str(f.remark).slice(0, 200);
      if (name.length < 2) return fail('请填写真实姓名（至少 2 个字）');
      if (!/^[A-Za-z0-9]{6,20}$/.test(studentId)) return fail('学号格式不正确，请输入 6–20 位数字或字母');
      if (!/^1[3-9]\d{9}$/.test(phone)) return fail('手机号格式不正确，请输入 11 位大陆手机号');
      if (!college) return fail('请填写所在学院');
      if (!majorClass) return fail('请填写专业班级');

      const now = Date.now();
      const registration = {
        id: makeRegId(this.registrations, now),
        activityId,
        userId: u.id,
        name,
        studentId,
        college,
        majorClass,
        phone,
        remark,
        status: activity.auditRequired ? 'pending' : 'approved',
        checkedIn: false,
        createdAt: toISOPlus8(now),
        checkinCode: makeCheckinCode(now, this.registrations.length),
      };
      if (!activity.auditRequired) {
        registration.reviewedAt = registration.createdAt;
      }
      // 提交前用最新状态再校验一次（防止在构造期间状态变化）
      const latest = calcRemaining(activity, this.registrations, Date.now());
      if (!latest.canSignup) return fail(latest.isFull ? '名额已满，可以看看其他活动' : '当前暂不可报名，请刷新后重试');

      this.registrations = [...this.registrations, registration];
      this._persistState();
      return {
        ok: true,
        message: activity.auditRequired ? '报名信息已提交，请等待组织者审核' : '报名成功！记得准时参加哦',
        registration: clone(registration),
      };
    },
    /** 学生取消自己的报名（报名截止前且未签到；待审核 / 已通过均可取消，名额立即释放） */
    cancelRegistration(regId) {
      this._ensureInit();
      if (this.dataMode === 'api') {
        return (async () => {
          try {
            const data = await api.post('/registrations/' + regId + '/cancel');
            await this.syncFromServer();
            return { ok: true, message: '已取消报名，名额已释放', registration: data };
          } catch (err) {
            return { ok: false, message: apiFailMessage(err) };
          }
        })();
      }
      const fail = (message) => ({ ok: false, message });
      const u = this.currentUser;
      if (!u) return fail('请先登录');
      const reg = this.registrations.find((r) => r.id === regId);
      if (!reg) return fail('报名记录不存在或已被删除');
      if (reg.userId !== u.id) return fail('无权取消他人的报名');
      if (reg.status === 'checked_in') return fail('已签到的报名无法取消');
      if (reg.status === 'cancelled') return fail('报名已取消，无需重复操作');
      if (reg.status === 'rejected') return fail('报名已被驳回，无需取消');
      const activity = this.activities.find((a) => a.id === reg.activityId);
      if (!activity) return fail('对应活动不存在，无法取消报名');
      const deadline = new Date(activity.registrationDeadline).getTime();
      if (!Number.isFinite(deadline) || Date.now() >= deadline) return fail('报名已截止，无法取消报名，请及时联系组织者');
      const now = Date.now();
      this.registrations = this.registrations.map((r) => (r.id === regId ? { ...r, status: 'cancelled', cancelledAt: toISOPlus8(now) } : r));
      this._persistState();
      return { ok: true, message: '已取消报名，名额已释放' };
    },
    /** 当前登录学生的报名记录（按创建时间倒序，含有效与历史记录）；可传 userId 查询指定学生 */
    myRegistrations(userId) {
      this._ensureInit();
      const target = userId || (this.currentUser ? this.currentUser.id : '');
      if (!target) return [];
      return this.registrations
        .filter((r) => r.userId === target)
        .slice()
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    },

    // ------------------------------------------------------------------ 组织者：活动编辑与流转
    /**
     * 保存活动（新建或更新）。options.submit 为 true 时同时提交审核。
     * 仅草稿 / 已驳回的活动可编辑；保存草稿后 status 为 draft，提交后为 pending_review。
     * @returns {{ok:boolean,message:string,activity?:object}}
     */
    saveActivity(payload, options = {}) {
      this._ensureInit();
      if (this.dataMode === 'api') {
        return (async () => {
          try {
            const p = payload && typeof payload === 'object' ? payload : {};
            const submit = !!(options && options.submit);
            const body = { ...p, submit };
            const data = await (p.id ? api.put('/activities/' + p.id, body) : api.post('/activities', body));
            await this.syncFromServer();
            return {
              ok: true,
              message: submit ? '已提交审核，请耐心等待管理员审核' : '草稿已保存',
              activity: data,
            };
          } catch (err) {
            return { ok: false, message: apiFailMessage(err) };
          }
        })();
      }
      const fail = (message, extra = {}) => ({ ok: false, message, ...extra });
      const u = this.currentUser;
      if (!u || (u.role !== 'organizer' && u.role !== 'admin')) return fail('仅活动组织者或管理员可以保存活动');
      const p = payload && typeof payload === 'object' ? payload : {};
      const submit = !!(options && options.submit);
      const now = Date.now();
      const nowIso = toISOPlus8(now);
      const existing = p.id ? this.activities.find((a) => a.id === p.id) : null;

      if (p.id && !existing) return fail('活动不存在或已被删除');
      if (existing) {
        if (!this._canManageActivity(existing)) return fail('无权编辑该活动');
        if (existing.status === 'pending_review') return fail('活动正在审核中，暂不可编辑');
        if (existing.status === 'approved') return fail('活动已通过审核、等待发布，暂不可编辑');
        if (existing.status === 'published') return fail('已发布的活动暂不可编辑，请先下线后再创建新版本');
        if (existing.status === 'offline') return fail('已下线的活动不支持再次编辑，可复制内容后新建活动');
        if (existing.status !== 'draft' && existing.status !== 'rejected') return fail('当前状态不可编辑');
      }

      const base = existing || {};
      const pick = (key, fallback) => (p[key] !== undefined ? p[key] : (base[key] !== undefined ? base[key] : fallback));
      const next = {
        id: existing ? existing.id : makeActivityId(this.activities, now),
        title: str(pick('title', '')),
        subtitle: str(pick('subtitle', '')),
        category: str(pick('category', '')),
        tag: str(pick('tag', '')),
        cover: normalizeCover(pick('cover', undefined), base.cover),
        startTime: normalizeDateTime(pick('startTime', '')),
        endTime: normalizeDateTime(pick('endTime', '')),
        registrationDeadline: normalizeDateTime(pick('registrationDeadline', '')),
        location: str(pick('location', '')),
        capacity: (() => {
          const raw = pick('capacity', '');
          const num = Number(raw);
          return Number.isFinite(num) && num > 0 ? Math.floor(num) : 0;
        })(),
        auditRequired: toBool(pick('auditRequired', false), false),
        description: toList(pick('description', [])),
        highlights: toList(pick('highlights', [])),
        notices: toList(pick('notices', [])),
        contact: str(pick('contact', '')),
        targetAudience: str(pick('targetAudience', '')),
        status: existing ? (submit ? 'pending_review' : 'draft') : (submit ? 'pending_review' : 'draft'),
        createdAt: existing ? existing.createdAt : nowIso,
        updatedAt: nowIso,
        views: existing ? (Number(existing.views) || 0) : 0,
      };
      if (u.role === 'organizer') {
        next.organizerId = existing ? existing.organizerId : u.id;
        next.organizer = (existing && existing.organizer) || u.organization || str(p.organizer) || u.name;
      } else {
        next.organizerId = str(p.organizerId) || base.organizerId || u.id;
        next.organizer = str(p.organizer) || base.organizer || u.organization || u.name;
      }

      if (submit) {
        const errors = validateActivityForSubmit(next);
        if (errors.length > 0) return fail(errors[0], { errors });
      }
      // 清除上一次驳回原因
      delete next.rejectReason;

      if (existing) {
        this.activities = this.activities.map((a) => (a.id === existing.id ? next : a));
      } else {
        this.activities = [...this.activities, next];
      }
      this._persistState();
      return {
        ok: true,
        message: submit ? '已提交审核，请耐心等待管理员审核' : '草稿已保存',
        activity: clone(next),
      };
    },

    /** 提交审核：draft / rejected -> pending_review */
    submitActivity(id) {
      this._ensureInit();
      if (this.dataMode === 'api') {
        return (async () => {
          try {
            const data = await api.post('/activities/' + id + '/submit');
            await this.syncFromServer();
            return { ok: true, message: '已提交审核，请耐心等待管理员审核', activity: data };
          } catch (err) {
            return { ok: false, message: apiFailMessage(err) };
          }
        })();
      }
      const fail = (message, extra = {}) => ({ ok: false, message, ...extra });
      const u = this.currentUser;
      if (!u || (u.role !== 'organizer' && u.role !== 'admin')) return fail('仅活动组织者或管理员可以提交活动');
      const act = this.activities.find((a) => a.id === id);
      if (!act) return fail('活动不存在或已被删除');
      if (!this._canManageActivity(act)) return fail('无权提交该活动');
      if (act.status !== 'draft' && act.status !== 'rejected') {
        if (act.status === 'pending_review') return fail('活动已在审核中，请耐心等待');
        if (act.status === 'approved') return fail('活动已通过审核，无需重复提交，可直接发布');
        if (act.status === 'published') return fail('活动已发布，无需重复提交');
        return fail('当前状态不可提交审核');
      }
      const errors = validateActivityForSubmit(act);
      if (errors.length > 0) return fail(errors[0], { errors });
      const nowIso = toISOPlus8(Date.now());
      const updated = { ...act, status: 'pending_review', updatedAt: nowIso };
      delete updated.rejectReason;
      this.activities = this.activities.map((a) => (a.id === id ? updated : a));
      this._persistState();
      return { ok: true, message: '已提交审核，请耐心等待管理员审核', activity: clone(updated) };
    },

    /** 管理员审核活动：pending_review -> approved / rejected（reject 必须填写原因） */
    reviewActivity(id, decision, reason = '') {
      this._ensureInit();
      if (this.dataMode === 'api') {
        return (async () => {
          try {
            const data = await api.post('/activities/' + id + '/review', { decision, reason });
            await this.syncFromServer();
            return {
              ok: true,
              message: decision === 'approve' ? '已通过审核，等待组织者上架发布' : '已驳回该活动',
              activity: data,
            };
          } catch (err) {
            return { ok: false, message: apiFailMessage(err) };
          }
        })();
      }
      const fail = (message) => ({ ok: false, message });
      const u = this.currentUser;
      if (!u || u.role !== 'admin') return fail('仅管理员可以审核活动');
      const act = this.activities.find((a) => a.id === id);
      if (!act) return fail('活动不存在或已被删除');
      if (act.status !== 'pending_review') return fail('该活动当前不在待审核状态');
      const nowIso = toISOPlus8(Date.now());
      if (decision === 'approve') {
        const updated = { ...act, status: 'approved', updatedAt: nowIso };
        delete updated.rejectReason;
        this.activities = this.activities.map((a) => (a.id === id ? updated : a));
        this._persistState();
        return { ok: true, message: '已通过审核，等待组织者上架发布', activity: clone(updated) };
      }
      if (decision === 'reject') {
        const r = str(reason);
        if (!r) return fail('驳回活动时必须填写驳回原因');
        const updated = { ...act, status: 'rejected', rejectReason: r, updatedAt: nowIso };
        this.activities = this.activities.map((a) => (a.id === id ? updated : a));
        this._persistState();
        return { ok: true, message: '已驳回该活动', activity: clone(updated) };
      }
      return fail('无效的审核决定');
    },

    /** 组织者发布活动：仅 approved -> published（管理员也可操作） */
    publishActivity(id) {
      this._ensureInit();
      if (this.dataMode === 'api') {
        return (async () => {
          try {
            const data = await api.post('/activities/' + id + '/publish');
            await this.syncFromServer();
            return { ok: true, message: '活动已发布，学生现在可以报名啦', activity: data };
          } catch (err) {
            return { ok: false, message: apiFailMessage(err) };
          }
        })();
      }
      const fail = (message) => ({ ok: false, message });
      const u = this.currentUser;
      if (!u || (u.role !== 'organizer' && u.role !== 'admin')) return fail('仅活动组织者或管理员可以发布活动');
      const act = this.activities.find((a) => a.id === id);
      if (!act) return fail('活动不存在或已被删除');
      if (!this._canManageActivity(act)) return fail('无权发布该活动');
      if (act.status !== 'approved') {
        if (act.status === 'draft') return fail('活动还是草稿，请先提交审核');
        if (act.status === 'rejected') return fail('活动已被驳回，请修改后重新提交审核');
        if (act.status === 'pending_review') return fail('活动尚未通过审核，暂不能发布');
        if (act.status === 'published') return fail('活动已经发布，无需重复操作');
        if (act.status === 'offline') return fail('活动已下线，需重新提交审核后才能发布');
        return fail('当前状态不可发布');
      }
      const updated = { ...act, status: 'published', updatedAt: toISOPlus8(Date.now()) };
      this.activities = this.activities.map((a) => (a.id === id ? updated : a));
      this._persistState();
      return { ok: true, message: '活动已发布，学生现在可以报名啦', activity: clone(updated) };
    },

    /** 下架活动：仅 published -> offline；已报名学生不受影响但请及时通知 */
    offlineActivity(id) {
      this._ensureInit();
      if (this.dataMode === 'api') {
        return (async () => {
          try {
            const data = await api.post('/activities/' + id + '/offline');
            await this.syncFromServer();
            const warning = (data && data.warning) || '';
            const activity = (data && data.activity) || data;
            return {
              ok: true,
              message: warning || '活动已下架',
              activity,
              warning,
              validCount: Number((data && data.validCount) || 0),
            };
          } catch (err) {
            return { ok: false, message: apiFailMessage(err) };
          }
        })();
      }
      const fail = (message) => ({ ok: false, message });
      const u = this.currentUser;
      if (!u || (u.role !== 'organizer' && u.role !== 'admin')) return fail('仅活动组织者或管理员可以下线活动');
      const act = this.activities.find((a) => a.id === id);
      if (!act) return fail('活动不存在或已被删除');
      if (!this._canManageActivity(act)) return fail('无权下线该活动');
      if (act.status !== 'published') return fail('仅已发布的活动可以下线');
      const updated = { ...act, status: 'offline', updatedAt: toISOPlus8(Date.now()) };
      this.activities = this.activities.map((a) => (a.id === id ? updated : a));
      this._persistState();
      const validCount = this.registrations.filter((r) => r.activityId === id && isOccupyingStatus(r.status)).length;
      return {
        ok: true,
        message: validCount > 0 ? '活动已下线，请及时通知已报名的 ' + validCount + ' 位同学' : '活动已下线',
        validCount,
        activity: clone(updated),
      };
    },

    /**
     * 删除活动：允许 draft / rejected / offline / approved / published（published 会先下架）。
     * pending_review 不可删除；如存在有效报名，返回 warning 提示并同步移除关联报名与收藏。
     */
    deleteActivity(id) {
      this._ensureInit();
      if (this.dataMode === 'api') {
        return (async () => {
          try {
            const data = (await api.del('/activities/' + id)) || {};
            await this.syncFromServer();
            const warning = data.warning || '';
            return {
              ok: true,
              message: warning || '活动已删除',
              warning,
              validCount: Number(data.validCount || 0),
              removedRegistrations: Number(data.removedRegistrations || 0),
              deleted: true,
            };
          } catch (err) {
            return { ok: false, message: apiFailMessage(err) };
          }
        })();
      }
      const fail = (message) => ({ ok: false, message });
      const u = this.currentUser;
      if (!u || (u.role !== 'organizer' && u.role !== 'admin')) return fail('仅活动组织者或管理员可以删除活动');
      const act = this.activities.find((a) => a.id === id);
      if (!act) return fail('活动不存在或已被删除');
      if (!this._canManageActivity(act)) return fail('无权删除该活动');
      if (act.status === 'pending_review') return fail('活动正在审核中，暂不可删除，请等待审核结果');
      const validCount = this.registrations.filter((r) => r.activityId === id && isOccupyingStatus(r.status)).length;
      const removedRegistrations = this.registrations.filter((r) => r.activityId === id).length;
      this.activities = this.activities.filter((a) => a.id !== id);
      this.registrations = this.registrations.filter((r) => r.activityId !== id);
      this.favorites = this.favorites.filter((fid) => fid !== id);
      this._persistState();
      let message = act.status === 'published' ? '已下架并删除该活动' : '活动已删除';
      let warning = '';
      if (validCount > 0) {
        warning = '该活动已有 ' + validCount + ' 位有效报名同学，删除后请及时通知他们。';
        message += '；' + warning;
      }
      return { ok: true, message, warning, validCount, removedRegistrations };
    },

    // ------------------------------------------------------------------ 报名审核 / 签到
    /**
     * 审核单条报名：仅对应活动组织者或管理员；pending -> approved / rejected（驳回必填原因）
     */
    reviewRegistration(regId, decision, reason = '') {
      this._ensureInit();
      if (this.dataMode === 'api') {
        return (async () => {
          try {
            const data = await api.post('/registrations/' + regId + '/review', { decision, reason });
            await this.syncFromServer();
            const known = this.registrations.find((r) => r.id === regId);
            const name = (data && data.name) || (known && known.name) || '';
            const message = decision === 'approve' ? '已通过 ' + name + ' 的报名' : '已驳回 ' + name + ' 的报名';
            return { ok: true, message, registration: data };
          } catch (err) {
            return { ok: false, message: apiFailMessage(err) };
          }
        })();
      }
      const fail = (message) => ({ ok: false, message });
      const u = this.currentUser;
      if (!u) return fail('请先登录');
      const reg = this.registrations.find((r) => r.id === regId);
      if (!reg) return fail('报名记录不存在');
      const act = this.activities.find((a) => a.id === reg.activityId);
      if (!act) return fail('对应活动不存在');
      if (!this._canManageActivity(act)) return fail('无权审核该活动的报名');
      if (reg.status !== 'pending') return fail('仅待审核的报名可以审核');
      if (decision !== 'approve' && decision !== 'reject') return fail('无效的审核决定');
      const nowIso = toISOPlus8(Date.now());
      if (decision === 'reject') {
        const r = str(reason);
        if (!r) return fail('驳回报名时必须填写原因');
        const updated = { ...reg, status: 'rejected', reviewReason: r, reviewedAt: nowIso, reviewedBy: u.id };
        this.registrations = this.registrations.map((x) => (x.id === regId ? updated : x));
        this._persistState();
        return { ok: true, message: '已驳回 ' + reg.name + ' 的报名', registration: clone(updated) };
      }
      const updated = { ...reg, status: 'approved', reviewedAt: nowIso, reviewedBy: u.id };
      delete updated.reviewReason;
      this.registrations = this.registrations.map((x) => (x.id === regId ? updated : x));
      this._persistState();
      return { ok: true, message: '已通过 ' + reg.name + ' 的报名', registration: clone(updated) };
    },

    /**
     * 批量审核报名。逐条处理并汇总，部分失败不影响已成功的记录。
     * @returns {{ok:boolean,message:string,successCount:number,failed:Array<{id:string,message:string}>,results:Array}}
     */
    batchReviewRegistrations(ids, decision, reason = '') {
      this._ensureInit();
      if (this.dataMode === 'api') {
        return (async () => {
          try {
            const data = (await api.post('/registrations/batch-review', { ids, decision, reason })) || {};
            await this.syncFromServer();
            const successCount = Number(data.successCount || 0);
            const failed = Array.isArray(data.failed) ? data.failed : [];
            const results = Array.isArray(data.results) ? data.results : [];
            const ok = successCount > 0 && failed.length === 0;
            return {
              ok,
              message: data.message || '操作完成',
              successCount,
              failed,
              results,
            };
          } catch (err) {
            return { ok: false, message: apiFailMessage(err), successCount: 0, failed: [], results: [] };
          }
        })();
      }
      const list = Array.isArray(ids) ? ids : [];
      if (list.length === 0) return { ok: false, message: '请选择要审核的报名', successCount: 0, failed: [], results: [] };
      if (decision !== 'approve' && decision !== 'reject') return { ok: false, message: '无效的审核决定', successCount: 0, failed: [], results: [] };
      if (decision === 'reject' && !str(reason)) return { ok: false, message: '驳回报名时必须填写原因', successCount: 0, failed: [], results: [] };
      let successCount = 0;
      const failed = [];
      const results = [];
      list.forEach((id) => {
        const res = this.reviewRegistration(id, decision, reason);
        results.push(res);
        if (res.ok) successCount += 1;
        else failed.push({ id, message: res.message });
      });
      const verb = decision === 'approve' ? '通过' : '驳回';
      let message = '';
      if (failed.length === 0) message = '已' + verb + ' ' + successCount + ' 条报名';
      else if (successCount > 0) message = '已' + verb + ' ' + successCount + ' 条，另有 ' + failed.length + ' 条失败：' + failed[0].message;
      else message = '操作失败：' + failed[0].message;
      return { ok: failed.length === 0 && successCount > 0, message, successCount, failed, results };
    },

    /**
     * 现场签到：仅对应活动组织者或管理员，且报名为已通过（approved）未签到。
     * 传入 code 且报名含 checkinCode 时进行校验（简化版：6 位数字签到码）。
     */
    checkInRegistration(regId, code) {
      this._ensureInit();
      if (this.dataMode === 'api') {
        return (async () => {
          try {
            const body = (code !== undefined && code !== '') ? { code } : {};
            const data = await api.post('/registrations/' + regId + '/checkin', body);
            await this.syncFromServer();
            return { ok: true, message: '签到成功', registration: data };
          } catch (err) {
            return { ok: false, message: apiFailMessage(err) };
          }
        })();
      }
      const fail = (message) => ({ ok: false, message });
      const u = this.currentUser;
      if (!u) return fail('请先登录');
      const reg = this.registrations.find((r) => r.id === regId);
      if (!reg) return fail('报名记录不存在');
      const act = this.activities.find((a) => a.id === reg.activityId);
      if (!act) return fail('对应活动不存在');
      if (!this._canManageActivity(act)) return fail('仅活动组织者或管理员可以办理签到');
      if (reg.status === 'pending') return fail('该报名尚未通过审核，不能签到');
      if (reg.status === 'rejected') return fail('该报名已被驳回，无法签到');
      if (reg.status === 'cancelled') return fail('该报名已取消，无法签到');
      if (reg.status === 'checked_in' || reg.checkedIn) return fail('该报名已完成签到，请勿重复操作');
      if (reg.status !== 'approved') return fail('当前报名状态不可签到');
      const inputCode = str(code);
      if (inputCode && reg.checkinCode && inputCode !== String(reg.checkinCode)) return fail('签到码不正确，请核对后重试');
      const nowIso = toISOPlus8(Date.now());
      const updated = { ...reg, status: 'checked_in', checkedIn: true, checkedInAt: nowIso, checkedInBy: u.id };
      this.registrations = this.registrations.map((x) => (x.id === regId ? updated : x));
      this._persistState();
      return { ok: true, message: reg.name + ' 签到成功', registration: clone(updated) };
    },
    /** 撤销签到：checked_in -> approved（仅活动组织者或管理员） */
    cancelCheckIn(regId) {
      this._ensureInit();
      if (this.dataMode === 'api') {
        return (async () => {
          try {
            const data = await api.post('/registrations/' + regId + '/cancel-checkin');
            await this.syncFromServer();
            return { ok: true, message: '已撤销签到', registration: data };
          } catch (err) {
            return { ok: false, message: apiFailMessage(err) };
          }
        })();
      }
      const fail = (message) => ({ ok: false, message });
      const u = this.currentUser;
      if (!u) return fail('请先登录');
      const reg = this.registrations.find((r) => r.id === regId);
      if (!reg) return fail('报名记录不存在');
      const act = this.activities.find((a) => a.id === reg.activityId);
      if (!act) return fail('对应活动不存在');
      if (!this._canManageActivity(act)) return fail('仅活动组织者或管理员可以撤销签到');
      if (reg.status !== 'checked_in') return fail('仅已签到的报名可以撤销签到');
      const updated = { ...reg, status: 'approved', checkedIn: false, checkedInAt: null, checkedInBy: null };
      this.registrations = this.registrations.map((x) => (x.id === regId ? updated : x));
      this._persistState();
      return { ok: true, message: '已撤销 ' + reg.name + ' 的签到', registration: clone(updated) };
    },

    // ------------------------------------------------------------------ 统计
    /**
     * 活动维度统计：approved 含已签到；checkinRate = checkedIn / approved；fillRate = totalValid / capacity
     * 两个 rate 均为 0~1 的小数（保留 3 位）。
     */
    statsForActivity(id) {
      this._ensureInit();
      const act = this.activities.find((a) => a.id === id);
      if (!act) return { capacity: 0, approved: 0, pending: 0, rejected: 0, cancelled: 0, checkedIn: 0, totalValid: 0, checkinRate: 0, fillRate: 0 };
      return computeStats(act, this.registrations);
    },
    /**
     * 组织者工作台概览。organizerId 缺省：组织者看自己，管理员看全部。
     * avgCheckinRate 为“已有已通过报名（approved>0）的活动”的签到率算术平均（0~1）。
     */
    organizerOverview(organizerId) {
      this._ensureInit();
      const acts = this.getOrganizerActivities(organizerId);
      return computeOverview(acts, this.registrations);
    },
  },
});

export default useAppStore;
