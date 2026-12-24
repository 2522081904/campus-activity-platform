import { Router } from 'express';
import { optionalAuth, authRequired } from '../auth.js';
import { all, resetDemoData } from '../db.js';
import { rowToActivity, rowToRegistration } from '../mappers.js';
import { isoNow } from '../utils/format.js';
import { AppError } from '../utils/errors.js';

const router = Router();

// GET /api/health（公开）
router.get('/health', (req, res) => {
  res.ok({ status: 'ok', db: 'sqlite', time: isoNow() });
});

/**
 * GET /api/bootstrap（可选登录）：Pinia 一次性水合。
 *  - guest / student：仅 published 活动；
 *  - student 另返回自己的全部报名与收藏 id；
 *  - organizer：published ∪ 自己名下全部状态活动（按 rowid 去重），仅自己名下活动的报名，favorites=[]；
 *  - admin：全部活动、全部报名，favorites=[]；
 *  - currentUser 不含 password_hash；serverTime 为 +08:00 ISO。
 */
router.get('/bootstrap', optionalAuth, (req, res) => {
  const user = req.user;
  const role = user ? user.role : 'guest';
  let actRows = [];
  let regRows = [];
  let favorites = [];
  if (role === 'student') {
    actRows = all("SELECT * FROM activities WHERE status = 'published' ORDER BY rowid ASC");
    regRows = all('SELECT * FROM registrations WHERE user_id = ? ORDER BY rowid ASC', user.id);
    favorites = all('SELECT activity_id FROM favorites WHERE user_id = ? ORDER BY rowid ASC', user.id).map((r) => r.activity_id);
  } else if (role === 'organizer') {
    actRows = all("SELECT * FROM activities WHERE status = 'published' OR organizer_id = ? ORDER BY rowid ASC", user.id);
    regRows = all('SELECT r.* FROM registrations r JOIN activities a ON a.id = r.activity_id WHERE a.organizer_id = ? ORDER BY r.rowid ASC', user.id);
  } else if (role === 'admin') {
    actRows = all('SELECT * FROM activities ORDER BY rowid ASC');
    regRows = all('SELECT * FROM registrations ORDER BY rowid ASC');
  } else {
    actRows = all("SELECT * FROM activities WHERE status = 'published' ORDER BY rowid ASC");
  }
  res.ok({
    currentUser: user || null,
    activities: actRows.map(rowToActivity),
    registrations: regRows.map(rowToRegistration),
    favorites,
    serverTime: isoNow()
  });
});

// POST /api/demo/reset（需登录；ALLOW_DEMO_RESET=false 时关闭）：清空业务数据并重新导入种子，保留用户账号。
router.post('/demo/reset', authRequired, (req, res) => {
  if (String(process.env.ALLOW_DEMO_RESET === undefined ? 'true' : process.env.ALLOW_DEMO_RESET).trim().toLowerCase() === 'false') {
    throw new AppError(403, '演示数据重置已关闭');
  }
  resetDemoData();
  res.ok({ reset: true });
});

export default router;
