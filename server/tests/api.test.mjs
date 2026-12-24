import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

// 必须在导入 app / db 之前指定测试环境：独立临时 SQLite 文件 + 测试用 JWT 密钥
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'campus-api-test-secret';
process.env.ALLOW_DEMO_RESET = 'true';
process.env.REQUEST_LOG = 'off';
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'campus-api-test-'));
process.env.DB_FILE = path.join(tmpDir, 'test.sqlite');

const { app } = await import('../src/app.js');
const { closeDatabase, get, all, run } = await import('../src/db.js');
const { initSeed, DEMO_USERS } = await import('../src/seed-data.js');
const { computeOverview, computeStats } = await import('../src/utils/rules.js');

const SEED = initSeed(Date.now());
const SECRET = process.env.JWT_SECRET;
const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;

let server;
let base;
const tokens = {};

async function api(method, url, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.token) headers.Authorization = 'Bearer ' + options.token;
  let payload;
  if (options.rawBody !== undefined) payload = options.rawBody;
  else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(options.body);
  }
  const res = await fetch(base + url, { method, headers, body: payload });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch (err) { json = null; }
  return {
    status: res.status, json, text, headers: res.headers,
    data: json ? json.data : undefined, msg: json ? json.msg : undefined, code: json ? json.code : undefined
  };
}

function assertOk(res, label = '') {
  assert.equal(res.status, 200, (label || 'request') + ' expected HTTP 200, got ' + res.status + ': ' + res.text);
  assert.ok(res.json, (label || 'request') + ' expected JSON body');
  assert.equal(res.code, 0, (label || 'request') + ' expected code 0');
  assert.equal(res.msg, 'success');
}

function assertErr(res, status, message) {
  assert.equal(res.status, status, 'expected HTTP ' + status + ', got ' + res.status + ': ' + res.text);
  assert.ok(res.json, 'error response must be JSON');
  assert.equal(res.code, status);
  assert.equal(res.data, null);
  if (message !== undefined) assert.equal(res.msg, message);
}

function mint(userId, role = 'student') {
  return jwt.sign({ sub: userId, role }, SECRET, { expiresIn: '1h' });
}

/** 指定 +08:00 的 ISO（用于直接修正数据库时间字段） */
function isoPlus(offsetMs) {
  const d = new Date(Date.now() + offsetMs + 8 * HOUR);
  return d.toISOString().slice(0, 19) + '+08:00';
}

function basePayload(overrides = {}) {
  const now = Date.now();
  return {
    title: '后端接口测试活动',
    subtitle: '自动化测试专用活动',
    category: '科技',
    tag: '自动化测试',
    cover: { gradient: 'linear-gradient(135deg, #0B1220 0%, #00B8D9 100%)', accent: '#9FF3FF', emoji: '🧪', kicker: 'API TEST', pattern: 'grid' },
    startTime: new Date(now + 3 * DAY).toISOString(),
    endTime: new Date(now + 3 * DAY + 2 * HOUR).toISOString(),
    registrationDeadline: new Date(now + 2 * DAY).toISOString(),
    location: '测试楼 101',
    capacity: 5,
    auditRequired: false,
    description: ['自动化测试活动介绍第一段', '自动化测试活动介绍第二段'],
    highlights: ['亮点一', '亮点二'],
    notices: ['须知一'],
    contact: '顾言 13912345678',
    targetAudience: '全体学生',
    ...overrides
  };
}

/** 走完整真实流程创建已发布活动：POST（submit=true）→ admin approve → organizer publish */
async function createPublished(overrides = {}, token = tokens.organizer) {
  const created = await api('POST', '/api/activities', { token, body: { ...basePayload(), ...overrides, submit: true } });
  assert.equal(created.status, 200, 'create+submit failed: ' + created.text);
  assert.equal(created.data.status, 'pending_review');
  const approved = await api('POST', '/api/activities/' + created.data.id + '/review', { token: tokens.admin, body: { decision: 'approve' } });
  assert.equal(approved.status, 200, 'approve failed: ' + approved.text);
  const published = await api('POST', '/api/activities/' + created.data.id + '/publish', { token, body: {} });
  assert.equal(published.status, 200, 'publish failed: ' + published.text);
  assert.equal(published.data.status, 'published');
  return published.data;
}

before(async () => {
  server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  base = 'http://127.0.0.1:' + server.address().port;
  for (const role of ['student', 'organizer', 'admin']) {
    const res = await api('POST', '/api/auth/login', { body: { role } });
    assertOk(res, 'login ' + role);
    tokens[role] = res.data.token;
  }
});

beforeEach(async () => {
  // 每个用例前恢复演示种子（保留账号），保证用例互不污染
  const res = await api('POST', '/api/demo/reset', { token: tokens.admin });
  assertOk(res, 'beforeEach reset');
  assert.deepEqual(res.data, { reset: true });
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  closeDatabase();
  try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch (err) { /* ignore */ }
});

// ---------------------------------------------------------------------------- 基础 / 鉴权
test('01 GET /api/health 返回统一信封、sqlite 状态与服务器时间', async () => {
  const res = await api('GET', '/api/health');
  assertOk(res);
  assert.equal(res.data.status, 'ok');
  assert.equal(res.data.db, 'sqlite');
  assert.match(res.data.time, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+08:00$/);
  assert.ok(Math.abs(Date.parse(res.data.time) - Date.now()) < 5000);
});

test('02 演示角色一键登录：三种角色 user 与前端 DEMO_USERS 完全一致且不泄露散列', async () => {
  for (const role of ['student', 'organizer', 'admin']) {
    const res = await api('POST', '/api/auth/login', { body: { role } });
    assertOk(res, role);
    assert.deepEqual(res.data.user, DEMO_USERS[role], role + ' user shape');
    assert.equal(typeof res.data.token, 'string');
    const decoded = jwt.verify(res.data.token, SECRET);
    assert.equal(decoded.sub, DEMO_USERS[role].id);
    assert.equal(decoded.role, role);
    assert.ok(decoded.exp > decoded.iat);
    assert.equal(res.data.user.password_hash, undefined);
    assert.equal(res.data.user.passwordHash, undefined);
    assert.ok(!res.text.includes('password_hash'));
    assert.ok(!res.text.includes('passwordHash'));
    assert.ok(!res.text.includes('$2b$'));
  }
});

test('03 账号密码登录走 bcrypt 真实验证，失败统一 401 账号或密码不正确', async () => {
  const accounts = [
    ['student', '2026010218', 'stu_001'],
    ['organizer', 'guyan', 'org_001'],
    ['admin', 'zhoulaoshi', 'admin_001']
  ];
  for (const [role, account, id] of accounts) {
    const res = await api('POST', '/api/auth/login', { body: { account, password: 'Campus@2026' } });
    assertOk(res, 'password login ' + role);
    assert.equal(res.data.user.id, id);
    assert.deepEqual(res.data.user, DEMO_USERS[role]);
    const decoded = jwt.verify(res.data.token, SECRET);
    assert.equal(decoded.sub, id);
    assert.equal(decoded.role, role);
  }
  assertErr(await api('POST', '/api/auth/login', { body: { account: '2026010218', password: 'Wrong@2026' } }), 401, '账号或密码不正确');
  assertErr(await api('POST', '/api/auth/login', { body: { account: 'no_such_account', password: 'Campus@2026' } }), 401, '账号或密码不正确');
  assertErr(await api('POST', '/api/auth/login', { body: { account: '2026010218', password: 'Campus@2026', role: 'admin' } }), 401, '账号或密码不正确');
  assertErr(await api('POST', '/api/auth/login', { body: { role: 'teacher' } }), 400, '未知的演示角色');
  assertErr(await api('POST', '/api/auth/login', { body: {} }), 400, '请提供账号密码，或选择演示角色');
  // bcryptjs 生成的是 cost=10 的散列
  const hash = get("SELECT password_hash FROM users WHERE account = '2026010218'").password_hash;
  assert.match(hash, /^\$2[abxy]\$10\$/);
  assert.equal(bcrypt.compareSync('Campus@2026', hash), true);
  assert.equal(bcrypt.compareSync('campus@2026', hash), false);
});

test('04 /api/auth/me 与 logout：缺失 / 非法 / 过期 token 均 401', async () => {
  const me = await api('GET', '/api/auth/me', { token: tokens.student });
  assertOk(me);
  assert.deepEqual(me.data, DEMO_USERS.student);
  assertErr(await api('GET', '/api/auth/me'), 401, '请先登录');
  assertErr(await api('GET', '/api/auth/me', { token: 'not-a-jwt' }), 401, '登录已失效，请重新登录');
  const expired = jwt.sign({ sub: 'stu_001', role: 'student' }, SECRET, { expiresIn: '-1s' });
  assertErr(await api('GET', '/api/auth/me', { token: expired }), 401, '登录已失效，请重新登录');
  const wrongSecret = jwt.sign({ sub: 'stu_001', role: 'student' }, 'another-secret', { expiresIn: '1h' });
  assertErr(await api('GET', '/api/auth/me', { token: wrongSecret }), 401, '登录已失效，请重新登录');
  const ghost = jwt.sign({ sub: 'stu_not_exist', role: 'student' }, SECRET, { expiresIn: '1h' });
  assertErr(await api('GET', '/api/auth/me', { token: ghost }), 401, '登录已失效，请重新登录');
  assertErr(await api('GET', '/api/auth/me', { headers: { Authorization: 'Token abc' } }), 401, '登录已失效，请重新登录');
  const out = await api('POST', '/api/auth/logout', { token: tokens.student });
  assertOk(out);
  assert.equal(out.data, null);
  assertErr(await api('POST', '/api/auth/logout'), 401, '请先登录');
  // 可选登录端点：无 token 视为游客；携带坏 token 明确 401
  assertOk(await api('GET', '/api/activities'));
  assertErr(await api('GET', '/api/activities', { token: 'broken.token.value' }), 401, '登录已失效，请重新登录');
  assertErr(await api('GET', '/api/bootstrap', { token: expired }), 401, '登录已失效，请重新登录');
});

// ---------------------------------------------------------------------------- bootstrap / 列表
test('05 游客与学生 bootstrap：仅 published 活动；学生仅自己的报名与收藏', async () => {
  const guest = await api('GET', '/api/bootstrap');
  assertOk(guest);
  const publishedIds = SEED.activities.filter((a) => a.status === 'published').map((a) => a.id);
  assert.equal(publishedIds.length, 9);
  assert.equal(guest.data.currentUser, null);
  assert.deepEqual(guest.data.activities.map((a) => a.id), publishedIds);
  assert.ok(guest.data.activities.every((a) => a.status === 'published'));
  assert.deepEqual(guest.data.registrations, []);
  assert.deepEqual(guest.data.favorites, []);
  assert.match(guest.data.serverTime, /\+08:00$/);

  const student = await api('GET', '/api/bootstrap', { token: tokens.student });
  assertOk(student);
  assert.deepEqual(student.data.currentUser, DEMO_USERS.student);
  assert.deepEqual(student.data.activities.map((a) => a.id), publishedIds);
  assert.equal(student.data.registrations.length, 4);
  assert.ok(student.data.registrations.every((r) => r.userId === 'stu_001'));
  assert.deepEqual(student.data.favorites, SEED.favorites);
  assert.deepEqual(student.data.favorites, ['act_photography_exhibit', 'act_singer_final', 'act_reading_night']);
  const statuses = student.data.registrations.map((r) => r.status).sort();
  assert.deepEqual(statuses, ['approved', 'cancelled', 'checked_in', 'pending']);
  // camelCase 字段齐全且 boolean 化
  const act = student.data.activities[0];
  for (const key of ['id', 'title', 'subtitle', 'category', 'tag', 'cover', 'startTime', 'endTime', 'registrationDeadline', 'location', 'organizer', 'organizerId', 'capacity', 'auditRequired', 'status', 'description', 'highlights', 'notices', 'contact', 'targetAudience', 'createdAt', 'updatedAt', 'views']) {
    assert.ok(Object.prototype.hasOwnProperty.call(act, key), 'activity missing ' + key);
  }
  assert.equal(typeof act.cover, 'object');
  assert.ok(Array.isArray(act.description));
  assert.equal(typeof act.auditRequired, 'boolean');
  assert.equal(typeof student.data.activities[0].cover.emoji, 'string');
  assert.ok(!student.text.includes('start_time'));
  assert.ok(!student.text.includes('password_hash'));
  const reg = student.data.registrations.find((r) => r.status === 'checked_in');
  assert.equal(reg.checkedIn, true);
  assert.equal(typeof reg.checkedIn, 'boolean');
  assert.ok(reg.checkedInAt && reg.checkedInBy); // 种子 checked_in 记录有签到时间与签到人；reviewedAt 不强制存在
  assert.ok(student.data.registrations.every((r) => /^\d{6}$/.test(r.checkinCode)));
});

