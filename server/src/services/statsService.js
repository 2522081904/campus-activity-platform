import { get, all } from '../db.js';
import { rowToActivity, rowToRegistration } from '../mappers.js';
import { str } from '../utils/format.js';
import { AppError } from '../utils/errors.js';
import { computeStats, computeOverview } from '../utils/rules.js';

/** GET /api/activities/:id/stats（该活动 owner 或 admin）：字段与前端 statsForActivity / computeStats 完全一致。 */
export function statsForActivity(user, activityId) {
  const row = get('SELECT * FROM activities WHERE id = ?', String(activityId));
  if (!row) throw new AppError(404, '活动不存在或已被删除');
  const allowed = user.role === 'admin' || (user.role === 'organizer' && row.organizer_id === user.id);
  if (!allowed) throw new AppError(403, '无权查看该活动统计');
  const activity = rowToActivity(row);
  const regs = all('SELECT * FROM registrations WHERE activity_id = ?', activity.id).map(rowToRegistration);
  return computeStats(activity, regs);
}

/**
 * GET /api/stats/overview 与 /api/organizer/overview（别名）
 *  - 组织者：只能看自己名下活动（传其他 organizerId → 403）；
 *  - 管理员：默认全部活动；可用 ?organizerId=org_xxx 缩小到某位组织者；
 *  - 字段与前端 computeOverview 完全一致（avgCheckinRate 为有已通过报名活动的签到率算术平均，均 0~1 三位小数）。
 */
export function overview(user, query = {}) {
  const organizerId = str(query.organizerId);
  let actRows;
  let regRows;
  if (user.role === 'admin') {
    if (organizerId) {
      actRows = all('SELECT * FROM activities WHERE organizer_id = ? ORDER BY rowid ASC', organizerId);
      regRows = all('SELECT r.* FROM registrations r JOIN activities a ON a.id = r.activity_id WHERE a.organizer_id = ? ORDER BY r.rowid ASC', organizerId);
    } else {
      actRows = all('SELECT * FROM activities ORDER BY rowid ASC');
      regRows = all('SELECT * FROM registrations ORDER BY rowid ASC');
    }
  } else {
    if (organizerId && organizerId !== user.id) throw new AppError(403, '无权查看其他组织者的数据统计');
    actRows = all('SELECT * FROM activities WHERE organizer_id = ? ORDER BY rowid ASC', user.id);
    regRows = all('SELECT r.* FROM registrations r JOIN activities a ON a.id = r.activity_id WHERE a.organizer_id = ? ORDER BY r.rowid ASC', user.id);
  }
  const activities = actRows.map(rowToActivity);
  const regs = regRows.map(rowToRegistration);
  return computeOverview(activities, regs);
}
