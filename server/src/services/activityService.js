import { get, all, run, transaction, writeAuditLog } from '../db.js';
import { rowToActivity } from '../mappers.js';
import { str, toBool, isoNow, escapeLike } from '../utils/format.js';
import { normalizeActivityFields, validateActivityForSubmit } from '../utils/activity.js';
import { AppError } from '../utils/errors.js';
import { isOccupyingStatus } from '../utils/rules.js';

export const ACTIVITY_STATUSES = ['draft', 'pending_review', 'approved', 'rejected', 'published', 'offline'];

/** 权限：管理员可管理任意活动；组织者仅可管理自己名下的活动 */
export function canManage(user, activityRow) {
  if (!user || !activityRow) return false;
  if (user.role === 'admin') return true;
  return user.role === 'organizer' && activityRow.organizer_id === user.id;
}

function getActivityRow(id) {
  return get('SELECT * FROM activities WHERE id = ?', String(id));
}

function mustActivityRow(id) {
  const row = getActivityRow(id);
  if (!row) throw new AppError(404, '活动不存在或已被删除');
  return row;
}

function checkActivityStatus(status) {
  if (!ACTIVITY_STATUSES.includes(status)) throw new AppError(400, '无效的活动状态');
}

function getUserRowForOrganizer(organizerId) {
  const row = get('SELECT * FROM users WHERE id = ?', organizerId);
  if (!row) throw new AppError(400, '指定的组织者账号不存在');
  return row;
}

/**
 * GET /api/activities
 * 规则：
 *  - 默认只返回 published；
 *  - mine=1：组织者 → 自己全部状态；管理员 → 全部或按 status 过滤；学生 / 游客 403；
 *  - status=published：公开；status=all 或特定非发布状态：管理员全部；组织者 = published ∪ 自己名下（或自己名下该状态）；学生 / 游客仅 published 可见，显式请求非发布状态 403；
 *  - category（"全部" 等同不筛选）、keyword（标题/副标题/标签/组织者/地点/分类 模糊匹配）。
 * 排序：稳定插入顺序（rowid ASC，种子顺序即前端种子顺序，新建活动追加在后）。
 */
export function listActivities(user, query = {}) {
  const role = user ? user.role : 'guest';
  const statusParam = str(query.status);
  const mine = ['1', 'true', 'yes'].includes(str(query.mine).toLowerCase());
  const where = [];
  const params = [];

  if (mine) {
    if (!user || (role !== 'organizer' && role !== 'admin')) throw new AppError(403, '仅活动组织者或管理员可以查看活动管理列表');
    if (role === 'organizer') {
      where.push('organizer_id = ?');
      params.push(user.id);
    }
    if (statusParam && statusParam !== 'all') {
      checkActivityStatus(statusParam);
      where.push('status = ?');
      params.push(statusParam);
    }
  } else if (statusParam && statusParam !== 'all') {
    checkActivityStatus(statusParam);
    if (statusParam === 'published') {
      where.push("status = 'published'");
    } else if (role === 'admin') {
      where.push('status = ?');
      params.push(statusParam);
    } else if (role === 'organizer') {
      where.push('organizer_id = ? AND status = ?');
      params.push(user.id, statusParam);
    } else {
      throw new AppError(403, '无权查看该状态的活动');
    }
  } else if (statusParam === 'all') {
    if (role === 'admin') {
      // 全部，无额外条件
    } else if (role === 'organizer') {
      where.push("(status = 'published' OR organizer_id = ?)");
      params.push(user.id);
    } else {
      where.push("status = 'published'");
    }
  } else {
    where.push("status = 'published'");
  }

  const category = str(query.category);
  if (category && category !== '全部') {
    where.push('category = ?');
    params.push(category);
  }
  const keyword = str(query.keyword !== undefined ? query.keyword : query.q);
  if (keyword) {
    const like = '%' + escapeLike(keyword) + '%';
    where.push("(title LIKE ? ESCAPE '!' OR subtitle LIKE ? ESCAPE '!' OR tag LIKE ? ESCAPE '!' OR organizer LIKE ? ESCAPE '!' OR location LIKE ? ESCAPE '!' OR category LIKE ? ESCAPE '!')");
    for (let i = 0; i < 6; i += 1) params.push(like);
  }
  const sql = 'SELECT * FROM activities ' + (where.length ? 'WHERE ' + where.join(' AND ') : '') + ' ORDER BY rowid ASC';
  return all(sql, ...params).map(rowToActivity);
}

