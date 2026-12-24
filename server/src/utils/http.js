import { AppError } from './errors.js';

/** 取 JSON 对象请求体；空 body 视为 {}，数组 / 标量直接 400 */
export function getBody(req) {
  const b = req.body;
  if (b === undefined || b === null) return {};
  if (typeof b !== 'object' || Array.isArray(b)) throw new AppError(400, '请求参数格式不正确');
  return b;
}

export function getQuery(req) {
  return req.query && typeof req.query === 'object' ? req.query : {};
}