test('06 组织者 bootstrap：published ∪ 自己全部状态并去重，仅自己名下报名，favorites 为空', async () => {
  const res = await api('GET', '/api/bootstrap', { token: tokens.organizer });
  assertOk(res);
  assert.deepEqual(res.data.currentUser, DEMO_USERS.organizer);
  const ownIds = new Set(SEED.activities.filter((a) => a.organizerId === 'org_001').map((a) => a.id));
  assert.equal(ownIds.size, 8);
  const expectedIds = SEED.activities.filter((a) => a.status === 'published' || a.organizerId === 'org_001').map((a) => a.id);
  assert.deepEqual(res.data.activities.map((a) => a.id), expectedIds);
  assert.equal(new Set(res.data.activities.map((a) => a.id)).size, res.data.activities.length);
  assert.equal(res.data.activities.length, 14); // 种子中 org_001 拥有 8 个（含 3 个 published），其余 6 个 published 来自其他组织者
  assert.deepEqual([...new Set(res.data.activities.map((a) => a.status))].sort(), ['approved', 'draft', 'offline', 'pending_review', 'published', 'rejected']);
  const expectedRegCount = SEED.registrations.filter((r) => ownIds.has(r.activityId)).length;
  assert.equal(expectedRegCount, 290);
  assert.equal(res.data.registrations.length, expectedRegCount);
  assert.ok(res.data.registrations.every((r) => ownIds.has(r.activityId)));
  assert.ok(res.data.registrations.some((r) => r.activityId === 'act_ai_lecture'));
  assert.ok(!res.data.registrations.some((r) => r.activityId === 'act_photography_exhibit'));
  assert.ok(!res.data.registrations.some((r) => r.activityId === 'act_volunteer_teach'));
  const pending = res.data.registrations.filter((r) => r.status === 'pending');
  assert.equal(pending.length, 5);
  assert.ok(pending.every((r) => r.activityId === 'act_singer_final'));
  assert.deepEqual(res.data.favorites, []);
});

test('07 管理员 bootstrap：全部 14 活动与全部报名，绝无密码散列', async () => {
  const res = await api('GET', '/api/bootstrap', { token: tokens.admin });
  assertOk(res);
  assert.deepEqual(res.data.currentUser, DEMO_USERS.admin);
  assert.equal(res.data.activities.length, 14);
  assert.deepEqual(res.data.activities.map((a) => a.id), SEED.activities.map((a) => a.id));
  assert.equal(res.data.registrations.length, 544);
  assert.equal(res.data.registrations.length, SEED.registrations.length);
  assert.deepEqual(res.data.favorites, []);
  assert.ok(res.data.registrations.every((r) => r.activityId && r.userId && r.status));
  assert.ok(res.data.activities.some((a) => a.status === 'draft'));
  assert.ok(res.data.activities.some((a) => a.status === 'rejected' && typeof a.rejectReason === 'string'));
  assert.ok(!res.text.includes('password_hash'));
  assert.ok(!res.text.includes('passwordHash'));
  assert.ok(!res.text.includes('$2b$'));
  assert.ok(!res.text.includes('"account"'));
});

test('08 活动列表：默认 published，category / keyword / status / mine 筛选与可见性', async () => {
  const guest = await api('GET', '/api/activities');
  assertOk(guest);
  assert.equal(guest.data.length, 9);
  assert.ok(guest.data.every((a) => a.status === 'published'));

  const lecture = await api('GET', '/api/activities?category=' + encodeURIComponent('讲座'));
  assertOk(lecture);
  assert.deepEqual(lecture.data.map((a) => a.id), ['act_ai_lecture']);
  const allCat = await api('GET', '/api/activities?category=' + encodeURIComponent('全部'));
  assert.equal(allCat.data.length, 9);

  const singer = await api('GET', '/api/activities?keyword=' + encodeURIComponent('歌手'));
  assert.deepEqual(singer.data.map((a) => a.id), ['act_singer_final']);
  const spark = await api('GET', '/api/activities?keyword=' + encodeURIComponent('星火'));
  assert.equal(spark.data.length, 3); // AI 讲座 / 歌手决赛 / 民谣音乐会（organizer 字段命中）
  assert.ok(spark.data.every((a) => a.status === 'published'));
  const wildcard = await api('GET', '/api/activities?keyword=' + encodeURIComponent('%'));
  assert.equal(wildcard.data.length, 0); // LIKE 通配符已转义
  const combo = await api('GET', '/api/activities?category=' + encodeURIComponent('文艺') + '&keyword=' + encodeURIComponent('民谣'));
  assert.deepEqual(combo.data.map((a) => a.id), ['act_folk_concert']);

  assertErr(await api('GET', '/api/activities?status=draft'), 403, '无权查看该状态的活动');
  assertErr(await api('GET', '/api/activities?status=draft', { token: tokens.student }), 403, '无权查看该状态的活动');
  assertErr(await api('GET', '/api/activities?status=weird', { token: tokens.admin }), 400, '无效的活动状态');
  assertErr(await api('GET', '/api/activities?mine=1'), 403, '仅活动组织者或管理员可以查看活动管理列表');
  assertErr(await api('GET', '/api/activities?mine=1', { token: tokens.student }), 403, '仅活动组织者或管理员可以查看活动管理列表');

  assert.equal((await api('GET', '/api/activities?status=published')).data.length, 9);
  assert.equal((await api('GET', '/api/activities?status=all')).data.length, 9);
  const adminAll = await api('GET', '/api/activities?status=all', { token: tokens.admin });
  assert.equal(adminAll.data.length, 14);
  assert.deepEqual((await api('GET', '/api/activities?status=draft', { token: tokens.admin })).data.map((a) => a.id), ['act_winter_market']);

  const orgPending = await api('GET', '/api/activities?status=pending_review', { token: tokens.organizer });
  assert.deepEqual(orgPending.data.map((a) => a.id), ['act_career_talk']);
  const orgOffline = await api('GET', '/api/activities?status=offline', { token: tokens.organizer });
  assert.deepEqual(orgOffline.data.map((a) => a.id), ['act_night_run']);
  // org_001 不拥有任何其他组织者的草稿 / 待审核活动
  const orgDraft = await api('GET', '/api/activities?status=draft', { token: tokens.organizer });
  assert.deepEqual(orgDraft.data.map((a) => a.id), ['act_winter_market']);
  const orgAll = await api('GET', '/api/activities?status=all', { token: tokens.organizer });
  assert.equal(orgAll.data.length, 14);
  assert.ok(orgAll.data.some((a) => a.status === 'draft'));
  // org_002 仅拥有 act_reading_night；查询 draft 看不到 org_001 的草稿
  const otherAll = await api('GET', '/api/activities?status=all', { token: mint('org_002', 'organizer') });
  const expectedOther = SEED.activities.filter((a) => a.status === 'published' || a.organizerId === 'org_002').map((a) => a.id);
  assert.deepEqual(otherAll.data.map((a) => a.id), expectedOther);

  const mine = await api('GET', '/api/activities?mine=1', { token: tokens.organizer });
  assertOk(mine);
  assert.equal(mine.data.length, 8);
  assert.ok(mine.data.every((a) => a.organizerId === 'org_001'));
  const minePublished = await api('GET', '/api/activities?mine=1&status=published', { token: tokens.organizer });
  assert.equal(minePublished.data.length, 3);
  const mineDraft = await api('GET', '/api/activities?mine=1&status=draft', { token: tokens.organizer });
  assert.deepEqual(mineDraft.data.map((a) => a.id), ['act_winter_market']);
  const adminMine = await api('GET', '/api/activities?mine=1', { token: tokens.admin });
  assert.equal(adminMine.data.length, 14);
  const adminMineDraft = await api('GET', '/api/activities?mine=1&status=rejected', { token: tokens.admin });
  assert.deepEqual(adminMineDraft.data.map((a) => a.id), ['act_debate_invite']);
});

test('09 活动详情：可见性、views 递增、统计端点权限与字段口径', async () => {
  const first = await api('GET', '/api/activities/act_ai_lecture');
  assertOk(first);
  assert.equal(first.data.views, 1287);
  const second = await api('GET', '/api/activities/act_ai_lecture', { token: tokens.student });
  assertOk(second);
  assert.equal(second.data.views, 1288);
  assert.equal(first.data.auditRequired, false);

  assertErr(await api('GET', '/api/activities/act_winter_market'), 403, '无权查看该活动');
  assertErr(await api('GET', '/api/activities/act_renew_plan'), 403, '无权查看该活动');
  assertErr(await api('GET', '/api/activities/act_missing'), 404, '活动不存在或已被删除');
  const draft = await api('GET', '/api/activities/act_winter_market', { token: tokens.organizer });
  assertOk(draft);
  assert.equal(draft.data.status, 'draft');
  assert.equal(draft.data.views, 0); // 非 published 预览不增加 views
  assertOk(await api('GET', '/api/activities/act_career_talk', { token: tokens.organizer }), 'owner preview pending_review');
  assertOk(await api('GET', '/api/activities/act_career_talk', { token: tokens.admin }), 'admin preview pending_review');
  assertErr(await api('GET', '/api/activities/act_winter_market', { token: mint('org_002', 'organizer') }), 403, '无权查看该活动');
  assertErr(await api('GET', '/api/activities/act_winter_market', { token: tokens.student }), 403, '无权查看该活动');

  // 统计端点
  assertErr(await api('GET', '/api/activities/act_ai_lecture/stats'), 401, '请先登录');
  assertErr(await api('GET', '/api/activities/act_ai_lecture/stats', { token: tokens.student }), 403, '仅活动组织者或管理员可以查看数据统计');
  assertErr(await api('GET', '/api/activities/act_ai_lecture/stats', { token: mint('org_002', 'organizer') }), 403, '无权查看该活动统计');
  assertErr(await api('GET', '/api/activities/act_missing/stats', { token: tokens.admin }), 404, '活动不存在或已被删除');
  const folk = await api('GET', '/api/activities/act_folk_concert/stats', { token: tokens.organizer });
  assertOk(folk);
  assert.deepEqual(folk.data, { capacity: 50, approved: 47, pending: 0, rejected: 1, cancelled: 4, checkedIn: 44, totalValid: 47, checkinRate: 0.936, fillRate: 0.94 });
  assert.deepEqual(folk.data, computeStats(SEED.activities.find((a) => a.id === 'act_folk_concert'), SEED.registrations));
  const ai = await api('GET', '/api/activities/act_ai_lecture/stats', { token: tokens.admin });
  assertOk(ai);
  assert.deepEqual(ai.data, { capacity: 120, approved: 86, pending: 0, rejected: 0, cancelled: 0, checkedIn: 0, totalValid: 86, checkinRate: 0, fillRate: 0.717 });
  const singer = await api('GET', '/api/activities/act_singer_final/stats', { token: tokens.organizer });
  assertOk(singer);
  assert.deepEqual(singer.data, { capacity: 80, approved: 73, pending: 5, rejected: 2, cancelled: 5, checkedIn: 0, totalValid: 78, checkinRate: 0, fillRate: 0.975 });
  const reading = await api('GET', '/api/activities/act_reading_night/stats', { token: mint('org_002', 'organizer') });
  assertOk(reading, 'org_002 can read own activity stats');
  assert.equal(reading.data.capacity, 30);
  assert.equal(reading.data.totalValid, 30);
  assert.equal(reading.data.fillRate, 1);
});

// ---------------------------------------------------------------------------- 收藏
test('10 收藏 toggle：仅学生可操作、仅 published、幂等切换并持久化到 bootstrap', async () => {
  const off = await api('POST', '/api/activities/act_photography_exhibit/favorite', { token: tokens.student });
  assertOk(off);
  assert.deepEqual(off.data, { favorited: false, activityId: 'act_photography_exhibit' });
  let boot = await api('GET', '/api/bootstrap', { token: tokens.student });
  assert.deepEqual(boot.data.favorites, ['act_singer_final', 'act_reading_night']);
  const on = await api('POST', '/api/activities/act_photography_exhibit/favorite', { token: tokens.student });
  assertOk(on);
  assert.deepEqual(on.data, { favorited: true, activityId: 'act_photography_exhibit' });
  const again = await api('POST', '/api/activities/act_ai_lecture/favorite', { token: tokens.student });
  assert.deepEqual(again.data, { favorited: true, activityId: 'act_ai_lecture' });
  boot = await api('GET', '/api/bootstrap', { token: tokens.student });
  assert.equal(boot.data.favorites.length, 4);
  assert.ok(boot.data.favorites.includes('act_ai_lecture'));
  assertErr(await api('POST', '/api/activities/act_ai_lecture/favorite', { token: tokens.organizer }), 403, '仅学生账号可以收藏活动');
  assertErr(await api('POST', '/api/activities/act_ai_lecture/favorite', { token: tokens.admin }), 403, '仅学生账号可以收藏活动');
  assertErr(await api('POST', '/api/activities/act_ai_lecture/favorite'), 401, '请先登录');
  assertErr(await api('POST', '/api/activities/act_career_talk/favorite', { token: tokens.student }), 409, '活动尚未发布，暂不可收藏');
  assertErr(await api('POST', '/api/activities/act_night_run/favorite', { token: tokens.student }), 409, '活动已下线，暂不可收藏');
  assertErr(await api('POST', '/api/activities/act_missing/favorite', { token: tokens.student }), 404, '活动不存在或已被删除');
});

