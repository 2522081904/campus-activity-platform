/**
 * 拾光校园 · 活动名额 / 时间 / 统计规则（纯函数，store 与自检脚本共用）
 */
import { getActivityStatusMeta, isOccupyingStatus, APPROVED_REG_STATUSES } from './status.js';

const DAY = 24 * 60 * 60 * 1000;

function toTs(input) {
  if (input === null || input === undefined || input === '') return NaN;
  const t = new Date(input).getTime();
  return Number.isFinite(t) ? t : NaN;
}

/**
 * 计算活动报名状态。
 * 名额占用：status 为 pending / approved / checked_in 的报名（待审核也占位）。
 * rejected / cancelled 释放名额。
 * @param {object} activity
 * @param {Array} registrations 全量报名列表（函数内部按 activityId 过滤）
 * @param {number} now 时间戳，默认 Date.now()
 * @returns {{occupied:number,remaining:number,isFull:boolean,isDeadlinePassed:boolean,isEnded:boolean,isStarted:boolean,canSignup:boolean,stateLabel:string,stateTone:string}}
 */
export function getRemaining(activity, registrations = [], now = Date.now()) {
  const empty = {
    occupied: 0, remaining: 0, isFull: true, isDeadlinePassed: true, isEnded: false, isStarted: false,
    canSignup: false, stateLabel: '活动不存在', stateTone: 'muted',
  };
  if (!activity) return empty;

  const cap = Math.max(0, Number(activity.capacity) || 0);
  const list = Array.isArray(registrations) ? registrations : [];
  const occupied = list.filter((r) => r.activityId === activity.id && isOccupyingStatus(r.status)).length;
  const remaining = Math.max(cap - occupied, 0);
  const isFull = cap <= 0 || occupied >= cap;

  const deadlineTs = toTs(activity.registrationDeadline);
  const startTs = toTs(activity.startTime);
  const endTs = toTs(activity.endTime);
  const isDeadlinePassed = !Number.isFinite(deadlineTs) ? true : now >= deadlineTs;
  const isStarted = Number.isFinite(startTs) ? now >= startTs : false;
  const isEnded = Number.isFinite(endTs) ? now >= endTs : false;
  const isPublished = activity.status === 'published';

  let stateLabel = '';
  let stateTone = 'muted';
  let canSignup = false;

  if (!isPublished) {
    const meta = getActivityStatusMeta(activity.status);
    stateLabel = meta.label;
    stateTone = meta.tone;
  } else if (isEnded) {
    stateLabel = '已结束';
    stateTone = 'muted';
  } else if (isDeadlinePassed) {
    if (isStarted) {
      stateLabel = '活动进行中';
      stateTone = 'primary';
    } else {
      stateLabel = '报名已截止';
      stateTone = 'muted';
    }
  } else if (isFull) {
    stateLabel = '名额已满';
    stateTone = 'danger';
  } else if (isStarted) {
    stateLabel = '活动进行中';
    stateTone = 'primary';
  } else {
    const tightLine = remaining <= Math.max(3, Math.ceil(cap * 0.1));
    if (tightLine) {
      stateLabel = '名额紧张';
      stateTone = 'warning';
    } else {
      stateLabel = '报名中';
      stateTone = 'success';
    }
    canSignup = !isFull;
  }

  return { occupied, remaining, isFull, isDeadlinePassed, isEnded, isStarted, canSignup, stateLabel, stateTone };
}

/**
 * 活动报名统计。
 * - approved：已通过人数（含已签到，即 status 为 approved 或 checked_in）
 * - checkedIn：已签到人数
 * - totalValid：有效占用名额数 = approved + pending
 * - checkinRate：签到率 = checkedIn / approved（0~1，保留 3 位小数；无已通过报名时为 0）
 * - fillRate：名额占用率 = totalValid / capacity（0~1，封顶 1）
 */
export function computeStats(activity, registrations = []) {
  const capacity = Math.max(0, Number(activity?.capacity) || 0);
  const list = (Array.isArray(registrations) ? registrations : []).filter((r) => r.activityId === activity?.id);
  const by = (s) => list.filter((r) => r.status === s).length;
  const checkedIn = by('checked_in');
  const approvedOnly = by('approved');
  const approved = checkedIn + approvedOnly;
  const pending = by('pending');
  const rejected = by('rejected');
  const cancelled = by('cancelled');
  const totalValid = approved + pending;
  const round3 = (v) => Math.round(v * 1000) / 1000;
  const checkinRate = approved > 0 ? round3(checkedIn / approved) : 0;
  const fillRate = capacity > 0 ? Math.min(1, round3(totalValid / capacity)) : 0;
  return { capacity, approved, pending, rejected, cancelled, checkedIn, totalValid, checkinRate, fillRate };
}

/**
 * 组织者工作台概览的纯计算版本。
 */
export function computeOverview(activities = [], registrations = []) {
  const acts = Array.isArray(activities) ? activities : [];
  const regs = Array.isArray(registrations) ? registrations : [];
  const actIds = new Set(acts.map((a) => a.id));
  const ownedRegs = regs.filter((r) => actIds.has(r.activityId));
  const pendingCount = ownedRegs.filter((r) => r.status === 'pending').length;
  const totalCheckedIn = ownedRegs.filter((r) => r.status === 'checked_in').length;
  const totalValid = ownedRegs.filter((r) => isOccupyingStatus(r.status)).length;
  const rates = acts.map((a) => computeStats(a, ownedRegs)).filter((s) => s.approved > 0).map((s) => s.checkinRate);
  const avgCheckinRate = rates.length ? Math.round((rates.reduce((x, y) => x + y, 0) / rates.length) * 1000) / 1000 : 0;
  const totalCapacity = acts.reduce((sum, a) => sum + (Number(a.capacity) || 0), 0);
  return {
    activityCount: acts.length,
    publishedCount: acts.filter((a) => a.status === 'published').length,
    pendingReviewCount: acts.filter((a) => a.status === 'pending_review').length,
    draftCount: acts.filter((a) => a.status === 'draft').length,
    offlineCount: acts.filter((a) => a.status === 'offline').length,
    approvedCount: acts.filter((a) => a.status === 'approved').length,
    rejectedCount: acts.filter((a) => a.status === 'rejected').length,
    totalRegistrations: ownedRegs.length,
    pendingCount,
    totalValid,
    totalCheckedIn,
    totalCapacity,
    avgCheckinRate,
    occupancyRate: totalCapacity > 0 ? Math.round(Math.min(1, totalValid / totalCapacity) * 1000) / 1000 : 0,
  };
}

/** 毫秒转 'x 天 x 小时'（用于活动结束等，可选） */
export function durationText(start, end) {
  const s = toTs(start);
  const e = toTs(end);
  if (!Number.isFinite(s) || !Number.isFinite(e) || e <= s) return '';
  const diff = e - s;
  const days = Math.floor(diff / DAY);
  const hours = Math.floor((diff % DAY) / 3600000);
  if (days > 0) return `${days} 天${hours ? ' ' + hours + ' 小时' : ''}`;
  return `${Math.max(1, Math.round(diff / 3600000))} 小时`;
}
