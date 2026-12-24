import { randomBytes, randomInt } from 'node:crypto';
import { get, all, run, transaction, writeAuditLog } from '../db.js';
import { rowToActivity, rowToRegistration } from '../mappers.js';
import { str, toISOPlus8, isoNow, escapeLike } from '../utils/format.js';
import { AppError } from '../utils/errors.js';
import { getRemaining, isOccupyingStatus } from '../utils/rules.js';
import { canManage } from './activityService.js';

export const REG_STATUSES = ['pending', 'approved', 'rejected', 'cancelled', 'checked_in'];
const OCCUPYING_SQL = "('pending','approved','checked_in')";

function getRegRow(id) {
  return get('SELECT * FROM registrations WHERE id = ?', String(id));
}

function regsForActivity(activityId) {
  return all('SELECT * FROM registrations WHERE activity_id = ? ORDER BY rowid ASC', activityId).map(rowToRegistration);
}

function newRegistrationId(now) {
  let id;
  do {
    id = 'reg_' + now + '_' + randomBytes(4).toString('hex');
  } while (get('SELECT 1 AS x FROM registrations WHERE id = ?', id));
  return id;
}

/** 随机 6 位数字签到码（100000–999999），数据库内全局唯一 */
function newCheckinCode() {
  for (let i = 0; i < 100; i += 1) {
    const code = String(randomInt(100000, 1000000)).padStart(6, '0');
    if (!get('SELECT 1 AS x FROM registrations WHERE checkin_code = ?', code)) return code;
  }
  // 极端情况下退化为带时间熵的 6 位数字，仍保证不与既有记录重复
  for (let i = 0; i < 100; i += 1) {
    const code = String((Date.now() + randomInt(0, 900000)) % 900000 + 100000);
    if (!get('SELECT 1 AS x FROM registrations WHERE checkin_code = ?', code)) return code;
  }
  throw new AppError(500, '签到码生成失败，请稍后重试');
}

/**
 * POST /api/activities/:id/register（仅学生）
 * 事务内 BEGIN IMMEDIATE，先计算占位（pending / approved / checked_in 均占名额）与重复报名，再插入，防并发超卖。
 * 姓名 / 学号 / 学院 / 专业班级一律取自 token 对应用户资料；手机号可覆盖但需通过格式校验。remark 截断 200 字。
 */
export function registerForActivity(user, activityId, body = {}) {
  const phone = str(body.phone) || str(user.phone);
  const remark = str(body.remark).slice(0, 200);
  return transaction(() => {
    const row = get('SELECT * FROM activities WHERE id = ?', String(activityId));
    if (!row) throw new AppError(404, '活动不存在或已被删除');
    const activity = rowToActivity(row);
    if (activity.status !== 'published') {
      throw new AppError(409, activity.status === 'offline' ? '活动已下线，暂不可报名' : '活动尚未发布，暂不可报名');
    }
    const regs = regsForActivity(activity.id);
    const now = Date.now();
    const remaining = getRemaining(activity, regs, now);
    if (remaining.isEnded) throw new AppError(409, '活动已结束，无法报名');
    if (remaining.isDeadlinePassed) throw new AppError(409, remaining.isStarted ? '活动已开始，无法报名' : '报名已截止，下次要早一点哦');
    if (remaining.isStarted) throw new AppError(409, '活动已开始，无法报名');
    if (remaining.isFull) throw new AppError(409, '名额已满，可以看看其他活动');
    if (regs.some((r) => r.userId === user.id && isOccupyingStatus(r.status))) throw new AppError(409, '你已报名该活动，请勿重复提交');

    const name = str(user.name);
    const studentId = str(user.studentId);
    const college = str(user.college);
    const majorClass = str(user.className);
    if (name.length < 2) throw new AppError(400, '请填写真实姓名（至少 2 个字）');
    if (!/^[A-Za-z0-9]{6,20}$/.test(studentId)) throw new AppError(400, '学号格式不正确，请输入 6–20 位数字或字母');
    if (!/^1[3-9]\d{9}$/.test(phone)) throw new AppError(400, '手机号格式不正确，请输入 11 位大陆手机号');
    if (!college) throw new AppError(400, '请填写所在学院');
    if (!majorClass) throw new AppError(400, '请填写专业班级');

    const nowIso = toISOPlus8(now);
    const id = newRegistrationId(now);
    const code = newCheckinCode();
    const status = activity.auditRequired ? 'pending' : 'approved';
    const reviewedAt = status === 'approved' ? nowIso : null;
    run(
      'INSERT INTO registrations (id, activity_id, user_id, name, student_id, college, major_class, phone, remark, status, checked_in, created_at, reviewed_by, reviewed_at, review_reason, checked_in_at, checked_in_by, cancelled_at, checkin_code) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
      id, activity.id, user.id, name, studentId, college, majorClass, phone, remark, status, 0, nowIso, null, reviewedAt, null, null, null, null, code
    );
    writeAuditLog(user.id, 'registration.create', 'registration', id, { activityId: activity.id, status });
    return rowToRegistration(getRegRow(id));
  });
}