// ---------------------------------------------------------------------------- 学生报名
test('11 报名校验：仅学生、仅 published、资料以 token 用户为准、手机号与 remark 校验', async () => {
  const act = await createPublished({ capacity: 5, auditRequired: true });
  const res = await api('POST', '/api/activities/' + act.id + '/register', {
    token: tokens.student,
    body: { name: '冒名顶替者', studentId: 'HACKER999', college: '假学院', majorClass: '假班级', phone: '13800138000', remark: '自动化测试备注' }
  });
  assertOk(res, 'register');
  const reg = res.data;
  assert.match(reg.id, /^reg_/);
  assert.equal(reg.activityId, act.id);
  assert.equal(reg.userId, 'stu_001');
  assert.equal(reg.name, '林知夏'); // 以 token 用户为准，忽略 body 篡改
  assert.equal(reg.studentId, '2026010218');
  assert.equal(reg.college, '人工智能与计算机学院');
  assert.equal(reg.majorClass, '软件工程2402');
  assert.equal(reg.phone, '13800138000');
  assert.equal(reg.remark, '自动化测试备注');
  assert.equal(reg.status, 'pending'); // auditRequired → pending
  assert.equal(reg.checkedIn, false);
  assert.match(reg.checkinCode, /^\d{6}$/);
  assert.match(reg.createdAt, /\+08:00$/);
  assert.equal(reg.reviewedAt, undefined);
  assertErr(await api('POST', '/api/activities/' + act.id + '/register', { token: tokens.student, body: { phone: '13800138000' } }), 409, '你已报名该活动，请勿重复提交');

  const act2 = await createPublished({ capacity: 5, auditRequired: false });
  assertErr(await api('POST', '/api/activities/' + act2.id + '/register', { token: tokens.student, body: { phone: '12345' } }), 400, '手机号格式不正确，请输入 11 位大陆手机号');
  assertErr(await api('POST', '/api/activities/' + act2.id + '/register', { token: tokens.student, body: { phone: '12800138000' } }), 400, '手机号格式不正确，请输入 11 位大陆手机号');
  const longRemark = '長'.repeat(260);
  const ok2 = await api('POST', '/api/activities/' + act2.id + '/register', { token: tokens.student, body: { phone: '13912345678', remark: longRemark } });
  assertOk(ok2);
  assert.equal(ok2.data.status, 'approved'); // 无需审核直接通过
  assert.equal(ok2.data.checkedIn, false);
  assert.equal(ok2.data.reviewedAt, ok2.data.createdAt);
  assert.equal(ok2.data.phone, '13912345678');
  assert.equal(ok2.data.remark.length, 200);
  assert.ok(ok2.data.id !== reg.id);
  assert.ok(ok2.data.checkinCode !== reg.checkinCode);

  // 无效角色 / 状态
  assertErr(await api('POST', '/api/activities/' + act2.id + '/register', { token: tokens.organizer, body: {} }), 403, '仅学生账号可以报名活动');
  assertErr(await api('POST', '/api/activities/' + act2.id + '/register', { token: tokens.admin, body: {} }), 403, '仅学生账号可以报名活动');
  assertErr(await api('POST', '/api/activities/' + act2.id + '/register', { body: {} }), 401, '请先登录');
  assertErr(await api('POST', '/api/activities/act_missing/register', { token: tokens.student, body: {} }), 404, '活动不存在或已被删除');
  assertErr(await api('POST', '/api/activities/act_renew_plan/register', { token: tokens.student, body: {} }), 409, '活动尚未发布，暂不可报名');
  assertErr(await api('POST', '/api/activities/act_winter_market/register', { token: tokens.student, body: {} }), 409, '活动尚未发布，暂不可报名');
  assertErr(await api('POST', '/api/activities/act_night_run/register', { token: tokens.student, body: {} }), 409, '活动已下线，暂不可报名');
});

test('12 名额：pending 占位、满额拒绝、取消释放后可重新报名', async () => {
  const act = await createPublished({ capacity: 2, auditRequired: true });
  const peerA = mint('stu_p000');
  const peerB = mint('stu_p001');
  const rA = await api('POST', '/api/activities/' + act.id + '/register', { token: tokens.student, body: {} });
  assertOk(rA);
  assert.equal(rA.data.status, 'pending');
  const rB = await api('POST', '/api/activities/' + act.id + '/register', { token: peerA, body: {} });
  assertOk(rB);
  assert.equal(rB.data.userId, 'stu_p000');
  // pending 占名额：第三人满额
  assertErr(await api('POST', '/api/activities/' + act.id + '/register', { token: peerB, body: {} }), 409, '名额已满，可以看看其他活动');
  let stats = await api('GET', '/api/activities/' + act.id + '/stats', { token: tokens.organizer });
  assertOk(stats);
  assert.deepEqual(stats.data, { capacity: 2, approved: 0, pending: 2, rejected: 0, cancelled: 0, checkedIn: 0, totalValid: 2, checkinRate: 0, fillRate: 1 });

  // 学生取消，释放名额；可重新报名且生成新记录
  const cancelled = await api('POST', '/api/registrations/' + rA.data.id + '/cancel', { token: tokens.student, body: {} });
  assertOk(cancelled);
  assert.equal(cancelled.data.status, 'cancelled');
  assert.ok(cancelled.data.cancelledAt);
  stats = await api('GET', '/api/activities/' + act.id + '/stats', { token: tokens.organizer });
  assert.equal(stats.data.pending, 1);
  assert.equal(stats.data.totalValid, 1);
  assert.equal(stats.data.fillRate, 0.5);
  const rC = await api('POST', '/api/activities/' + act.id + '/register', { token: tokens.student, body: {} });
  assertOk(rC);
  assert.equal(rC.data.status, 'pending');
  assert.notEqual(rC.data.id, rA.data.id);
  stats = await api('GET', '/api/activities/' + act.id + '/stats', { token: tokens.organizer });
  assert.equal(stats.data.pending, 2);
  assert.equal(stats.data.fillRate, 1);
  // 满员种子活动：无需审核的读书会 30/30
  assertErr(await api('POST', '/api/activities/act_reading_night/register', { token: tokens.student, body: {} }), 409, '名额已满，可以看看其他活动');
});

test('13 报名时间窗口：已结束 / 已截止 / 已开始 分别给出前端一致的中文提示', async () => {
  assertErr(await api('POST', '/api/activities/act_folk_concert/register', { token: tokens.student, body: {} }), 409, '活动已结束，无法报名');
  assertErr(await api('POST', '/api/activities/act_challenge_cup/register', { token: tokens.student, body: {} }), 409, '报名已截止，下次要早一点哦');

  const act = await createPublished({ capacity: 5, auditRequired: false });
  // 已开始且已过报名截止
  run('UPDATE activities SET start_time = ?, registration_deadline = ?, end_time = ? WHERE id = ?', isoPlus(-HOUR), isoPlus(-30 * 60 * 1000), isoPlus(HOUR), act.id);
  assertErr(await api('POST', '/api/activities/' + act.id + '/register', { token: tokens.student, body: {} }), 409, '活动已开始，无法报名');
  // 报名截止仍在未来但活动已开始
  run('UPDATE activities SET start_time = ?, registration_deadline = ?, end_time = ? WHERE id = ?', isoPlus(-30 * 60 * 1000), isoPlus(HOUR), isoPlus(2 * HOUR), act.id);
  assertErr(await api('POST', '/api/activities/' + act.id + '/register', { token: tokens.student, body: {} }), 409, '活动已开始，无法报名');
  // 已结束（即使截止时间仍在未来，isEnded 优先）
  run('UPDATE activities SET start_time = ?, registration_deadline = ?, end_time = ? WHERE id = ?', isoPlus(-2 * HOUR), isoPlus(HOUR), isoPlus(-10 * 60 * 1000), act.id);
  assertErr(await api('POST', '/api/activities/' + act.id + '/register', { token: tokens.student, body: {} }), 409, '活动已结束，无法报名');
  // 恢复正常时间后可以报名
  run('UPDATE activities SET start_time = ?, registration_deadline = ?, end_time = ? WHERE id = ?', isoPlus(2 * DAY), isoPlus(DAY), isoPlus(3 * DAY), act.id);
  const ok = await api('POST', '/api/activities/' + act.id + '/register', { token: tokens.student, body: {} });
  assertOk(ok);
  assert.equal(ok.data.status, 'approved');
});

test('14 取消报名：仅本人、pending/approved 且截止前可取消；已签到/已驳回/已截止不可取消', async () => {
  const boot = await api('GET', '/api/bootstrap', { token: tokens.student });
  const pending = boot.data.registrations.find((r) => r.status === 'pending');
  assert.equal(pending.activityId, 'act_volunteer_teach');
  const cancelled = await api('POST', '/api/registrations/' + pending.id + '/cancel', { token: tokens.student, body: {} });
  assertOk(cancelled);
  assert.equal(cancelled.data.status, 'cancelled');
  assert.equal(cancelled.data.checkedIn, false);
  assert.ok(cancelled.data.cancelledAt);
  assertErr(await api('POST', '/api/registrations/' + pending.id + '/cancel', { token: tokens.student, body: {} }), 409, '报名已取消，无需重复操作');
  // 名额释放：volunteer 原 pending 3、totalValid 21 → 2 / 20
  const volStats = await api('GET', '/api/activities/act_volunteer_teach/stats', { token: tokens.admin });
  assertOk(volStats);
  assert.equal(volStats.data.pending, 2);
  assert.equal(volStats.data.approved, 18);
  assert.equal(volStats.data.totalValid, 20);
  assert.equal(volStats.data.fillRate, 0.833);

  const checked = boot.data.registrations.find((r) => r.status === 'checked_in');
  assertErr(await api('POST', '/api/registrations/' + checked.id + '/cancel', { token: tokens.student, body: {} }), 409, '已签到的报名无法取消');
  assertErr(await api('POST', '/api/registrations/reg_missing/cancel', { token: tokens.student, body: {} }), 404, '报名记录不存在或已被删除');

  // 他人报名不可取消
  const allVol = await api('GET', '/api/registrations?activityId=act_volunteer_teach&status=pending', { token: tokens.admin });
  assertOk(allVol);
  assert.equal(allVol.data.length, 2);
  assertErr(await api('POST', '/api/registrations/' + allVol.data[0].id + '/cancel', { token: tokens.student, body: {} }), 403, '无权取消他人的报名');
  // 非学生角色不能调用学生取消接口
  assertErr(await api('POST', '/api/registrations/' + allVol.data[0].id + '/cancel', { token: tokens.organizer, body: {} }), 403, '仅学生账号可以取消报名');

  // 已驳回不可取消：新建活动报名 → 组织者驳回 → 学生取消
  const rejAct = await createPublished({ capacity: 3, auditRequired: true });
  const reg = await api('POST', '/api/activities/' + rejAct.id + '/register', { token: tokens.student, body: {} });
  assertOk(reg);
  const rejected = await api('POST', '/api/registrations/' + reg.data.id + '/review', { token: tokens.organizer, body: { decision: 'reject', reason: '测试驳回：请补全信息' } });
  assertOk(rejected);
  assert.equal(rejected.data.status, 'rejected');
  assertErr(await api('POST', '/api/registrations/' + reg.data.id + '/cancel', { token: tokens.student, body: {} }), 409, '报名已被驳回，无需取消');

  // 报名截止后不可取消（当前为 approved 未签到）
  const late = await createPublished({ capacity: 3, auditRequired: false });
  const reg2 = await api('POST', '/api/activities/' + late.id + '/register', { token: tokens.student, body: {} });
  assertOk(reg2);
  assert.equal(reg2.data.status, 'approved');
  run('UPDATE activities SET registration_deadline = ? WHERE id = ?', isoPlus(-60 * 1000), late.id);
  assertErr(await api('POST', '/api/registrations/' + reg2.data.id + '/cancel', { token: tokens.student, body: {} }), 409, '报名已截止，无法取消报名，请及时联系组织者');
});

