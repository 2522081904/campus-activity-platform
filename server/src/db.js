import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { DatabaseSync } from 'node:sqlite';
import { getDbFile, DEMO_PASSWORD, DEMO_ACCOUNTS } from './config.js';
import { initSeed, DEMO_USERS } from './seed-data.js';
import { isoNow } from './utils/format.js';

// ---------------------------------------------------------------------------- 连接初始化
const DB_FILE = getDbFile();
if (DB_FILE !== ':memory:') fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
export const db = new DatabaseSync(DB_FILE);
export const DB_FILE_PATH = DB_FILE;

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA busy_timeout = 5000;');

// 五张核心表：users / activities / registrations / favorites / audit_logs
const SCHEMA_SQL = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('student','organizer','admin')),
    account TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    student_id TEXT,
    college TEXT NOT NULL DEFAULT '',
    major_class TEXT,
    phone TEXT NOT NULL DEFAULT '',
    organizer_name TEXT,
    avatar_text TEXT NOT NULL DEFAULT '',
    major TEXT,
    subtitle TEXT NOT NULL DEFAULT '',
    organization TEXT,
    title TEXT,
    created_at TEXT NOT NULL
  );`
  , `CREATE TABLE IF NOT EXISTS activities (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL DEFAULT '',
    subtitle TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT '',
    tag TEXT NOT NULL DEFAULT '',
    cover TEXT NOT NULL,
    start_time TEXT NOT NULL DEFAULT '',
    end_time TEXT NOT NULL DEFAULT '',
    registration_deadline TEXT NOT NULL DEFAULT '',
    location TEXT NOT NULL DEFAULT '',
    organizer TEXT NOT NULL DEFAULT '',
    organizer_id TEXT NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
    capacity INTEGER NOT NULL DEFAULT 0 CHECK (capacity >= 0),
    audit_required INTEGER NOT NULL DEFAULT 0 CHECK (audit_required IN (0,1)),
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','pending_review','approved','rejected','published','offline')),
    description TEXT NOT NULL DEFAULT '[]',
    highlights TEXT NOT NULL DEFAULT '[]',
    notices TEXT NOT NULL DEFAULT '[]',
    contact TEXT NOT NULL DEFAULT '',
    target_audience TEXT NOT NULL DEFAULT '',
    reject_reason TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    views INTEGER NOT NULL DEFAULT 0 CHECK (views >= 0)
  );`
  , `CREATE INDEX IF NOT EXISTS idx_activities_status ON activities(status);`
  , `CREATE INDEX IF NOT EXISTS idx_activities_organizer ON activities(organizer_id);`
  , `CREATE INDEX IF NOT EXISTS idx_activities_category ON activities(category);`
  , `CREATE TABLE IF NOT EXISTS registrations (
    id TEXT PRIMARY KEY,
    activity_id TEXT NOT NULL REFERENCES activities(id) ON UPDATE CASCADE ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
    name TEXT NOT NULL,
    student_id TEXT NOT NULL,
    college TEXT NOT NULL,
    major_class TEXT NOT NULL,
    phone TEXT NOT NULL,
    remark TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL CHECK (status IN ('pending','approved','rejected','cancelled','checked_in')),
    checked_in INTEGER NOT NULL DEFAULT 0 CHECK (checked_in IN (0,1)),
    created_at TEXT NOT NULL,
    reviewed_by TEXT,
    reviewed_at TEXT,
    review_reason TEXT,
    checked_in_at TEXT,
    checked_in_by TEXT,
    cancelled_at TEXT,
    checkin_code TEXT NOT NULL
  );`
  , `CREATE INDEX IF NOT EXISTS idx_reg_activity ON registrations(activity_id);`
  , `CREATE INDEX IF NOT EXISTS idx_reg_user ON registrations(user_id);`
  , `CREATE INDEX IF NOT EXISTS idx_reg_activity_status ON registrations(activity_id, status);`
  , `CREATE INDEX IF NOT EXISTS idx_reg_user_activity ON registrations(user_id, activity_id);`
  , `CREATE TABLE IF NOT EXISTS favorites (
    user_id TEXT NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE,
    activity_id TEXT NOT NULL REFERENCES activities(id) ON UPDATE CASCADE ON DELETE CASCADE,
    created_at TEXT NOT NULL,
    PRIMARY KEY (user_id, activity_id)
  );`
  , `CREATE INDEX IF NOT EXISTS idx_favorites_activity ON favorites(activity_id);`
  , `CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    actor_id TEXT,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT,
    detail TEXT,
    created_at TEXT NOT NULL
  );`
  , `CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_logs(entity_type, entity_id);`
  , `CREATE INDEX IF NOT EXISTS idx_audit_actor ON audit_logs(actor_id);`
].join('\n');
db.exec(SCHEMA_SQL);

// ---------------------------------------------------------------------------- 轻量查询助手
export function get(sql, ...params) {
  return db.prepare(sql).get(...params);
}
export function all(sql, ...params) {
  return db.prepare(sql).all(...params);
}
export function run(sql, ...params) {
  return db.prepare(sql).run(...params);
}

let txDepth = 0;
/** 同步事务：外层使用 BEGIN IMMEDIATE 串行化写操作，嵌套调用复用当前事务。 */
export function transaction(fn) {
  if (txDepth > 0) return fn();
  db.exec('BEGIN IMMEDIATE');
  txDepth += 1;
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    try { db.exec('ROLLBACK'); } catch (rollbackErr) { /* ignore */ }
    throw err;
  } finally {
    txDepth -= 1;
  }
}

/** 写审计日志；detail 可为对象 / 字符串 / null。失败会随当前事务回滚。 */
export function writeAuditLog(actorId, action, entityType, entityId, detail = null) {
  let detailText = null;
  if (detail !== null && detail !== undefined) detailText = typeof detail === 'string' ? detail : JSON.stringify(detail);
  return run('INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, detail, created_at) VALUES (?,?,?,?,?,?)', actorId ?? null, action, entityType, entityId ?? null, detailText, isoNow());
}

// ---------------------------------------------------------------------------- 种子导入
// 种子活动挂在 org_001..org_006 名下、报名来自 stu_001 与 stu_p0000.. 等演示同学；
// 为满足外键完整性，首次播种时一并生成这些不可用密码登录的辅助账号（随机密码）。
const EXTRA_ORGANIZERS = {
  org_002: { name: '陈予安', display: '青禾读书会' },
  org_003: { name: '苏晚晴', display: '校学生会文艺部' },
  org_004: { name: '陆知行', display: '创新创业学院' },
  org_005: { name: '许嘉木', display: '青年志愿者协会' },
  org_006: { name: '许嘉木', display: '校体育运动委员会' }
};

function buildUserRows(nowIso, demoHash, lockedHash) {
  const rows = [];
  const known = new Set();
  for (const role of ['student', 'organizer', 'admin']) {
    const u = DEMO_USERS[role];
    if (!u) continue;
    const organization = u.organization || null;
    rows.push({
      id: u.id, name: u.name, role: u.role, account: DEMO_ACCOUNTS[role], password_hash: demoHash,
      student_id: u.studentId ?? null, college: u.college || '', major_class: u.className ?? null, phone: u.phone || '',
      organizer_name: organization, avatar_text: u.avatarText || '', major: u.major ?? null, subtitle: u.subtitle || '',
      organization, title: u.title ?? null, created_at: nowIso
    });
    known.add(u.id);
  }
  for (const [id, meta] of Object.entries(EXTRA_ORGANIZERS)) {
    if (known.has(id)) continue;
    rows.push({
      id, name: meta.name, role: 'organizer', account: id, password_hash: lockedHash,
      student_id: null, college: meta.display, major_class: null, phone: '',
      organizer_name: meta.display, avatar_text: meta.name.slice(0, 1), major: null, subtitle: meta.display,
      organization: meta.display, title: '活动组织者', created_at: nowIso
    });
    known.add(id);
  }
  return { rows, known };
}

const INSERT_USER_SQL = 'INSERT INTO users (id, name, role, account, password_hash, student_id, college, major_class, phone, organizer_name, avatar_text, major, subtitle, organization, title, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)';
const INSERT_ACTIVITY_SQL = 'INSERT INTO activities (id, title, subtitle, category, tag, cover, start_time, end_time, registration_deadline, location, organizer, organizer_id, capacity, audit_required, status, description, highlights, notices, contact, target_audience, reject_reason, created_at, updated_at, views) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)';
const INSERT_REG_SQL = 'INSERT INTO registrations (id, activity_id, user_id, name, student_id, college, major_class, phone, remark, status, checked_in, created_at, reviewed_by, reviewed_at, review_reason, checked_in_at, checked_in_by, cancelled_at, checkin_code) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)';

/** 写入演示业务数据；insertUsers=true 用于全新空库首次启动，reset 时保留现有账号。 */
export function seedDemoData({ insertUsers = false } = {}) {
  const now = Date.now();
  const nowIso = isoNow(now);
  const seed = initSeed(now);
  const insertUser = db.prepare(INSERT_USER_SQL);
  const insertActivity = db.prepare(INSERT_ACTIVITY_SQL);
  const insertReg = db.prepare(INSERT_REG_SQL);
  const insertFav = db.prepare('INSERT INTO favorites (user_id, activity_id, created_at) VALUES (?,?,?)');
  const known = new Set(all('SELECT id FROM users').map((r) => r.id));

  if (insertUsers) {
    const demoHash = bcrypt.hashSync(DEMO_PASSWORD, 10);
    const lockedHash = bcrypt.hashSync(randomUUID(), 10);
    const { rows, known: seededIds } = buildUserRows(nowIso, demoHash, lockedHash);
    for (const u of rows) {
      insertUser.run(u.id, u.name, u.role, u.account, u.password_hash, u.student_id, u.college, u.major_class, u.phone, u.organizer_name, u.avatar_text, u.major, u.subtitle, u.organization, u.title, u.created_at);
      known.add(u.id);
    }
    // 报名同学（辅助学生账号）：种子报名里出现的所有 stu_pXXXX 都建立外键用户行
    for (const r of seed.registrations) {
      if (known.has(r.userId)) continue;
      const isStudent = String(r.userId).startsWith('stu_');
      if (!isStudent) continue;
      insertUser.run(r.userId, r.name, 'student', r.userId, lockedHash, r.studentId, r.college, r.majorClass, r.phone, null, r.name.slice(0, 1), '', r.college + ' · ' + r.majorClass, null, null, nowIso);
      known.add(r.userId);
    }
    void seededIds;
  }

  for (const a of seed.activities) {
    insertActivity.run(
      a.id, a.title || '', a.subtitle || '', a.category || '', a.tag || '', JSON.stringify(a.cover || {}),
      a.startTime || '', a.endTime || '', a.registrationDeadline || '', a.location || '', a.organizer || '', a.organizerId,
      Number(a.capacity) || 0, a.auditRequired ? 1 : 0, a.status || 'draft', JSON.stringify(a.description || []), JSON.stringify(a.highlights || []), JSON.stringify(a.notices || []),
      a.contact || '', a.targetAudience || '', a.rejectReason ?? null, a.createdAt, a.updatedAt || a.createdAt, Number(a.views) || 0
    );
  }
  for (const r of seed.registrations) {
    insertReg.run(
      r.id, r.activityId, r.userId, r.name, r.studentId, r.college, r.majorClass, r.phone, r.remark || '', r.status, r.checkedIn ? 1 : 0, r.createdAt,
      r.reviewedBy ?? null, r.reviewedAt ?? null, r.reviewReason ?? null, r.checkedInAt ?? null, r.checkedInBy ?? null, r.cancelledAt ?? null, r.checkinCode
    );
  }
  for (const activityId of seed.favorites) insertFav.run('stu_001', activityId, nowIso);
  return { activities: seed.activities.length, registrations: seed.registrations.length, favorites: seed.favorites.length };
}

/** 重置演示数据：保留 users 账号，清空活动 / 报名 / 收藏 / 审计日志并重新导入前端种子。 */
export function resetDemoData() {
  return transaction(() => {
    run('DELETE FROM favorites');
    run('DELETE FROM registrations');
    run('DELETE FROM activities');
    run('DELETE FROM audit_logs');
    try { run('DELETE FROM sqlite_sequence WHERE name = \'audit_logs\''); } catch (err) { /* ignore */ }
    return seedDemoData({ insertUsers: false });
  });
}

export function closeDatabase() {
  try { db.close(); } catch (err) { /* ignore */ }
}

// 首次启动（空库）自动建表并导入种子；已有数据的库不会重复播种。
const initialUsers = Number(get('SELECT COUNT(*) AS c FROM users').c);
if (initialUsers === 0) {
  const stats = transaction(() => seedDemoData({ insertUsers: true }));
  console.log('[db] 首次启动：已初始化演示种子数据（' + stats.activities + ' 个活动 / ' + stats.registrations + ' 条报名 / ' + stats.favorites + ' 条收藏）');
}