/** GET /api/activities/:id：published 公开；其他状态仅 owner 或 admin 可见；成功读取公开活动时 views+1。 */
export function getActivityForViewer(id, user) {
  const row = mustActivityRow(id);
  const allowed = row.status === 'published' || canManage(user, row);
  if (!allowed) throw new AppError(403, '无权查看该活动');
  if (row.status === 'published') {
    run('UPDATE activities SET views = views + 1 WHERE id = ?', row.id);
    row.views = Number(row.views) + 1;
  }
  return rowToActivity(row);
}

function newActivityId(now) {
  let id;
  do {
    id = 'act_' + now + '_' + Math.random().toString(36).slice(2, 8) + Math.random().toString(36).slice(2, 4);
  } while (get('SELECT 1 AS x FROM activities WHERE id = ?', id));
  return id;
}

/** POST /api/activities：保存草稿或直接提交审核（submit=true）。 */
export function createActivity(user, body = {}) {
  const submit = toBool(body.submit, false);
  const now = Date.now();
  const nowIso = isoNow(now);
  const fields = normalizeActivityFields(body, {});
  let organizerId;
  let organizer;
  if (user.role === 'organizer') {
    organizerId = user.id;
    organizer = user.organization || str(body.organizer) || user.name;
  } else {
    // 管理员可指定 organizerId（必须存在对应账号），否则默认自己
    organizerId = str(body.organizerId) || user.id;
    const target = getUserRowForOrganizer(organizerId);
    const fallbackName = organizerId === user.id ? (user.organization || user.name) : (target.organization || target.organizer_name || target.name);
    organizer = str(body.organizer) || fallbackName;
  }
  const activity = {
    id: newActivityId(now),
    ...fields,
    organizer,
    organizerId,
    status: submit ? 'pending_review' : 'draft',
    createdAt: nowIso,
    updatedAt: nowIso,
    views: 0
  };
  if (submit) {
    const errors = validateActivityForSubmit(activity);
    if (errors.length > 0) throw new AppError(400, errors[0]);
  }
  run(
    'INSERT INTO activities (id, title, subtitle, category, tag, cover, start_time, end_time, registration_deadline, location, organizer, organizer_id, capacity, audit_required, status, description, highlights, notices, contact, target_audience, reject_reason, created_at, updated_at, views) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
    activity.id, activity.title, activity.subtitle, activity.category, activity.tag, JSON.stringify(activity.cover),
    activity.startTime, activity.endTime, activity.registrationDeadline, activity.location, activity.organizer, activity.organizerId,
    activity.capacity, activity.auditRequired ? 1 : 0, activity.status, JSON.stringify(activity.description), JSON.stringify(activity.highlights), JSON.stringify(activity.notices),
    activity.contact, activity.targetAudience, null, activity.createdAt, activity.updatedAt, activity.views
  );
  writeAuditLog(user.id, 'activity.create', 'activity', activity.id, { title: activity.title, status: activity.status, submit });
  return rowToActivity(getActivityRow(activity.id));
}

const NOT_EDITABLE_MESSAGES = {
  pending_review: '活动正在审核中，暂不可编辑',
  approved: '活动已通过审核、等待发布，暂不可编辑',
  published: '已发布的活动暂不可编辑，请先下线后再创建新版本',
  offline: '已下线的活动不支持再次编辑，可复制内容后新建活动'
};

