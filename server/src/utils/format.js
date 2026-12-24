// 字符串 / 时间归一化工具，行为对齐前端 src/store/app.js 与 src/data/seed.js
const pad2 = (n) => String(n).padStart(2, '0');

export function str(v) {
  return v === undefined || v === null ? '' : String(v).trim();
}

export function toBool(v, fallback = false) {
  if (v === undefined || v === null || v === '') return fallback;
  return v === true || v === 1 || v === '1' || v === 'true' || v === 'on';
}

export function toList(v) {
  if (Array.isArray(v)) return v.map((s) => String(s ?? '').trim()).filter(Boolean);
  if (typeof v === 'string') return v.split(/\r?\n/).map((s) => s.replace(/^[\s•·\-*]+/, '').trim()).filter(Boolean);
  return [];
}

/** 时间戳 -> 带 +08:00 的 ISO 字符串（与前端 toISOPlus8 一致，精确到秒） */
export function toISOPlus8(ts) {
  const d = new Date(ts + 8 * 3600000);
  return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate()) + 'T' + pad2(d.getUTCHours()) + ':' + pad2(d.getUTCMinutes()) + ':' + pad2(d.getUTCSeconds()) + '+08:00';
}

export function isoNow(now = Date.now()) {
  return toISOPlus8(now);
}

/** 把 YYYY-MM-DD HH:mm / YYYY-MM-DDTHH:mm(:ss) 视为 +08:00 校园时间归一化为 ISO；其他字符串原样返回 */
export function normalizeDateTime(v) {
  if (v === undefined || v === null || v === '') return '';
  if (typeof v === 'number') return Number.isFinite(v) ? toISOPlus8(v) : '';
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? '' : toISOPlus8(v.getTime());
  const s = String(v).trim();
  const m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (m) {
    const ts = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]) - 8, Number(m[5]), m[6] ? Number(m[6]) : 0);
    return toISOPlus8(ts);
  }
  return s;
}

/** LIKE 通配符转义（配合 ESCAPE '!' 使用） */
export function escapeLike(s) {
  return String(s).replace(/[!%_]/g, (ch) => '!' + ch);
}