/** GET /api/registrations/my（仅学生）：自己的全部报名（含历史），createdAt 倒序。 */
export function myRegistrations(user) {
  return all('SELECT * FROM registrations WHERE user_id = ? ORDER BY created_at DESC, rowid DESC', user.id).map(rowToRegistration);
}

/**
 * GET /api/registrations?activityId=&status=&keyword=（组织者 / 管理员）
 * 组织者不带 activityId 时返回自己名下全部活动的报名；带 activityId 时必须是自己的活动（否则 403）；管理员可查看全部。
 */
export function listRegistrations(user, query = {}) {
  const activityId = str(query.activityId);
  const statusFilter = str(query.status);
  const keyword = str(query.keyword !== undefined ? query.keyword : query.q);
  if (statusFilter && statusFilter !== 'all' && !REG_STATUSES.includes(statusFilter)) throw new AppError(400, '无效的报名状态');
  let scopeSql;
  let scopeParams;
  if (activityId) {
    const act = get('SELECT * FROM activities WHERE id = ?', activityId);
    if (!act) throw new AppError(404, '活动不存在或已被删除');
    if (!canManage(user, act)) throw new AppError(403, '无权查看该活动的报名');
    scopeSql = 'activity_id = ?';
    scopeParams = [activityId];
  } else if (user.role === 'admin') {
    scopeSql = '1 = 1';
    scopeParams = [];
  } else {
    scopeSql = 'activity_id IN (SELECT id FROM activities WHERE organizer_id = ?)';
    scopeParams = [user.id];
  }
  const where = [scopeSql];
  const params = [...scopeParams];
  if (statusFilter && statusFilter !== 'all') {
    where.push('status = ?');
    params.push(statusFilter);
  }
  if (keyword) {
    const like = '%' + escapeLike(keyword) + '%';
    where.push("(name LIKE ? ESCAPE '!' OR student_id LIKE ? ESCAPE '!' OR phone LIKE ? ESCAPE '!' OR college LIKE ? ESCAPE '!' OR major_class LIKE ? ESCAPE '!' OR remark LIKE ? ESCAPE '!')");
    for (let i = 0; i < 6; i += 1) params.push(like);
  }
  const sql = 'SELECT * FROM registrations WHERE ' + where.join(' AND ') + ' ORDER BY created_at ASC, rowid ASC';
  return all(sql, ...params).map(rowToRegistration);
}