test('15 取消 / 驳回后可重新报名，新记录重新生成 id 与签到码', async () => {
  const act = await createPublished({ capacity: 3, auditRequired: true });
  const url = '/api/activities/' + act.id + '/register';
  const r1 = await api('POST', url, { token: tokens.student, body: {} });
  assertOk(r1);
  assertOk(await api('POST', '/api/registrations/' + r1.data.id + '/cancel', { token: tokens.student, body: {} }));
  const r2 = await api('POST', url, { token: tokens.student, body: {} });
  assertOk(r2);
  assert.notEqual(r2.data.id, r1.data.id);
  assert.equal(r2.data.status, 'pending');
  const rejected = await api('POST', '/api/registrations/' + r2.data.id + '/review', { token: tokens.organizer, body: { decision: 'reject', reason: '资料不完整' } });
  assertOk(rejected);
  assert.equal(rejected.data.status, 'rejected');
  assert.equal(rejected.data.reviewReason, '资料不完整');
  assert.equal(rejected.data.reviewedBy, 'org_001');
  const r3 = await api('POST', url, { token: tokens.student, body: {} });
  assertOk(r3);
  assert.notEqual(r3.data.id, r2.data.id);
  assert.equal(r3.data.status, 'pending');
  const stats = await api('GET', '/api/activities/' + act.id + '/stats', { token: tokens.organizer });
  assert.deepEqual(stats.data, { capacity: 3, approved: 0, pending: 1, rejected: 1, cancelled: 1, checkedIn: 0, totalValid: 1, checkinRate: 0, fillRate: 0.333 });
  const mine = await api('GET', '/api/registrations/my', { token: tokens.student });
  const forAct = mine.data.filter((r) => r.activityId === act.id);
  assert.equal(forAct.length, 3);
  assert.equal(new Set(forAct.map((r) => r.id)).size, 3);
  assert.equal(new Set(forAct.map((r) => r.checkinCode)).size, 3);
});

// ---------------------------------------------------------------------------- 报名审核
test('16 报名审核：仅 pending，approve / reject 原因与字段，owner/admin 权限', async () => {
  const pendingList = await api('GET', '/api/registrations?activityId=act_singer_final&status=pending', { token: tokens.organizer });
  assertOk(pendingList);
  assert.equal(pendingList.data.length, 5);
  const [r1, r2, r3] = pendingList.data;

  const approved = await api('POST', '/api/registrations/' + r1.id + '/review', { token: tokens.organizer, body: { decision: 'approve' } });
  assertOk(approved);
  assert.equal(approved.data.status, 'approved');
  assert.equal(approved.data.reviewedBy, 'org_001');
  assert.ok(approved.data.reviewedAt);
  assert.equal(approved.data.reviewReason, undefined);
  assert.equal(approved.data.checkedIn, false);
  assertErr(await api('POST', '/api/registrations/' + r1.id + '/review', { token: tokens.organizer, body: { decision: 'approve' } }), 409, '仅待审核的报名可以审核');

  assertErr(await api('POST', '/api/registrations/' + r2.id + '/review', { token: tokens.organizer, body: { decision: 'reject' } }), 400, '驳回报名时必须填写原因');
  assertErr(await api('POST', '/api/registrations/' + r2.id + '/review', { token: tokens.organizer, body: { decision: 'reject', reason: '   ' } }), 400, '驳回报名时必须填写原因');
  const rejected = await api('POST', '/api/registrations/' + r2.id + '/review', { token: tokens.organizer, body: { decision: 'reject', reason: '报名信息与学籍不一致' } });
  assertOk(rejected);
  assert.equal(rejected.data.status, 'rejected');
  assert.equal(rejected.data.reviewReason, '报名信息与学籍不一致');
  assert.equal(rejected.data.reviewedBy, 'org_001');
  assert.ok(rejected.data.reviewedAt);
  assertErr(await api('POST', '/api/registrations/' + r2.id + '/review', { token: tokens.organizer, body: { decision: 'approve' } }), 409, '仅待审核的报名可以审核');

  assertErr(await api('POST', '/api/registrations/' + r3.id + '/review', { token: tokens.organizer, body: { decision: 'maybe' } }), 400, '无效的审核决定');
  // 审核不改变占位：approved + pending 仍 78
  const stats = await api('GET', '/api/activities/act_singer_final/stats', { token: tokens.organizer });
  assert.equal(stats.data.approved, 74);
  assert.equal(stats.data.pending, 3);
  assert.equal(stats.data.rejected, 3);
  assert.equal(stats.data.totalValid, 77); // r2 被驳回释放 1 个名额（原 78 - 1）

  // 权限
  assertErr(await api('POST', '/api/registrations/' + r3.id + '/review', { token: tokens.student, body: { decision: 'approve' } }), 403, '仅活动组织者或管理员可以审核报名');
  assertErr(await api('POST', '/api/registrations/reg_missing/review', { token: tokens.organizer, body: { decision: 'approve' } }), 404, '报名记录不存在');

  const challengePending = await api('GET', '/api/registrations?activityId=act_challenge_cup&status=pending', { token: tokens.admin });
  assertOk(challengePending);
  assert.equal(challengePending.data.length, 7);
  const target = challengePending.data[0];
  // org_002 不是挑战杯（org_004）的组织者，越权审核被拒且状态不变
  assertErr(await api('POST', '/api/registrations/' + target.id + '/review', { token: mint('org_002', 'organizer'), body: { decision: 'approve' } }), 403, '无权审核该活动的报名');
  // 管理员可审核任意活动报名
  const adminReview = await api('POST', '/api/registrations/' + target.id + '/review', { token: tokens.admin, body: { decision: 'approve' } });
  assertOk(adminReview);
  assert.equal(adminReview.data.status, 'approved');
  assert.equal(adminReview.data.reviewedBy, 'admin_001');
});

test('17 批量审核 batch-review：部分成功汇总、全成功、预校验与越权逐条失败', async () => {
  const pending = await api('GET', '/api/registrations?activityId=act_singer_final&status=pending', { token: tokens.organizer });
  const ids = pending.data.map((r) => r.id);
  assert.equal(ids.length, 5);

  // 非法预校验：直接 400，不修改任何记录
  assertErr(await api('POST', '/api/registrations/batch-review', { token: tokens.organizer, body: { ids: [], decision: 'approve' } }), 400, '请选择要审核的报名');
  assertErr(await api('POST', '/api/registrations/batch-review', { token: tokens.organizer, body: { decision: 'approve' } }), 400, '请选择要审核的报名');
  assertErr(await api('POST', '/api/registrations/batch-review', { token: tokens.organizer, body: { ids, decision: 'unknown' } }), 400, '无效的审核决定');
  assertErr(await api('POST', '/api/registrations/batch-review', { token: tokens.organizer, body: { ids, decision: 'reject' } }), 400, '驳回报名时必须填写原因');
  assertErr(await api('POST', '/api/registrations/batch-review', { token: tokens.student, body: { ids, decision: 'approve' } }), 403, '仅活动组织者或管理员可以审核报名');
  assertErr(await api('POST', '/api/registrations/batch-review', { body: { ids, decision: 'approve' } }), 401, '请先登录');
  const stillPending = await api('GET', '/api/registrations?activityId=act_singer_final&status=pending', { token: tokens.organizer });
  assert.equal(stillPending.data.length, 5);

  // 部分成功：2 个有效 + 2 个失败
  const partial = await api('POST', '/api/registrations/batch-review', { token: tokens.organizer, body: { ids: [ids[0], ids[1], 'reg_missing', 'reg_also_missing'], decision: 'approve' } });
  assertOk(partial);
  assert.equal(partial.data.ok, false);
  assert.equal(partial.data.successCount, 2);
  assert.equal(partial.data.failed.length, 2);
  assert.deepEqual(partial.data.failed.map((f) => f.id), ['reg_missing', 'reg_also_missing']);
  assert.equal(partial.data.failed[0].message, '报名记录不存在');
  assert.equal(partial.data.results.length, 4);
  assert.equal(partial.data.results[0].ok, true);
  assert.equal(partial.data.results[0].registration.status, 'approved');
  assert.equal(partial.data.results[2].ok, false);
  assert.equal(partial.data.results[2].message, '报名记录不存在');
  assert.equal(partial.data.message, '已通过 2 条，另有 2 条失败：报名记录不存在');

  // 全成功：驳回剩余 3 条必须带原因，逐条写入 reviewReason
  const rejectAll = await api('POST', '/api/registrations/batch-review', { token: tokens.organizer, body: { ids: [ids[2], ids[3], ids[4]], decision: 'reject', reason: '批量测试：不符合报名条件' } });
  assertOk(rejectAll);
  assert.equal(rejectAll.data.ok, true);
  assert.equal(rejectAll.data.successCount, 3);
  assert.equal(rejectAll.data.failed.length, 0);
  assert.equal(rejectAll.data.message, '已驳回 3 条报名');
  assert.ok(rejectAll.data.results.every((r) => r.ok && r.registration.status === 'rejected' && r.registration.reviewReason === '批量测试：不符合报名条件' && r.registration.reviewedBy === 'org_001'));
  // 重复提交同一批：已非 pending → 逐条失败，ok=false，HTTP 200
  const repeat = await api('POST', '/api/registrations/batch-review', { token: tokens.organizer, body: { ids: [ids[2]], decision: 'approve' } });
  assertOk(repeat);
  assert.equal(repeat.data.ok, false);
  assert.equal(repeat.data.successCount, 0);
  assert.equal(repeat.data.failed[0].message, '仅待审核的报名可以审核');
  assert.equal(repeat.data.message, '操作失败：仅待审核的报名可以审核');
  assert.equal(repeat.data.results[0].ok, false);

  // 越权批量：org_002 审核挑战杯（org_004）的 pending 报名 → 每条失败但整体 HTTP 200，记录不被修改
  const challengePending = await api('GET', '/api/registrations?activityId=act_challenge_cup&status=pending', { token: tokens.admin });
  const otherIds = challengePending.data.slice(0, 2).map((r) => r.id);
  const forbiddenBatch = await api('POST', '/api/registrations/batch-review', { token: mint('org_002', 'organizer'), body: { ids: otherIds, decision: 'approve' } });
  assertOk(forbiddenBatch);
  assert.equal(forbiddenBatch.data.ok, false);
  assert.equal(forbiddenBatch.data.successCount, 0);
  assert.equal(forbiddenBatch.data.failed.length, 2);
  assert.ok(forbiddenBatch.data.failed.every((f) => f.message === '无权审核该活动的报名'));
  assert.equal(forbiddenBatch.data.message, '操作失败：无权审核该活动的报名');
  const after = await api('GET', '/api/registrations?activityId=act_challenge_cup&status=pending', { token: tokens.admin });
  assert.equal(after.data.length, 7);
});

