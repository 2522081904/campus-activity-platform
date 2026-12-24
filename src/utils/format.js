/**
 * 拾光校园 · 时间与文本格式化工具（纯函数，H5 / 小程序通用）
 */
const pad2 = (n) => String(n).padStart(2, '0');
const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;
const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

/** 安全转成 Date；无效输入返回 null */
export function toDate(input) {
  if (input === null || input === undefined || input === '') return null;
  if (input instanceof Date) return Number.isNaN(input.getTime()) ? null : input;
  if (typeof input === 'number') {
    const d = new Date(input);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(input);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * 格式化日期时间。支持 token：YYYY MM DD HH mm ss M D
 * @param {string|number|Date} iso
 * @param {string} pattern 默认 'YYYY-MM-DD HH:mm'
 */
export function formatDateTime(iso, pattern = 'YYYY-MM-DD HH:mm') {
  const d = toDate(iso);
  if (!d) return '';
  const map = {
    YYYY: d.getFullYear(),
    MM: pad2(d.getMonth() + 1),
    M: d.getMonth() + 1,
    DD: pad2(d.getDate()),
    D: d.getDate(),
    HH: pad2(d.getHours()),
    mm: pad2(d.getMinutes()),
    ss: pad2(d.getSeconds()),
  };
  return String(pattern).replace(/YYYY|MM|DD|HH|mm|ss|M|D/g, (k) => String(map[k]));
}

/** 短日期：'12月28日'（默认），withWeekday 为 true 时追加 ' 周一' */
export function formatShortDate(iso, withWeekday = false) {
  const d = toDate(iso);
  if (!d) return '';
  const base = `${d.getMonth() + 1}月${d.getDate()}日`;
  return withWeekday ? `${base} ${WEEKDAYS[d.getDay()]}` : base;
}

/** 星期几：'周一' … '周日' */
export function formatWeekday(iso) {
  const d = toDate(iso);
  return d ? WEEKDAYS[d.getDay()] : '';
}

/** 仅时间：'19:00' */
export function formatTime(iso) {
  const d = toDate(iso);
  return d ? `${pad2(d.getHours())}:${pad2(d.getMinutes())}` : '';
}

/**
 * 活动起止时间展示
 * 同一天：'12月28日 周一 19:00–20:30'
 * 跨天：'1月5日 09:00 – 1月7日 09:00'
 */
export function formatDateTimeRange(start, end) {
  const s = toDate(start);
  const e = toDate(end);
  if (!s) return '';
  if (!e) return formatShortDate(start, true) + ' ' + formatTime(start);
  const sameDay = s.getFullYear() === e.getFullYear() && s.getMonth() === e.getMonth() && s.getDate() === e.getDate();
  if (sameDay) {
    return `${formatShortDate(start, true)} ${formatTime(start)}–${formatTime(end)}`;
  }
  return `${formatShortDate(start)} ${formatTime(start)} – ${formatShortDate(end)} ${formatTime(end)}`;
}
/** formatDateTimeRange 的别名（语义更直白） */
export const formatActivityTime = formatDateTimeRange;

/** '3 分钟前 / 2 小时前 / 3 天前'，未来时间返回 '即将开始' */
export function timeAgo(iso, now = Date.now()) {
  const d = toDate(iso);
  if (!d) return '';
  const diff = now - d.getTime();
  if (diff < 0) return '即将开始';
  if (diff < 60 * 1000) return '刚刚';
  if (diff < HOUR) return `${Math.floor(diff / 60000)} 分钟前`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)} 小时前`;
  if (diff < 30 * DAY) return `${Math.floor(diff / DAY)} 天前`;
  return formatShortDate(iso);
}

/** 报名截止倒计时文案 */
export function relativeDeadline(deadline, now = Date.now()) {
  const d = toDate(deadline);
  if (!d) return '';
  const diff = d.getTime() - now;
  if (diff <= 0) return '报名已截止';
  if (diff < HOUR) return '不足 1 小时截止';
  if (diff < DAY) return `还剩 ${Math.floor(diff / HOUR)} 小时报名`;
  const days = Math.floor(diff / DAY);
  const hours = Math.floor((diff % DAY) / HOUR);
  if (days <= 3 && hours > 0) return `还剩 ${days} 天 ${hours} 小时报名`;
  return `还剩 ${days} 天报名`;
}

/** 根据当前小时返回问候语 */
export function getDayGreeting(now = Date.now()) {
  const d = toDate(now);
  const h = d ? d.getHours() : new Date().getHours();
  if (h < 5) return '夜深了';
  if (h < 9) return '早上好';
  if (h < 12) return '上午好';
  if (h < 14) return '中午好';
  if (h < 18) return '下午好';
  return '晚上好';
}

/** 生成带 +08:00 时区后缀的本地 ISO 字符串（用于 createdAt / updatedAt 等） */
export function toISOPlus8(input = Date.now()) {
  const d = toDate(input) || new Date();
  const t = new Date(d.getTime() + 8 * HOUR);
  return `${t.getUTCFullYear()}-${pad2(t.getUTCMonth() + 1)}-${pad2(t.getUTCDate())}T${pad2(t.getUTCHours())}:${pad2(t.getUTCMinutes())}:${pad2(t.getUTCSeconds())}+08:00`;
}

/** 千分位数字，如 1,286 */
export function formatNumber(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return '0';
  return String(Math.round(num)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** 安全截断文本 */
export function truncate(str, max = 40, suffix = '…') {
  const s = String(str ?? '');
  return s.length > max ? s.slice(0, max) + suffix : s;
}
