import { str, toBool, toList, normalizeDateTime } from './format.js';
import { ACTIVITY_CATEGORIES } from './rules.js';

// 与前端 store 的 DEFAULT_COVER / normalizeCover 保持一致
export const DEFAULT_COVER = {
  gradient: 'linear-gradient(135deg, #1E3A8A 0%, #2F6BFF 55%, #5EA8FF 100%)',
  accent: '#BBD8FF',
  emoji: '✨',
  kicker: 'SHIGUANG CAMPUS · 校园活动',
  pattern: 'glow'
};

export function normalizeCover(cover, base) {
  const fallback = { ...DEFAULT_COVER, ...(base && typeof base === 'object' ? base : {}) };
  let src = cover;
  if (typeof src === 'string') src = { gradient: src };
  if (src === undefined || src === null) src = {};
  if (typeof src !== 'object' || Array.isArray(src)) src = {};
  return {
    gradient: str(src.gradient) || fallback.gradient,
    accent: str(src.accent) || fallback.accent,
    emoji: str(src.emoji) || fallback.emoji,
    kicker: str(src.kicker) || fallback.kicker,
    pattern: str(src.pattern) || fallback.pattern
  };
}

export function normalizeCapacity(raw) {
  const num = Number(raw);
  return Number.isFinite(num) && num > 0 ? Math.floor(num) : 0;
}

/** 校验活动必填信息（用于提交审核）。错误文案与顺序与前端 validateActivityForSubmit 一致，返回错误数组。 */
export function validateActivityForSubmit(a) {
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

/** 从 payload 合并 base 归一化活动字段（不处理 id / status / 归属 / 时间戳） */
export function normalizeActivityFields(p, base = {}) {
  const pick = (key, fallback) => (p[key] !== undefined ? p[key] : (base[key] !== undefined ? base[key] : fallback));
  return {
    title: str(pick('title', '')),
    subtitle: str(pick('subtitle', '')),
    category: str(pick('category', '')),
    tag: str(pick('tag', '')),
    cover: normalizeCover(pick('cover', undefined), base.cover),
    startTime: normalizeDateTime(pick('startTime', '')),
    endTime: normalizeDateTime(pick('endTime', '')),
    registrationDeadline: normalizeDateTime(pick('registrationDeadline', '')),
    location: str(pick('location', '')),
    capacity: normalizeCapacity(pick('capacity', '')),
    auditRequired: toBool(pick('auditRequired', false), false),
    description: toList(pick('description', [])),
    highlights: toList(pick('highlights', [])),
    notices: toList(pick('notices', [])),
    contact: str(pick('contact', '')),
    targetAudience: str(pick('targetAudience', ''))
  };
}