/** POST /api/registrations/:id/cancel（仅本人且仅学生）：pending / approved 且未签到、当前时间早于报名截止时间 → cancelled。 */
export function cancelRegistration(user, regId) {
  return transaction(() => {
    const row = getRegRow(regId);
    if (!row) throw new AppError(404, '报名记录不存在或已被删除');
    if (row.user_id !== user.id) throw new AppError(403, '无权取消他人的报名');
    if (row.status === 'checked_in' || row.checked_in) throw new AppError(409, '已签到的报名无法取消');
    if (row.status === 'cancelled') throw new AppError(409, '报名已取消，无需重复操作');
    if (row.status === 'rejected') throw new AppError(409, '报名已被驳回，无需取消');
    if (row.status !== 'pending' && row.status !== 'approved') throw new AppError(409, '当前报名状态不可取消');
    const act = get('SELECT * FROM activities WHERE id = ?', row.activity_id);
    if (!act) throw new AppError(404, '对应活动不存在，无法取消报名');
    const deadline = new Date(act.registration_deadline).getTime();
    const now = Date.now();
    if (!Number.isFinite(deadline) || now >= deadline) throw new AppError(409, '报名已截止，无法取消报名，请及时联系组织者');
    run("UPDATE registrations SET status = 'cancelled', cancelled_at = ? WHERE id = ?", toISOPlus8(now), row.id);
    writeAuditLog(user.id, 'registration.cancel', 'registration', row.id, { activityId: row.activity_id });
    return rowToRegistration(getRegRow(row.id));
  });
}

/**
 * 单条审核（组织者仅自己名下活动 / 管理员任意）：仅 pending → approved / rejected（reject 必填 reason）。
 * 返回 {registration, message}；权限、状态或校验失败抛 AppError。
 */
export function reviewRegistration(user, regId, body = {}) {
  return transaction(() => {
    const row = getRegRow(regId);
    if (!row) throw new AppError(404, '报名记录不存在');
    const act = get('SELECT * FROM activities WHERE id = ?', row.activity_id);
    if (!act) throw new AppError(404, '对应活动不存在');
    if (!canManage(user, act)) throw new AppError(403, '无权审核该活动的报名');
    if (row.status !== 'pending') throw new AppError(409, '仅待审核的报名可以审核');
    const decision = body.decision;
    if (decision !== 'approve' && decision !== 'reject') throw new AppError(400, '无效的审核决定');
    const nowIso = isoNow();
    if (decision === 'reject') {
      const reason = str(body.reason);
      if (!reason) throw new AppError(400, '驳回报名时必须填写原因');
      run("UPDATE registrations SET status = 'rejected', review_reason = ?, reviewed_at = ?, reviewed_by = ? WHERE id = ?", reason, nowIso, user.id, row.id);
      writeAuditLog(user.id, 'registration.review.reject', 'registration', row.id, { activityId: row.activity_id, reason });
      return { registration: rowToRegistration(getRegRow(row.id)), message: '已驳回 ' + row.name + ' 的报名' };
    }
    run("UPDATE registrations SET status = 'approved', review_reason = NULL, reviewed_at = ?, reviewed_by = ? WHERE id = ?", nowIso, user.id, row.id);
    writeAuditLog(user.id, 'registration.review.approve', 'registration', row.id, { activityId: row.activity_id });
    return { registration: rowToRegistration(getRegRow(row.id)), message: '已通过 ' + row.name + ' 的报名' };
  });
}

/**
 * POST /api/registrations/batch-review：逐条按单条规则处理并汇总（部分成功保留）。
 * 返回 {ok, successCount, failed:[{id,message}], results:[{ok,message,registration?}], message}，与前端 batchReviewRegistrations 完全对齐。
 * 空 ids / 非法 decision / reject 缺少 reason → 400 直接失败。
 */