// ---------------------------------------------------------------------------- 签到
test('18 签到：错误码 400、正确码成功、重复签到 409、人工核销与撤销签到', async () => {
  const act = await createPublished({ capacity: 3, auditRequired: false });
  const reg = await api('POST', '/api/activities/' + act.id + '/register', { token: tokens.student, body: {} });
  assertOk(reg);
  const id = reg.data.id;
  const code = reg.data.checkinCode;
  const wrongCode = code === '123456' ? '654321' : '123456';
  const wrong = await api('POST', '/api/registrations/' + id + '/checkin', { token: tokens.organizer, body: { code: wrongCode } });
  assertErr(wrong, 400, '签到码不正确，请核对后重试');
  let mine = await api('GET', '/api/registrations/my', { token: tokens.student });
  assert.equal(mine.data.find((r) => r.id === id).status, 'approved');
  assert.equal(mine.data.find((r) => r.id === id).checkedIn, false);

  // 正确签到码（字符串精确匹配）
  const ok = await api('POST', '/api/registrations/' + id + '/checkin', { token: tokens.organizer, body: { code } });
  assertOk(ok);
  assert.equal(ok.data.status, 'checked_in');
  assert.equal(ok.data.checkedIn, true);
  assert.equal(typeof ok.data.checkedIn, 'boolean');
  assert.ok(ok.data.checkedInAt);
  assert.equal(ok.data.checkedInBy, 'org_001');
  assert.equal(ok.data.reviewedBy, undefined);
  let stats = await api('GET', '/api/activities/' + act.id + '/stats', { token: tokens.organizer });
  assert.deepEqual(stats.data, { capacity: 3, approved: 1, pending: 0, rejected: 0, cancelled: 0, checkedIn: 1, totalValid: 1, checkinRate: 1, fillRate: 0.333 });

  // 重复签到
  assertErr(await api('POST', '/api/registrations/' + id + '/checkin', { token: tokens.organizer, body: { code } }), 409, '该报名已完成签到，请勿重复操作');
  assertErr(await api('POST', '/api/registrations/' + id + '/checkin', { token: tokens.organizer, body: {} }), 409, '该报名已完成签到，请勿重复操作');
  // 已签到后学生不能取消报名
  assertErr(await api('POST', '/api/registrations/' + id + '/cancel', { token: tokens.student, body: {} }), 409, '已签到的报名无法取消');

  // 撤销签到权限与状态
  assertErr(await api('POST', '/api/registrations/' + id + '/cancel-checkin', { token: tokens.student, body: {} }), 403, '仅活动组织者或管理员可以撤销签到');
  assertErr(await api('POST', '/api/registrations/' + id + '/cancel-checkin', { token: mint('org_002', 'organizer'), body: {} }), 403, '仅活动组织者或管理员可以撤销签到');
  const undone = await api('POST', '/api/registrations/' + id + '/cancel-checkin', { token: tokens.organizer, body: {} });
  assertOk(undone);
  assert.equal(undone.data.status, 'approved');
  assert.equal(undone.data.checkedIn, false);
  assert.equal(undone.data.checkedInAt, undefined);
  assert.equal(undone.data.checkedInBy, undefined);
  assertErr(await api('POST', '/api/registrations/' + id + '/cancel-checkin', { token: tokens.organizer, body: {} }), 409, '仅已签到的报名可以撤销签到');
  stats = await api('GET', '/api/activities/' + act.id + '/stats', { token: tokens.organizer });
  assert.equal(stats.data.approved, 1);
  assert.equal(stats.data.checkedIn, 0);
  assert.equal(stats.data.checkinRate, 0);

  // 不传 code → 人工核销成功；管理员可撤销他人活动的签到
  const manual = await api('POST', '/api/registrations/' + id + '/checkin', { token: tokens.organizer, body: {} });
  assertOk(manual);
  assert.equal(manual.data.status, 'checked_in');
  assert.equal(manual.data.checkedIn, true);
  assertErr(await api('POST', '/api/registrations/' + id + '/checkin', { token: mint('org_002', 'organizer'), body: {} }), 403, '仅活动组织者或管理员可以办理签到');
  assertErr(await api('POST', '/api/registrations/' + id + '/checkin', { token: tokens.student, body: {} }), 403, '仅活动组织者或管理员可以办理签到');
  const adminUndo = await api('POST', '/api/registrations/' + id + '/cancel-checkin', { token: tokens.admin, body: {} });
  assertOk(adminUndo);
  assert.equal(adminUndo.data.status, 'approved');
  assert.equal(adminUndo.data.checkedIn, false);

  // 待审核不可签到
  const auditAct = await createPublished({ capacity: 3, auditRequired: true });
  const pendingReg = await api('POST', '/api/activities/' + auditAct.id + '/register', { token: tokens.student, body: {} });
  assertOk(pendingReg);
  assert.equal(pendingReg.data.status, 'pending');
  assertErr(await api('POST', '/api/registrations/' + pendingReg.data.id + '/checkin', { token: tokens.organizer, body: {} }), 409, '该报名尚未通过审核，不能签到');
  // 已取消 / 已驳回不可签到
  const cancelReg = await api('POST', '/api/registrations/' + pendingReg.data.id + '/cancel', { token: tokens.student, body: {} });
  assertOk(cancelReg);
  assertErr(await api('POST', '/api/registrations/' + pendingReg.data.id + '/checkin', { token: tokens.organizer, body: {} }), 409, '该报名已取消，无法签到');
  const pendingReg2 = await api('POST', '/api/activities/' + auditAct.id + '/register', { token: tokens.student, body: {} });
  const rejectedReg = await api('POST', '/api/registrations/' + pendingReg2.data.id + '/review', { token: tokens.organizer, body: { decision: 'reject', reason: '名额已满，敬请谅解' } });
  assertOk(rejectedReg);
  assertErr(await api('POST', '/api/registrations/' + rejectedReg.data.id + '/checkin', { token: tokens.organizer, body: {} }), 409, '该报名已被驳回，无法签到');
  assertErr(await api('POST', '/api/registrations/reg_missing/checkin', { token: tokens.admin, body: {} }), 404, '报名记录不存在');
});

// ---------------------------------------------------------------------------- 活动流转
test('19 活动生命周期：草稿(可缺省字段)→提交→驳回→编辑→重提→通过→发布→学生可见→下线', async () => {
  const org = DEMO_USERS.organizer;
  const created = await api('POST', '/api/activities', { token: tokens.organizer, body: { title: '仅标题的草稿活动' } });
  assertOk(created);
  let act = created.data;
  assert.match(act.id, /^act_\d+_/);
  assert.equal(act.status, 'draft');
  assert.equal(act.organizerId, 'org_001');
  assert.equal(act.organizer, org.organization);
  assert.equal(act.title, '仅标题的草稿活动');
  assert.equal(act.subtitle, '');
  assert.equal(act.category, '');
  assert.equal(act.capacity, 0);
  assert.equal(act.auditRequired, false);
  assert.deepEqual(act.description, []);
  assert.deepEqual(act.highlights, []);
  assert.deepEqual(act.notices, []);
  assert.equal(act.cover.gradient, 'linear-gradient(135deg, #1E3A8A 0%, #2F6BFF 55%, #5EA8FF 100%)');
  assert.equal(act.cover.pattern, 'glow');
  assert.equal(act.views, 0);
  assert.match(act.createdAt, /\+08:00$/);
  assert.equal(act.createdAt, act.updatedAt);
  assert.equal(act.rejectReason, undefined);
  const id = act.id;

  // 草稿仅自己（和管理员）可见，不出现在学生列表与 bootstrap
  assertErr(await api('GET', '/api/activities/' + id, { token: tokens.student }), 403, '无权查看该活动');
  assertErr(await api('GET', '/api/activities/' + id), 403, '无权查看该活动');
  const mine = await api('GET', '/api/activities?mine=1', { token: tokens.organizer });
  assert.equal(mine.data.length, 9);
  assert.ok(mine.data.some((a) => a.id === id));
  const studentList = await api('GET', '/api/activities', { token: tokens.student });
  assert.ok(!studentList.data.some((a) => a.id === id));

  // 不完整草稿提交审核：校验失败（第一条：分类）
  assertErr(await api('POST', '/api/activities/' + id + '/submit', { token: tokens.organizer, body: {} }), 400, '请选择活动分类');
  assert.equal((await api('GET', '/api/activities/' + id, { token: tokens.organizer })).data.status, 'draft');

  // 编辑草稿（完整字段，不提交）→ 仍 draft
  const full = { ...basePayload({ auditRequired: false, capacity: 3 }), title: '生命周期联调活动' };
  const edited = await api('PUT', '/api/activities/' + id, { token: tokens.organizer, body: full });
  assertOk(edited);
  assert.equal(edited.data.status, 'draft');
  assert.equal(edited.data.title, '生命周期联调活动');
  assert.equal(edited.data.capacity, 3);
  assert.equal(edited.data.organizerId, 'org_001');
  assert.equal(edited.data.createdAt, act.createdAt);
  assert.ok(Date.parse(edited.data.updatedAt) >= Date.parse(act.updatedAt));

  // 保存并提交审核 → pending_review
  const submitted = await api('PUT', '/api/activities/' + id, { token: tokens.organizer, body: { ...full, submit: true } });
  assertOk(submitted);
  assert.equal(submitted.data.status, 'pending_review');
  assert.ok(submitted.data.id === id);
  // 组织者不能审核自己的活动；管理员驳回必须填原因
  assertErr(await api('POST', '/api/activities/' + id + '/review', { token: tokens.organizer, body: { decision: 'approve' } }), 403, '仅管理员可以审核活动');
  assertErr(await api('POST', '/api/activities/' + id + '/review', { token: tokens.admin, body: { decision: 'reject' } }), 400, '驳回活动时必须填写驳回原因');
  assertErr(await api('POST', '/api/activities/' + id + '/review', { token: tokens.admin, body: { decision: 'reject', reason: '  ' } }), 400, '驳回活动时必须填写驳回原因');
  const rejected = await api('POST', '/api/activities/' + id + '/review', { token: tokens.admin, body: { decision: 'reject', reason: '场地信息需要补充，请修改后重新提交。' } });
  assertOk(rejected);
  assert.equal(rejected.data.status, 'rejected');
  assert.equal(rejected.data.rejectReason, '场地信息需要补充，请修改后重新提交。');
  assert.equal(rejected.data.organizerId, 'org_001');
  // 非待审核状态不能再次审核 / 发布
  assertErr(await api('POST', '/api/activities/' + id + '/review', { token: tokens.admin, body: { decision: 'approve' } }), 409, '该活动当前不在待审核状态');
  assertErr(await api('POST', '/api/activities/' + id + '/publish', { token: tokens.organizer, body: {} }), 409, '活动已被驳回，请修改后重新提交审核');
  // 驳回后学生仍不可见
  assertErr(await api('GET', '/api/activities/' + id, { token: tokens.student }), 403, '无权查看该活动');

  // 修改被驳回活动并保存草稿：status=draft，rejectReason 清除
  const fixed = await api('PUT', '/api/activities/' + id, { token: tokens.organizer, body: { title: '生命周期联调活动（已修改）', location: '测试楼 202' } });
  assertOk(fixed);
  assert.equal(fixed.data.status, 'draft');
  assert.equal(fixed.data.title, '生命周期联调活动（已修改）');
  assert.equal(fixed.data.location, '测试楼 202');
  assert.equal(fixed.data.category, '科技'); // 未传字段保留已保存值
  assert.equal(fixed.data.rejectReason, undefined);

  // 通过 submit 端点重新提交 → 管理员通过 → approved（此时学生仍不可见，尚未发布）
  const resubmitted = await api('POST', '/api/activities/' + id + '/submit', { token: tokens.organizer, body: {} });
  assertOk(resubmitted);
  assert.equal(resubmitted.data.status, 'pending_review');
  assert.equal(resubmitted.data.rejectReason, undefined);
  const approved = await api('POST', '/api/activities/' + id + '/review', { token: tokens.admin, body: { decision: 'approve' } });
  assertOk(approved);
  assert.equal(approved.data.status, 'approved');
  assert.equal(approved.data.rejectReason, undefined);
  assert.equal(approved.data.reviewedBy, undefined); // 活动表不存 reviewedBy
  const studentBeforePublish = await api('GET', '/api/activities', { token: tokens.student });
  assert.ok(!studentBeforePublish.data.some((a) => a.id === id));

  // 发布 → published → 学生列表与 bootstrap 可见；报名成功
  const published = await api('POST', '/api/activities/' + id + '/publish', { token: tokens.organizer, body: {} });
  assertOk(published);
  assert.equal(published.data.status, 'published');
  const studentAfterPublish = await api('GET', '/api/activities', { token: tokens.student });
  assert.ok(studentAfterPublish.data.some((a) => a.id === id));
  const studentBoot = await api('GET', '/api/bootstrap', { token: tokens.student });
  assert.ok(studentBoot.data.activities.some((a) => a.id === id));
  assertOk(await api('GET', '/api/activities/' + id, { token: tokens.student }));
  const reg = await api('POST', '/api/activities/' + id + '/register', { token: tokens.student, body: {} });
  assertOk(reg);
  assert.equal(reg.data.status, 'approved');

  // 下线 → offline，返回 {activity, warning, validCount}；报名记录保留；学生列表不再可见
  const offline = await api('POST', '/api/activities/' + id + '/offline', { token: tokens.organizer, body: {} });
  assertOk(offline);
  assert.equal(offline.data.activity.status, 'offline');
  assert.equal(offline.data.validCount, 1);
  assert.equal(offline.data.warning, '活动已下线，请及时通知已报名的 1 位同学');
  assertErr(await api('POST', '/api/activities/' + id + '/offline', { token: tokens.organizer, body: {} }), 409, '仅已发布的活动可以下线');
  const studentAfterOffline = await api('GET', '/api/activities', { token: tokens.student });
  assert.ok(!studentAfterOffline.data.some((a) => a.id === id));
  assertErr(await api('GET', '/api/activities/' + id, { token: tokens.student }), 403, '无权查看该活动');
  assertOk(await api('GET', '/api/activities/' + id, { token: tokens.organizer }));
  const afterOfflineMine = await api('GET', '/api/activities?mine=1&status=offline', { token: tokens.organizer });
  assert.ok(afterOfflineMine.data.some((a) => a.id === id));
  const mineReg = await api('GET', '/api/registrations/my', { token: tokens.student });
  assert.equal(mineReg.data.find((r) => r.id === reg.data.id).status, 'approved');
});

