import jwt from 'jsonwebtoken';
import { getJwtSecret, getJwtExpiresIn } from './config.js';
import { get } from './db.js';
import { rowToUser } from './mappers.js';
import { AppError } from './utils/errors.js';

/** 签发 JWT：payload 仅 { sub: userId, role }，有效期由 JWT_EXPIRES_IN 控制（默认 2h） */
export function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, getJwtSecret(), { expiresIn: getJwtExpiresIn() });
}

function extractToken(req) {
  const header = req.headers && req.headers.authorization;
  if (!header) return null;
  const m = /^Bearer\s+(.+)$/i.exec(String(header).trim());
  if (!m) throw new AppError(401, '登录已失效，请重新登录');
  return m[1].trim();
}

function resolveUser(token) {
  let payload;
  try {
    payload = jwt.verify(token, getJwtSecret());
  } catch (err) {
    throw new AppError(401, '登录已失效，请重新登录');
  }
  if (!payload || typeof payload !== 'object' || !payload.sub) throw new AppError(401, '登录已失效，请重新登录');
  // 角色与资料以数据库当前值为准；账号被删除后旧 token 立即失效
  const row = get('SELECT * FROM users WHERE id = ?', String(payload.sub));
  if (!row) throw new AppError(401, '登录已失效，请重新登录');
  return row;
}

function attachUser(req, row) {
  req.userRow = row;
  req.user = rowToUser(row);
  req.auth = { sub: row.id, role: row.role };
}

/** 必须登录：缺少 / 非法 / 过期 token 均 401 */
export function authRequired(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) throw new AppError(401, '请先登录');
    attachUser(req, resolveUser(token));
    next();
  } catch (err) {
    next(err);
  }
}

/** 可选登录：无 Authorization 时视为游客；携带了无效 token 时 401，避免前端拿着过期身份误判权限 */
export function optionalAuth(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      req.user = null;
      return next();
    }
    attachUser(req, resolveUser(token));
    next();
  } catch (err) {
    next(err);
  }
}

/** 角色守卫（放在 authRequired 之后）：requireRole(['organizer', 'admin'], '中文原因') */
export function requireRole(roles, message = '无权执行该操作') {
  const allowed = Array.isArray(roles) ? roles : [roles];
  return function roleGuard(req, res, next) {
    if (!req.user) return next(new AppError(401, '请先登录'));
    if (!allowed.includes(req.user.role)) return next(new AppError(403, message));
    return next();
  };
}