export function batchReviewRegistrations(user, body = {}) {
  const ids = body.ids;
  const decision = body.decision;
  if (!Array.isArray(ids) || ids.length === 0) throw new AppError(400, '请选择要审核的报名');
  if (decision !== 'approve' && decision !== 'reject') throw new AppError(400, '无效的审核决定');
  if (decision === 'reject' && !str(body.reason)) throw new AppError(400, '驳回报名时必须填写原因');
  let successCount = 0;
  const failed = [];
  const results = [];
  for (const rawId of ids) {
    const id = rawId === undefined || rawId === null ? '' : String(rawId);
    try {
      const res = reviewRegistration(user, id, { decision, reason: body.reason });
      successCount += 1;
      results.push({ ok: true, message: res.message, registration: res.registration });
    } catch (err) {
      if (!(err instanceof AppError)) console.error('[batch-review] 未预期错误：', err);
      const message = err instanceof AppError ? err.message : '操作失败，请稍后重试';
      failed.push({ id: rawId, message });
      results.push({ ok: false, message });
    }
  }
  const verb = decision === 'approve' ? '通过' : '驳回';
  let message;
  if (failed.length === 0) message = '已' + verb + ' ' + successCount + ' 条报名';
  else if (successCount > 0) message = '已' + verb + ' ' + successCount + ' 条，另有 ' + failed.length + ' 条失败：' + failed[0].message;
  else message = '操作失败：' + failed[0].message;
  return { ok: failed.length === 0 && successCount > 0, message, successCount, failed, results };
}

/** POST /api/registrations/:id/checkin（owner / admin）：仅 approved 且未签到；传了 code 且记录有签到码时必须完全一致；不传视为人工核销。 */
export function checkInRegistration(user, regId, body = {}) {
  return transaction(() => {
    const row = getRegRow(regId);
    if (!row) throw new AppError(404, '报名记录不存在');
    const act = get('SELECT * FROM activities WHERE id = ?', row.activity_id);
    if (!act) throw new AppError(404, '对应活动不存在');
    if (!canManage(user, act)) throw new AppError(403, '仅活动组织者或管理员可以办理签到');
    if (row.status === 'pending') throw new AppError(409, '该报名尚未通过审核，不能签到');
    if (row.status === 'rejected') throw new AppError(409, '该报名已被驳回，无法签到');
    if (row.status === 'cancelled') throw new AppError(409, '该报名已取消，无法签到');
    if (row.status === 'checked_in' || row.checked_in) throw new AppError(409, '该报名已完成签到，请勿重复操作');
    if (row.status !== 'approved') throw new AppError(409, '当前报名状态不可签到');
    const inputCode = str(body.code);
    if (inputCode && row.checkin_code && inputCode !== String(row.checkin_code)) throw new AppError(400, '签到码不正确，请核对后重试');
    run("UPDATE registrations SET status = 'checked_in', checked_in = 1, checked_in_at = ?, checked_in_by = ? WHERE id = ?", isoNow(), user.id, row.id);
    writeAuditLog(user.id, 'registration.checkin', 'registration', row.id, { activityId: row.activity_id });
    return rowToRegistration(getRegRow(row.id));
  });
}

/** POST /api/registrations/:id/cancel-checkin（owner / admin）：仅 checked_in → approved，checkedIn=false，清空 checkedInAt/By。 */
export function cancelCheckInRegistration(user, regId) {
  return transaction(() => {
    const row = getRegRow(regId);
    if (!row) throw new AppError(404, '报名记录不存在');
    const act = get('SELECT * FROM activities WHERE id = ?', row.activity_id);
    if (!act) throw new AppError(404, '对应活动不存在');
    if (!canManage(user, act)) throw new AppError(403, '仅活动组织者或管理员可以撤销签到');
    if (row.status !== 'checked_in') throw new AppError(409, '仅已签到的报名可以撤销签到');
    run("UPDATE registrations SET status = 'approved', checked_in = 0, checked_in_at = NULL, checked_in_by = NULL WHERE id = ?", row.id);
    writeAuditLog(user.id, 'registration.cancel_checkin', 'registration', row.id, { activityId: row.activity_id });
    return rowToRegistration(getRegRow(row.id));
  });
}