test('20 活动提交校验逐条对照前端文案；管理员代建归属与字段归一化', async () => {
  const start = Date.now() + 3 * DAY;
  const base = basePayload({ title: '活动校验测试', startTime: new Date(start).toISOString(), endTime: new Date(start + 2 * HOUR).toISOString(), registrationDeadline: new Date(start - DAY).toISOString() });
  const badCases = [
    [{ title: 'a' }, '请填写活动标题（至少 2 个字）'],
    [{ title: '' }, '请填写活动标题（至少 2 个字）'],
    [{ category: '未知分类' }, '请选择活动分类'],
    [{ category: '' }, '请选择活动分类'],
    [{ startTime: 'not-a-date' }, '请选择有效的活动开始时间'],
    [{ startTime: '' }, '请选择有效的活动开始时间'],
    [{ endTime: 'not-a-date' }, '请选择有效的活动结束时间'],
    [{ endTime: base.startTime }, '活动结束时间需晚于开始时间'], // end == start
    [{ endTime: new Date(start - HOUR).toISOString() }, '活动结束时间需晚于开始时间'],
    [{ registrationDeadline: 'not-a-date' }, '请选择有效的报名截止时间'],
    [{ registrationDeadline: base.startTime }, '报名截止时间需早于活动开始时间'], // deadline == start
    [{ registrationDeadline: new Date(start + HOUR).toISOString() }, '报名截止时间需早于活动开始时间'],
    [{ registrationDeadline: new Date(Date.now() - HOUR).toISOString() }, '报名截止时间需晚于当前时间'],
    [{ location: '' }, '请填写活动地点'],
    [{ location: '   ' }, '请填写活动地点'],
    [{ capacity: 0 }, '活动容量需为大于 0 的整数'],
    [{ capacity: -3 }, '活动容量需为大于 0 的整数'],
    [{ capacity: 'abc' }, '活动容量需为大于 0 的整数'],
    [{ capacity: '' }, '活动容量需为大于 0 的整数']
  ];
  for (const [patch, message] of badCases) {
    const res = await api('POST', '/api/activities', { token: tokens.organizer, body: { ...base, ...patch, submit: true } });
    assertErr(res, 400, message);
  }
  // 以上都不应写入数据库
  assert.equal((await api('GET', '/api/activities?mine=1', { token: tokens.organizer })).data.length, 8);
  // 草稿允许不完整（不 submit 不做完整校验）
  const draft = await api('POST', '/api/activities', { token: tokens.organizer, body: { title: 'x', capacity: -1 } });
  assertOk(draft);
  assert.equal(draft.data.status, 'draft');
  assert.equal(draft.data.capacity, 0);
  assert.equal(draft.data.auditRequired, false);

  // 管理员代建：可指定 organizerId（必须存在），organizer 未传则取对应账号显示名
  const onBehalf = await api('POST', '/api/activities', { token: tokens.admin, body: { title: '管理员代建草稿', organizerId: 'org_002' } });
  assertOk(onBehalf);
  assert.equal(onBehalf.data.organizerId, 'org_002');
  assert.equal(onBehalf.data.organizer, '青禾读书会');
  const defaultSelf = await api('POST', '/api/activities', { token: tokens.admin, body: { title: '管理员自建草稿' } });
  assertOk(defaultSelf);
  assert.equal(defaultSelf.data.organizerId, 'admin_001');
  assert.equal(defaultSelf.data.organizer, '周老师');
  assertErr(await api('POST', '/api/activities', { token: tokens.admin, body: { title: '无效归属', organizerId: 'org_999' } }), 400, '指定的组织者账号不存在');
  // 组织者不能通过 payload 伪造 organizerId / organizer
  const orgFake = await api('POST', '/api/activities', { token: tokens.organizer, body: { title: '组织者归属测试', organizerId: 'org_002', organizer: '冒名组织' } });
  assertOk(orgFake);
  assert.equal(orgFake.data.organizerId, 'org_001');
  assert.equal(orgFake.data.organizer, DEMO_USERS.organizer.organization);

  // 字段归一化：naive 时间按 +08:00、换行文本转数组、cover 字符串、布尔字符串、数字字符串容量
  const raw = await api('POST', '/api/activities', {
    token: tokens.organizer,
    body: {
      title: '  归一化测试草稿  ', subtitle: 123, category: '社团', tag: '测试', capacity: '25',
      startTime: '2030-01-02 09:00', endTime: '2030-01-02T11:30', registrationDeadline: '2030-01-01 18:00:00',
      auditRequired: 'true', location: ' 青春广场 ', cover: 'linear-gradient(135deg, #000 0%, #fff 100%)',
      description: '第一段\n• 第二段\n- 第三段', highlights: ['  亮点 A  ', '', '亮点 B'], notices: '须知一\r\n须知二',
      contact: 12345, targetAudience: '全体学生', status: 'published', views: 999, rejectReason: '不应接受', submit: false
    }
  });
  assertOk(raw);
  assert.equal(raw.data.title, '归一化测试草稿');
  assert.equal(raw.data.subtitle, '123');
  assert.equal(raw.data.capacity, 25);
  assert.equal(raw.data.auditRequired, true);
  assert.equal(raw.data.startTime, '2030-01-02T09:00:00+08:00');
  assert.equal(raw.data.endTime, '2030-01-02T11:30:00+08:00');
  assert.equal(raw.data.registrationDeadline, '2030-01-01T18:00:00+08:00');
  assert.equal(raw.data.location, '青春广场');
  assert.equal(raw.data.cover.gradient, 'linear-gradient(135deg, #000 0%, #fff 100%)');
  assert.equal(raw.data.cover.pattern, 'glow');
  assert.deepEqual(raw.data.description, ['第一段', '第二段', '第三段']);
  assert.deepEqual(raw.data.highlights, ['亮点 A', '亮点 B']);
  assert.deepEqual(raw.data.notices, ['须知一', '须知二']);
  assert.equal(raw.data.contact, '12345');
  assert.equal(raw.data.status, 'draft'); // payload 中 status 被忽略
  assert.equal(raw.data.views, 0); // payload 中 views 被忽略
  assert.equal(raw.data.rejectReason, undefined);
});

test('21 编辑限制：仅 draft/rejected 可编辑；学生/非 owner 越权 403；管理员可编辑任意活动但不能改已发布状态', async () => {
  const editUrl = (id) => '/api/activities/' + id;
  assertErr(await api('PUT', editUrl('act_ai_lecture'), { token: tokens.organizer, body: { title: '非法编辑' } }), 409, '已发布的活动暂不可编辑，请先下线后再创建新版本');
  assertErr(await api('PUT', editUrl('act_career_talk'), { token: tokens.organizer, body: { title: '非法编辑' } }), 409, '活动正在审核中，暂不可编辑');
  assertErr(await api('PUT', editUrl('act_renew_plan'), { token: tokens.organizer, body: { title: '非法编辑' } }), 409, '活动已通过审核、等待发布，暂不可编辑');
  assertErr(await api('PUT', editUrl('act_night_run'), { token: tokens.organizer, body: { title: '非法编辑' } }), 409, '已下线的活动不支持再次编辑，可复制内容后新建活动');
  assertErr(await api('PUT', editUrl('act_ai_lecture'), { token: tokens.admin, body: { title: '管理员也不能改已发布' } }), 409, '已发布的活动暂不可编辑，请先下线后再创建新版本');
  // 文案与实际数据均未变化
  assert.equal((await api('GET', editUrl('act_ai_lecture'), { token: tokens.admin })).data.title, SEED.activities.find((a) => a.id === 'act_ai_lecture').title);

  // 草稿可由 owner 编辑；未传字段保留；views / createdAt / organizerId 不变
  const before = (await api('GET', editUrl('act_winter_market'), { token: tokens.organizer })).data;
  const editedDraft = await api('PUT', editUrl('act_winter_market'), { token: tokens.organizer, body: { title: '拾光市集 · 冬日游园会（修订）', capacity: '66' } });
  assertOk(editedDraft);
  assert.equal(editedDraft.data.status, 'draft');
  assert.equal(editedDraft.data.title, '拾光市集 · 冬日游园会（修订）');
  assert.equal(editedDraft.data.capacity, 66);
  assert.equal(editedDraft.data.location, before.location);
  assert.equal(editedDraft.data.organizerId, 'org_001');
  assert.equal(editedDraft.data.organizer, before.organizer);
  assert.equal(editedDraft.data.createdAt, before.createdAt);
  assert.equal(editedDraft.data.views, 0);
  assert.ok(Date.parse(editedDraft.data.updatedAt) >= Date.parse(before.updatedAt));

  // 被驳回活动编辑不提交 → draft，rejectReason 清除
  const editedDebate = await api('PUT', editUrl('act_debate_invite'), { token: tokens.organizer, body: { location: '大学生活动中心 · 星光剧场' } });
  assertOk(editedDebate);
  assert.equal(editedDebate.data.status, 'draft');
  assert.equal(editedDebate.data.rejectReason, undefined);
  assert.equal(editedDebate.data.title, SEED.activities.find((a) => a.id === 'act_debate_invite').title);

  // 越权与未登录
  assertErr(await api('PUT', editUrl('act_winter_market'), { token: mint('org_002', 'organizer'), body: { title: '越权修改' } }), 403, '无权编辑该活动');
  assertErr(await api('PUT', editUrl('act_winter_market'), { token: tokens.student, body: { title: '学生不能编辑' } }), 403, '仅活动组织者或管理员可以保存活动');
  assertErr(await api('PUT', editUrl('act_winter_market'), { body: { title: '游客不能编辑' } }), 401, '请先登录');
  assertErr(await api('PUT', editUrl('act_missing'), { token: tokens.organizer, body: { title: '不存在' } }), 404, '活动不存在或已被删除');
  assertErr(await api('POST', '/api/activities', { token: tokens.student, body: { title: '学生不能新建活动' } }), 403, '仅活动组织者或管理员可以保存活动');
  assertErr(await api('POST', '/api/activities', { body: { title: '游客不能新建活动' } }), 401, '请先登录');
  // 请求体不是对象
  assertErr(await api('PUT', editUrl('act_winter_market'), { token: tokens.organizer, rawBody: '[]', headers: { 'Content-Type': 'application/json' } }), 400, '请求参数格式不正确');

  // 管理员可编辑他人 draft，并可改归属
  const adminEdit = await api('PUT', editUrl('act_winter_market'), { token: tokens.admin, body: { subtitle: '管理员修订副标题', organizerId: 'org_002', organizer: '青禾读书会' } });
  assertOk(adminEdit);
  assert.equal(adminEdit.data.status, 'draft');
  assert.equal(adminEdit.data.subtitle, '管理员修订副标题');
  assert.equal(adminEdit.data.organizerId, 'org_002');
  assert.equal(adminEdit.data.organizer, '青禾读书会');
  assert.equal(adminEdit.data.title, '拾光市集 · 冬日游园会（修订）');
  // admin 指定不存在归属 → 400
  assertErr(await api('PUT', editUrl('act_winter_market'), { token: tokens.admin, body: { organizerId: 'org_999' } }), 400, '指定的组织者账号不存在');
});

test('22 活动审核与发布流转的权限和非法状态提示', async () => {
  const career = 'act_career_talk';
  // 发布 / 下线 / 提交 / 审核 的越权与状态错误
  assertErr(await api('POST', '/api/activities/' + career + '/publish', { token: tokens.organizer, body: {} }), 409, '活动尚未通过审核，暂不能发布');
  assertErr(await api('POST', '/api/activities/act_winter_market/publish', { token: tokens.organizer, body: {} }), 409, '活动还是草稿，请先提交审核');
  assertErr(await api('POST', '/api/activities/' + career + '/review', { token: tokens.student, body: { decision: 'approve' } }), 403, '仅管理员可以审核活动');
  assertErr(await api('POST', '/api/activities/' + career + '/review', { token: tokens.organizer, body: { decision: 'approve' } }), 403, '仅管理员可以审核活动');
  assertErr(await api('POST', '/api/activities/' + career + '/review', { body: { decision: 'approve' } }), 401, '请先登录');
  assertErr(await api('POST', '/api/activities/act_missing/submit', { token: tokens.admin, body: {} }), 404, '活动不存在或已被删除');
  assertErr(await api('POST', '/api/activities/' + career + '/submit', { token: tokens.organizer, body: {} }), 409, '活动已在审核中，请耐心等待');
  assertErr(await api('POST', '/api/activities/act_ai_lecture/submit', { token: tokens.organizer, body: {} }), 409, '活动已发布，无需重复提交');
  assertErr(await api('POST', '/api/activities/act_night_run/submit', { token: tokens.organizer, body: {} }), 409, '当前状态不可提交审核');

  // 管理员审核：无效 decision / 通过 → approved → 发布权限
  assertErr(await api('POST', '/api/activities/' + career + '/review', { token: tokens.admin, body: { decision: 'maybe' } }), 400, '无效的审核决定');
  const approved = await api('POST', '/api/activities/' + career + '/review', { token: tokens.admin, body: { decision: 'approve' } });
  assertOk(approved);
  assert.equal(approved.data.status, 'approved');
  assert.equal(approved.data.rejectReason, undefined);
  assertErr(await api('POST', '/api/activities/' + career + '/review', { token: tokens.admin, body: { decision: 'reject', reason: '已通过不能再驳回' } }), 409, '该活动当前不在待审核状态');
  assertErr(await api('POST', '/api/activities/' + career + '/review', { token: tokens.admin, body: { decision: 'approve' } }), 409, '该活动当前不在待审核状态');
  assertErr(await api('POST', '/api/activities/' + career + '/submit', { token: tokens.organizer, body: {} }), 409, '活动已通过审核，无需重复提交，可直接发布');

  assertErr(await api('POST', '/api/activities/' + career + '/publish', { token: tokens.student, body: {} }), 403, '仅活动组织者或管理员可以发布活动');
  assertErr(await api('POST', '/api/activities/' + career + '/publish', { body: {} }), 401, '请先登录');
  assertErr(await api('POST', '/api/activities/' + career + '/publish', { token: mint('org_002', 'organizer'), body: {} }), 403, '无权发布该活动');
  // 管理员可发布他人已通过的活动
  const published = await api('POST', '/api/activities/' + career + '/publish', { token: tokens.admin, body: {} });
  assertOk(published);
  assert.equal(published.data.status, 'published');
  assertErr(await api('POST', '/api/activities/' + career + '/publish', { token: tokens.organizer, body: {} }), 409, '活动已经发布，无需重复操作');
  // 发布后学生可见
  const sList = await api('GET', '/api/activities', { token: tokens.student });
  assert.ok(sList.data.some((a) => a.id === career));
  // 下线权限与状态
  assertErr(await api('POST', '/api/activities/' + career + '/offline', { token: tokens.student, body: {} }), 403, '仅活动组织者或管理员可以下线活动');
  assertErr(await api('POST', '/api/activities/' + career + '/offline', { token: mint('org_002', 'organizer'), body: {} }), 403, '无权下线该活动');
  assertErr(await api('POST', '/api/activities/act_winter_market/offline', { token: tokens.organizer, body: {} }), 409, '仅已发布的活动可以下线');
  const offline = await api('POST', '/api/activities/' + career + '/offline', { token: tokens.organizer, body: {} });
  assertOk(offline);
  assert.equal(offline.data.activity.status, 'offline');
  assert.equal(offline.data.validCount, 0);
  assert.equal(offline.data.warning, undefined);
  assert.equal(Object.prototype.hasOwnProperty.call(offline.data, 'warning'), false);

  // 新建活动直接 submit=true 且无效 → 400；合法 → pending_review
  assertErr(await api('POST', '/api/activities', { token: tokens.organizer, body: { ...basePayload(), location: '', submit: true } }), 400, '请填写活动地点');
  const created = await api('POST', '/api/activities', { token: tokens.organizer, body: { ...basePayload({ auditRequired: true }), submit: true } });
  assertOk(created);
  assert.equal(created.data.status, 'pending_review');
  assert.equal(created.data.auditRequired, true);
  assertErr(await api('POST', '/api/activities/' + created.data.id + '/review', { token: tokens.admin, body: { decision: 'invalid' } }), 400, '无效的审核决定');
  assertErr(await api('POST', '/api/activities/' + created.data.id + '/review', { token: tokens.admin, body: { decision: 'reject', reason: '' } }), 400, '驳回活动时必须填写驳回原因');
  // 非 owner 的组织者不能审核 / 提交 / 发布他人活动
  assertErr(await api('PUT', '/api/activities/' + created.data.id, { token: mint('org_002', 'organizer'), body: { title: '越权' } }), 403, '无权编辑该活动');
  assertErr(await api('POST', '/api/activities/' + created.data.id + '/submit', { token: mint('org_002', 'organizer'), body: {} }), 403, '无权提交该活动');
  assertErr(await api('POST', '/api/activities/' + created.data.id + '/review', { token: tokens.organizer, body: { decision: 'approve' } }), 403, '仅管理员可以审核活动');
});