/** PUT /api/activities/:id：仅 draft / rejected 可编辑；submit=true → pending_review，否则 draft；保存均清除 rejectReason。 */
export function updateActivity(user, id, body = {}) {
  const row = mustActivityRow(id);
  if (!canManage(user, row)) throw new AppError(403, '无权编辑该活动');
  if (row.status !== 'draft' && row.status !== 'rejected') {
    throw new AppError(409, NOT_EDITABLE_MESSAGES[row.status] || '当前状态不可编辑');
  }
  const base = rowToActivity(row);
  const submit = toBool(body.submit, false);
  const nowIso = isoNow();
  const fields = normalizeActivityFields(body, base);
  let organizerId;
  let organizer;
  if (user.role === 'organizer') {
    organizerId = base.organizerId;
    organizer = base.organizer || user.organization || user.name;
  } else {
    organizerId = str(body.organizerId) || base.organizerId;
    getUserRowForOrganizer(organizerId);
    organizer = str(body.organizer) || base.organizer || user.organization || user.name;
  }
  const next = {
    ...fields,
    organizer,
    organizerId,
    status: submit ? 'pending_review' : 'draft',
    createdAt: base.createdAt,
    updatedAt: nowIso,
    views: base.views
  };
  if (submit) {
    const errors = validateActivityForSubmit(next);
    if (errors.length > 0) throw new AppError(400, errors[0]);
  }
  run(
    'UPDATE activities SET title=?, subtitle=?, category=?, tag=?, cover=?, start_time=?, end_time=?, registration_deadline=?, location=?, organizer=?, organizer_id=?, capacity=?, audit_required=?, status=?, description=?, highlights=?, notices=?, contact=?, target_audience=?, reject_reason=NULL, updated_at=? WHERE id=?',
    next.title, next.subtitle, next.category, next.tag, JSON.stringify(next.cover), next.startTime, next.endTime, next.registrationDeadline,
    next.location, next.organizer, next.organizerId, next.capacity, next.auditRequired ? 1 : 0, next.status,
    JSON.stringify(next.description), JSON.stringify(next.highlights), JSON.stringify(next.notices), next.contact, next.targetAudience, next.updatedAt, row.id
  );
  writeAuditLog(user.id, 'activity.update', 'activity', row.id, { status: next.status, submit });
  return rowToActivity(getActivityRow(row.id));
}

/** POST /api/activities/:id/submit：draft / rejected → pending_review（重新校验完整信息，清 rejectReason）。 */
export function submitActivity(user, id) {
  const row = mustActivityRow(id);
  if (!canManage(user, row)) throw new AppError(403, '无权提交该活动');
  if (row.status !== 'draft' && row.status !== 'rejected') {
    const messages = {
      pending_review: '活动已在审核中，请耐心等待',
      approved: '活动已通过审核，无需重复提交，可直接发布',
      published: '活动已发布，无需重复提交',
      offline: '当前状态不可提交审核'
    };
    throw new AppError(409, messages[row.status] || '当前状态不可提交审核');
  }
  const activity = rowToActivity(row);
  const errors = validateActivityForSubmit(activity);
  if (errors.length > 0) throw new AppError(400, errors[0]);
  const nowIso = isoNow();
  run("UPDATE activities SET status = 'pending_review', reject_reason = NULL, updated_at = ? WHERE id = ?", nowIso, row.id);
  writeAuditLog(user.id, 'activity.submit', 'activity', row.id, { from: row.status });
  return rowToActivity(getActivityRow(row.id));
}

/** POST /api/activities/:id/review（仅管理员）：pending_review → approved / rejected（reject 必填 reason）。 */
export function reviewActivity(user, id, body = {}) {
  const row = mustActivityRow(id);
  if (row.status !== 'pending_review') throw new AppError(409, '该活动当前不在待审核状态');
  const decision = body.decision;
  if (decision !== 'approve' && decision !== 'reject') throw new AppError(400, '无效的审核决定');
  const nowIso = isoNow();
  if (decision === 'approve') {
    run("UPDATE activities SET status = 'approved', reject_reason = NULL, updated_at = ? WHERE id = ?", nowIso, row.id);
    writeAuditLog(user.id, 'activity.review.approve', 'activity', row.id, { decision: 'approve' });
    return rowToActivity(getActivityRow(row.id));
  }
  const reason = str(body.reason);
  if (!reason) throw new AppError(400, '驳回活动时必须填写驳回原因');
  run("UPDATE activities SET status = 'rejected', reject_reason = ?, updated_at = ? WHERE id = ?", reason, nowIso, row.id);
  writeAuditLog(user.id, 'activity.review.reject', 'activity', row.id, { decision: 'reject', reason });
  return rowToActivity(getActivityRow(row.id));
}