// ---------------------------------------------------------------------------- 删除
test('23 删除活动：pending_review 禁止、越权 403、级联清理报名/收藏并返回 warning', async () => {
  assertErr(await api('DELETE', '/api/activities/act_career_talk', { token: tokens.organizer }), 409, '活动正在审核中，暂不可删除，请等待审核结果');
  assertErr(await api('DELETE', '/api/activities/act_winter_market', { token: mint('org_002', 'organizer') }), 403, '无权删除该活动');
  assertErr(await api('DELETE', '/api/activities/act_winter_market', { token: tokens.student }), 403, '仅活动组织者或管理员可以删除活动');
  assertErr(await api('DELETE', '/api/activities/act_winter_market'), 401, '请先登录');
  assertErr(await api('DELETE', '/api/activities/act_missing', { token: tokens.admin }), 404, '活动不存在或已被删除');
  assertErr(await api('DELETE', '/api/activities/act_night_run', { token: mint('org_002', 'organizer') }), 403, '无权删除该活动');

  // 删除无报名草稿：无 warning 字段
  const draftDel = await api('DELETE', '/api/activities/act_winter_market', { token: tokens.organizer });
  assertOk(draftDel);
  assert.deepEqual(draftDel.data, { deleted: true, id: 'act_winter_market', validCount: 0, removedRegistrations: 0 });
  assertErr(await api('GET', '/api/activities/act_winter_market', { token: tokens.organizer }), 404, '活动不存在或已被删除');
  assert.ok(!(await api('GET', '/api/activities?mine=1', { token: tokens.organizer })).data.some((a) => a.id === 'act_winter_market'));

  // 删除有有效报名的 published 活动：返回 warning；关联报名与收藏全部清理；学生 bootstrap 同步
  const delAi = await api('DELETE', '/api/activities/act_ai_lecture', { token: tokens.organizer });
  assertOk(delAi);
  assert.equal(delAi.data.deleted, true);
  assert.equal(delAi.data.id, 'act_ai_lecture');
  assert.equal(delAi.data.validCount, 86);
  assert.equal(delAi.data.removedRegistrations, 86);
  assert.match(delAi.data.warning, /86/);
  assert.equal(delAi.data.activity, undefined);
  let boot = await api('GET', '/api/bootstrap', { token: tokens.student });
  assert.ok(!boot.data.activities.some((a) => a.id === 'act_ai_lecture'));
  assert.ok(!boot.data.registrations.some((r) => r.activityId === 'act_ai_lecture'));
  assert.equal(boot.data.registrations.length, 3);
  let ownerBoot = await api('GET', '/api/bootstrap', { token: tokens.organizer });
  assert.ok(!ownerBoot.data.activities.some((a) => a.id === 'act_ai_lecture'));
  assert.ok(!ownerBoot.data.registrations.some((r) => r.activityId === 'act_ai_lecture'));
  assert.equal(ownerBoot.data.registrations.length, 204); // 290 - 86
  assertErr(await api('GET', '/api/activities/act_ai_lecture/stats', { token: tokens.admin }), 404, '活动不存在或已被删除');
  assertErr(await api('GET', '/api/activities/act_ai_lecture'), 404, '活动不存在或已被删除');
  assert.equal(Number(get("SELECT COUNT(*) AS c FROM registrations WHERE activity_id = 'act_ai_lecture'").c), 0);
  assert.equal(Number(get("SELECT COUNT(*) AS c FROM favorites WHERE activity_id = 'act_ai_lecture'").c), 0);

  // 管理员可删除他人已发布活动；收藏表随之清理
  assertErr(await api('DELETE', '/api/activities/act_photography_exhibit', { token: tokens.organizer }), 403, '无权删除该活动');
  const delPhoto = await api('DELETE', '/api/activities/act_photography_exhibit', { token: tokens.admin });
  assertOk(delPhoto);
  assert.equal(delPhoto.data.deleted, true);
  assert.equal(delPhoto.data.validCount, 38);
  assert.equal(delPhoto.data.removedRegistrations, 38);
  assert.match(delPhoto.data.warning, /38 位有效报名/);
  boot = await api('GET', '/api/bootstrap', { token: tokens.student });
  assert.ok(!boot.data.favorites.includes('act_photography_exhibit'));
  assert.deepEqual(boot.data.favorites, ['act_singer_final', 'act_reading_night']);
  assert.ok(!boot.data.activities.some((a) => a.id === 'act_photography_exhibit'));
  assert.equal(Number(get("SELECT COUNT(*) AS c FROM favorites WHERE activity_id = 'act_photography_exhibit'").c), 0);

  // 已下线活动：removedRegistrations 包含 cancelled 历史记录，validCount 只计有效占位
  const delRun = await api('DELETE', '/api/activities/act_night_run', { token: tokens.organizer });
  assertOk(delRun);
  assert.equal(delRun.data.validCount, 64);
  assert.equal(delRun.data.removedRegistrations, 67);
  assert.match(delRun.data.warning, /64/);
  // 已通过待发布活动可删除
  const delRenew = await api('DELETE', '/api/activities/act_renew_plan', { token: tokens.organizer });
  assertOk(delRenew);
  assert.equal(delRenew.data.validCount, 0);
  assert.equal(delRenew.data.removedRegistrations, 0);
  // 管理员也可删除 pending_review? 不允许（所有角色一致）
  assertErr(await api('DELETE', '/api/activities/act_career_talk', { token: tokens.admin }), 409, '活动正在审核中，暂不可删除，请等待审核结果');
});

// ---------------------------------------------------------------------------- 列表查询 / 统计 / 重置
test('24 报名列表：/my 倒序，组织者仅自己活动，admin 全部，状态与关键字筛选', async () => {
  const my = await api('GET', '/api/registrations/my', { token: tokens.student });
  assertOk(my);
  assert.equal(my.data.length, 4);
  assert.ok(my.data.every((r) => r.userId === 'stu_001'));
  for (let i = 1; i < my.data.length; i += 1) {
    assert.ok(new Date(my.data[i - 1].createdAt).getTime() >= new Date(my.data[i].createdAt).getTime(), 'my registrations sorted desc by createdAt');
  }
  assert.equal(my.data[0].activityId, 'act_volunteer_teach'); // 最近创建的 pending 记录
  assertErr(await api('GET', '/api/registrations/my', { token: tokens.organizer }), 403, '仅学生账号可以查看自己的报名');
  assertErr(await api('GET', '/api/registrations/my', { token: tokens.admin }), 403, '仅学生账号可以查看自己的报名');
  assertErr(await api('GET', '/api/registrations/my'), 401, '请先登录');

  assertErr(await api('GET', '/api/registrations', { token: tokens.student }), 403, '仅活动组织者或管理员可以查看报名');
  assertErr(await api('GET', '/api/registrations'), 401, '请先登录');
  assertErr(await api('GET', '/api/registrations?activityId=act_photography_exhibit', { token: tokens.organizer }), 403, '无权查看该活动的报名');
  assertErr(await api('GET', '/api/registrations?activityId=act_missing', { token: tokens.admin }), 404, '活动不存在或已被删除');

  const orgAll = await api('GET', '/api/registrations', { token: tokens.organizer });
  assertOk(orgAll);
  assert.equal(orgAll.data.length, 290);
  const ownIds = new Set(SEED.activities.filter((a) => a.organizerId === 'org_001').map((a) => a.id));
  assert.ok(orgAll.data.every((r) => ownIds.has(r.activityId)));
  assert.ok(!orgAll.data.some((r) => r.activityId === 'act_photography_exhibit'));
  assert.ok(!orgAll.data.some((r) => r.activityId === 'act_open_hackathon'));

  const pending = await api('GET', '/api/registrations?status=pending', { token: tokens.organizer });
  assertOk(pending);
  assert.equal(pending.data.length, 5);
  assert.ok(pending.data.every((r) => r.status === 'pending' && r.activityId === 'act_singer_final'));
  const approved = await api('GET', '/api/registrations?status=approved', { token: tokens.organizer });
  assert.ok(approved.data.length > 0);
  assert.ok(approved.data.every((r) => r.status === 'approved'));
  assert.equal(approved.data.length, SEED.registrations.filter((r) => ownIds.has(r.activityId) && r.status === 'approved').length);
  const kw = await api('GET', '/api/registrations?keyword=' + encodeURIComponent('林知夏'), { token: tokens.organizer });
  assertOk(kw);
  assert.equal(kw.data.length, 2); // AI 讲座、民谣音乐会（志愿支教不在 org_001 名下）
  assert.ok(kw.data.every((r) => r.name === '林知夏'));
  const kwSid = await api('GET', '/api/registrations?keyword=2026010218', { token: tokens.organizer });
  assert.equal(kwSid.data.length, 2);
  const kwWild = await api('GET', '/api/registrations?keyword=' + encodeURIComponent('%'), { token: tokens.organizer });
  assert.equal(kwWild.data.length, 0);
  assertErr(await api('GET', '/api/registrations?status=unknown', { token: tokens.organizer }), 400, '无效的报名状态');

  const photoAsAdmin = await api('GET', '/api/registrations?activityId=act_photography_exhibit', { token: tokens.admin });
  assertOk(photoAsAdmin);
  assert.equal(photoAsAdmin.data.length, 38);
  assert.ok(photoAsAdmin.data.every((r) => r.activityId === 'act_photography_exhibit' && r.status === 'approved'));
  const hackPending = await api('GET', '/api/registrations?activityId=act_open_hackathon&status=pending', { token: tokens.admin });
  assertOk(hackPending);
  assert.equal(hackPending.data.length, 8);
  assert.ok(hackPending.data.every((r) => r.activityId === 'act_open_hackathon' && r.status === 'pending'));
  const adminAll = await api('GET', '/api/registrations', { token: tokens.admin });
  assertOk(adminAll);
  assert.equal(adminAll.data.length, 544);
  // createdAt 升序
  for (let i = 1; i < pending.data.length; i += 1) {
    assert.ok(new Date(pending.data[i - 1].createdAt).getTime() <= new Date(pending.data[i].createdAt).getTime());
  }
});