/** POST /api/activities/:id/publish：仅 approved → published。 */
export function publishActivity(user, id) {
  const row = mustActivityRow(id);
  if (!canManage(user, row)) throw new AppError(403, '无权发布该活动');
  if (row.status !== 'approved') {
    const messages = {
      draft: '活动还是草稿，请先提交审核',
      rejected: '活动已被驳回，请修改后重新提交审核',
      pending_review: '活动尚未通过审核，暂不能发布',
      published: '活动已经发布，无需重复操作',
      offline: '活动已下线，需重新提交审核后才能发布'
    };
    throw new AppError(409, messages[row.status] || '当前状态不可发布');
  }
  const nowIso = isoNow();
  run("UPDATE activities SET status = 'published', updated_at = ? WHERE id = ?", nowIso, row.id);
  writeAuditLog(user.id, 'activity.publish', 'activity', row.id, null);
  return rowToActivity(getActivityRow(row.id));
}

/** POST /api/activities/:id/offline：仅 published → offline。返回 {activity, warning?, validCount}；报名状态不变。 */
export function offlineActivity(user, id) {
  const row = mustActivityRow(id);
  if (!canManage(user, row)) throw new AppError(403, '无权下线该活动');
  if (row.status !== 'published') throw new AppError(409, '仅已发布的活动可以下线');
  const nowIso = isoNow();
  return transaction(() => {
    run("UPDATE activities SET status = 'offline', updated_at = ? WHERE id = ?", nowIso, row.id);
    const validCount = Number(get("SELECT COUNT(*) AS c FROM registrations WHERE activity_id = ? AND status IN ('pending','approved','checked_in')", row.id).c);
    const warning = validCount > 0 ? '活动已下线，请及时通知已报名的 ' + validCount + ' 位同学' : '';
    writeAuditLog(user.id, 'activity.offline', 'activity', row.id, { validCount });
    const data = { activity: rowToActivity(getActivityRow(row.id)), validCount };
    if (warning) data.warning = warning;
    return data;
  });
}

/**
 * DELETE /api/activities/:id：
 * 允许 draft / rejected / approved / offline / published；pending_review 禁止（409）。
 * 返回 {deleted:true, id, warning?, validCount, removedRegistrations}；
 * 事务内删除全部关联报名与收藏；存在有效报名时 warning 非空。
 */
export function deleteActivity(user, id) {
  const row = mustActivityRow(id);
  if (!canManage(user, row)) throw new AppError(403, '无权删除该活动');
  if (row.status === 'pending_review') throw new AppError(409, '活动正在审核中，暂不可删除，请等待审核结果');
  return transaction(() => {
    const regs = all('SELECT status FROM registrations WHERE activity_id = ?', row.id);
    const removedRegistrations = regs.length;
    const validCount = regs.filter((r) => isOccupyingStatus(r.status)).length;
    run('DELETE FROM favorites WHERE activity_id = ?', row.id);
    run('DELETE FROM registrations WHERE activity_id = ?', row.id);
    run('DELETE FROM activities WHERE id = ?', row.id);
    writeAuditLog(user.id, 'activity.delete', 'activity', row.id, { status: row.status, validCount, removedRegistrations });
    const data = { deleted: true, id: row.id, validCount, removedRegistrations };
    if (validCount > 0) data.warning = '该活动已有 ' + validCount + ' 位有效报名同学，删除后请及时通知他们。';
    return data;
  });
}

/** POST /api/activities/:id/favorite（仅学生）：幂等切换收藏，只允许 published；返回 {favorited, activityId}。 */
export function toggleFavorite(user, id) {
  const row = mustActivityRow(id);
  if (row.status !== 'published') {
    throw new AppError(409, row.status === 'offline' ? '活动已下线，暂不可收藏' : '活动尚未发布，暂不可收藏');
  }
  return transaction(() => {
    const exists = get('SELECT 1 AS x FROM favorites WHERE user_id = ? AND activity_id = ?', user.id, row.id);
    if (exists) {
      run('DELETE FROM favorites WHERE user_id = ? AND activity_id = ?', user.id, row.id);
      writeAuditLog(user.id, 'activity.unfavorite', 'activity', row.id, null);
      return { favorited: false, activityId: row.id };
    }
    run('INSERT INTO favorites (user_id, activity_id, created_at) VALUES (?,?,?)', user.id, row.id, isoNow());
    writeAuditLog(user.id, 'activity.favorite', 'activity', row.id, null);
    return { favorited: true, activityId: row.id };
  });
}