test('25 统计概览 overview：组织者自己的、管理员的、organizerId 过滤，均与前端 computeOverview 一致', async () => {
  const ownActs = SEED.activities.filter((a) => a.organizerId === 'org_001');
  const ownIds = new Set(ownActs.map((a) => a.id));
  const ownRegs = SEED.registrations.filter((r) => ownIds.has(r.activityId));
  const expectedOrg = computeOverview(ownActs, ownRegs);
  const expectedAdmin = computeOverview(SEED.activities, SEED.registrations);
  assert.equal(expectedOrg.activityCount, 8);
  assert.equal(expectedAdmin.activityCount, 14);
  assert.ok(expectedAdmin.totalRegistrations === 544 && expectedAdmin.totalCheckedIn === 44);

  const orgOverview = await api('GET', '/api/stats/overview', { token: tokens.organizer });
  assertOk(orgOverview);
  assert.deepEqual(orgOverview.data, expectedOrg);
  const alias = await api('GET', '/api/organizer/overview', { token: tokens.organizer });
  assertOk(alias);
  assert.deepEqual(alias.data, expectedOrg);
  const orgSelfParam = await api('GET', '/api/stats/overview?organizerId=org_001', { token: tokens.organizer });
  assertOk(orgSelfParam);
  assert.deepEqual(orgSelfParam.data, expectedOrg);
  assertErr(await api('GET', '/api/stats/overview?organizerId=org_002', { token: tokens.organizer }), 403, '无权查看其他组织者的数据统计');

  const adminOverview = await api('GET', '/api/stats/overview', { token: tokens.admin });
  assertOk(adminOverview);
  assert.deepEqual(adminOverview.data, expectedAdmin);
  const adminAlias = await api('GET', '/api/organizer/overview', { token: tokens.admin });
  assert.deepEqual(adminAlias.data, expectedAdmin);
  const adminOrg = await api('GET', '/api/organizer/overview?organizerId=org_001', { token: tokens.admin });
  assertOk(adminOrg);
  assert.deepEqual(adminOrg.data, expectedOrg);
  const adminOther = await api('GET', '/api/stats/overview?organizerId=org_004', { token: tokens.admin });
  assertOk(adminOther);
  const org4Acts = SEED.activities.filter((a) => a.organizerId === 'org_004');
  const org4Regs = SEED.registrations.filter((r) => org4Acts.some((a) => a.id === r.activityId));
  assert.deepEqual(adminOther.data, computeOverview(org4Acts, org4Regs));
  const adminNobody = await api('GET', '/api/stats/overview?organizerId=org_not_exist', { token: tokens.admin });
  assertOk(adminNobody);
  assert.equal(adminNobody.data.activityCount, 0);
  assert.equal(adminNobody.data.totalRegistrations, 0);
  assert.equal(adminNobody.data.avgCheckinRate, 0);
  assert.equal(adminNobody.data.occupancyRate, 0);

  assertErr(await api('GET', '/api/stats/overview', { token: tokens.student }), 403, '仅活动组织者或管理员可以查看数据统计');
  assertErr(await api('GET', '/api/organizer/overview'), 401, '请先登录');
  // 关键字段对照：org_001 名下活动审核 / 报名汇总（与种子契约一致）
  assert.equal(expectedOrg.pendingReviewCount, 1);
  assert.equal(expectedOrg.draftCount, 1);
  assert.equal(expectedOrg.offlineCount, 1);
  assert.equal(expectedOrg.approvedCount, 1);
  assert.equal(expectedOrg.rejectedCount, 1);
  assert.equal(expectedOrg.publishedCount, 3);
  assert.equal(expectedOrg.pendingCount, 5);
});

test('26 重置演示数据：保留用户账号、重灌种子，ALLOW_DEMO_RESET=false 时关闭', async () => {
  const beforeHash = get("SELECT password_hash FROM users WHERE id = 'stu_001'").password_hash;
  const userCountBefore = Number(get('SELECT COUNT(*) AS c FROM users').c);
  assert.equal(userCountBefore, 93);
  // 制造多处变更：收藏取消、学生取消报名、组织者新建草稿
  assertOk(await api('POST', '/api/activities/act_photography_exhibit/favorite', { token: tokens.student }));
  const my = await api('GET', '/api/registrations/my', { token: tokens.student });
  const pending = my.data.find((r) => r.status === 'pending');
  assertOk(await api('POST', '/api/registrations/' + pending.id + '/cancel', { token: tokens.student, body: {} }));
  const tempDraft = await api('POST', '/api/activities', { token: tokens.organizer, body: { title: '重置前临时草稿' } });
  assertOk(tempDraft);
  let boot = await api('GET', '/api/bootstrap', { token: tokens.student });
  assert.equal(boot.data.favorites.length, 2);
  assert.equal(boot.data.registrations.find((r) => r.id === pending.id).status, 'cancelled');
  assert.equal((await api('GET', '/api/activities?mine=1', { token: tokens.organizer })).data.length, 9);

  // 未登录不能重置
  assertErr(await api('POST', '/api/demo/reset'), 401, '请先登录');

  // ALLOW_DEMO_RESET=false → 403，且不会清数据（路由每次读取环境变量）
  process.env.ALLOW_DEMO_RESET = 'false';
  try {
    assertErr(await api('POST', '/api/demo/reset', { token: tokens.student, body: {} }), 403, '演示数据重置已关闭');
    boot = await api('GET', '/api/bootstrap', { token: tokens.student });
    assert.equal(boot.data.favorites.length, 2);
  } finally {
    process.env.ALLOW_DEMO_RESET = 'true';
  }

  // 任一登录角色（学生 token）可重置；users 原样保留；旧 token 继续有效
  const reset = await api('POST', '/api/demo/reset', { token: tokens.student, body: {} });
  assertOk(reset);
  assert.deepEqual(reset.data, { reset: true });
  const afterHash = get("SELECT password_hash FROM users WHERE id = 'stu_001'").password_hash;
  assert.equal(afterHash, beforeHash);
  assert.equal(Number(get('SELECT COUNT(*) AS c FROM users').c), userCountBefore);
  assert.equal(Number(get('SELECT COUNT(*) AS c FROM audit_logs').c), 0);
  boot = await api('GET', '/api/bootstrap', { token: tokens.student });
  assertOk(boot);
  assert.deepEqual(boot.data.favorites, SEED.favorites);
  assert.equal(boot.data.registrations.length, 4);
  assert.equal(boot.data.registrations.find((r) => r.id === pending.id).status, 'pending');
  assert.ok(!boot.data.activities.some((a) => a.id === tempDraft.data.id));
  assert.equal(boot.data.activities.length, 9);
  const orgBoot = await api('GET', '/api/bootstrap', { token: tokens.organizer });
  assert.equal(orgBoot.data.activities.length, 14);
  assert.ok(!orgBoot.data.activities.some((a) => a.id === tempDraft.data.id));
  // 账号密码依旧可用
  assertOk(await api('POST', '/api/auth/login', { body: { account: 'guyan', password: 'Campus@2026' } }), 'password login after reset');
  assertOk(await api('GET', '/api/auth/me', { token: tokens.student }), 'old token still valid after reset');
});

// ---------------------------------------------------------------------------- 安全 / 错误处理 / 散列
test('27 错误处理：未知路由 404、非法 JSON 400、CORS 响应头', async () => {
  const unknown = await api('GET', '/api/not-exist');
  assertErr(unknown, 404, '接口不存在');
  const unknownPost = await api('POST', '/api/not-exist', { body: {} });
  assertErr(unknownPost, 404, '接口不存在');
  const badJson = await api('POST', '/api/auth/login', { rawBody: '{bad json', headers: { 'Content-Type': 'application/json' } });
  assertErr(badJson, 400, '请求体不是合法的 JSON');
  const arrBody = await api('POST', '/api/auth/login', { rawBody: '[1,2,3]', headers: { 'Content-Type': 'application/json' } });
  assertErr(arrBody, 400, '请求参数格式不正确');
  const arrAct = await api('POST', '/api/activities', { token: tokens.organizer, rawBody: '[]', headers: { 'Content-Type': 'application/json' } });
  assertErr(arrAct, 400, '请求参数格式不正确');
  // 邮箱式 / 未知字段请求正常被忽略
  const health = await api('GET', '/api/health', { headers: { Origin: 'http://127.0.0.1:4178' } });
  assertOk(health);
  assert.equal(health.headers.get('access-control-allow-origin'), '*');
  const preflight = await fetch(base + '/api/activities', {
    method: 'OPTIONS',
    headers: { Origin: 'http://127.0.0.1:4178', 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization,content-type' }
  });
  assert.ok(preflight.status === 204 || preflight.status === 200, 'preflight status ' + preflight.status);
  assert.equal(preflight.headers.get('access-control-allow-origin'), '*');
  assert.match(String(preflight.headers.get('access-control-allow-methods')), /POST/);
  assert.match(String(preflight.headers.get('access-control-allow-headers')).toLowerCase(), /authorization/);
  const root = await api('GET', '/');
  assertOk(root);
  assert.equal(root.data.health, '/api/health');
  // 统一 JSON 404 的 Content-Type
  const notFound = await fetch(base + '/api/not-exist');
  assert.match(notFound.headers.get('content-type'), /application\/json/);
  assert.equal((await notFound.json()).data, null);
});

test('28 数据完整性：所有用户密码为 bcrypt cost 10 散列，签到码 6 位且唯一，种子与数据库一致', async () => {
  const users = all('SELECT id, account, password_hash FROM users');
  assert.equal(users.length, 93); // 3 个演示账号 + 5 个种子辅助组织者 + 85 个种子报名同学
  assert.equal(new Set(users.map((u) => u.id)).size, 93);
  for (const u of users) {
    assert.match(u.password_hash, /^\$2[abxy]\$10\$/, 'bcrypt cost 10 hash for ' + u.id);
    assert.equal(u.password_hash.includes('Campus@2026'), false);
  }
  assert.equal(new Set(users.map((u) => u.account)).size, 93);
  // 只有三个演示账号能用统一密码登录
  assert.equal(bcrypt.compareSync('Campus@2026', get("SELECT password_hash FROM users WHERE id = 'org_001'").password_hash), true);
  assert.equal(bcrypt.compareSync('Campus@2026', get("SELECT password_hash FROM users WHERE id = 'admin_001'").password_hash), true);
  assert.equal(bcrypt.compareSync('Campus@2026', get("SELECT password_hash FROM users WHERE id = 'stu_p000'").password_hash), false);
  assert.equal(bcrypt.compareSync('Campus@2026', get("SELECT password_hash FROM users WHERE id = 'org_002'").password_hash), false);

  // 数据库初始活动 / 报名 / 收藏与前端 initSeed 数量与 ID 一一对应
  const dbActs = all('SELECT * FROM activities ORDER BY rowid ASC');
  assert.deepEqual(dbActs.map((a) => a.id), SEED.activities.map((a) => a.id));
  assert.equal(dbActs.length, 14);
  assert.equal(Number(get('SELECT COUNT(*) AS c FROM registrations').c), 544);
  assert.equal(Number(get('SELECT COUNT(*) AS c FROM favorites').c), 3);
  // 签到码：6 位数字且全局唯一；新增报名后仍唯一
  const act = await createPublished({ capacity: 4, auditRequired: false });
  const reg = await api('POST', '/api/activities/' + act.id + '/register', { token: tokens.student, body: {} });
  assertOk(reg);
  assert.match(reg.data.checkinCode, /^\d{6}$/);
  const codes = all('SELECT checkin_code FROM registrations');
  assert.equal(codes.length, 545);
  assert.ok(codes.every((r) => /^\d{6}$/.test(r.checkin_code)));
  assert.equal(new Set(codes.map((r) => r.checkin_code)).size, 545);
  // 外键开启：挂到不存在活动上的报名被数据库拒绝；仍被报名引用的用户不能被删除（RESTRICT）
  assert.throws(() => run("INSERT INTO registrations (id, activity_id, user_id, name, student_id, college, major_class, phone, status, checked_in, created_at, checkin_code) VALUES ('reg_fk_test', 'act_not_exist', 'stu_001', '测试', '2026010218', '测试学院', '测试班级', '13800138000', 'approved', 0, '2026-01-01T00:00:00+08:00', '999999')"), /FOREIGN KEY|constraint/i);
  assert.throws(() => run("DELETE FROM users WHERE id = 'stu_001'"), /FOREIGN KEY|constraint/i);
  // 审计日志确实写入：创建 / 审核 / 发布 / 报名
  const logs = all('SELECT action FROM audit_logs');
  for (const action of ['activity.create', 'activity.review.approve', 'activity.publish', 'registration.create']) {
    assert.ok(logs.some((l) => l.action === action), 'audit log missing ' + action);
  }
  // WAL 模式
  assert.equal(String(get('PRAGMA journal_mode').journal_mode).toLowerCase(), 'wal');
});
