/**
 * 拾光校园 · Store 逻辑自检（Node 直接运行，mock uni storage）
 * 运行：node scripts/store.selftest.mjs
 */
import assert from 'node:assert/strict';
globalThis.__SHIGUANG_FORCE_LOCAL__=true;

const storage = new Map();
globalThis.uni = {
  getStorageSync(key) { return storage.has(key) ? storage.get(key) : ''; },
  setStorageSync(key, val) { storage.set(key, val); },
};

const { createPinia, setActivePinia } = await import('pinia');
const { useAppStore } = await import('../src/store/app.js');
const { initSeed } = await import('../src/data/seed.js');
const { getRemaining, computeStats } = await import('../src/utils/activityRules.js');
const { formatDateTime, formatDateTimeRange, relativeDeadline } = await import('../src/utils/format.js');

let passed = 0;
function check(name, fn) {
  try { fn(); passed += 1; console.log('  ✓ ' + name); }
  catch (err) { console.error('  ✗ ' + name + '\n    ' + (err && err.message ? err.message : err)); process.exitCode = 1; }
}

function fresh() {
  storage.clear();
  setActivePinia(createPinia());
  const store = useAppStore();
  store.init();
  return store;
}

console.log('1. 种子数据');
const now = Date.now();
const seed = initSeed(now);
check('共 14 个活动', () => assert.equal(seed.activities.length, 14));
check('覆盖 7 个分类且每个分类至少 1 个已发布', () => {
  for (const c of ['讲座', '文艺', '体育', '志愿', '科技', '赛事', '社团']) {
    assert.ok(seed.activities.some((a) => a.category === c), '缺少分类 ' + c);
    assert.ok(seed.activities.some((a) => a.category === c && a.status === 'published'), '分类无已发布活动 ' + c);
  }
});
check('状态分布：published>=8 且 draft/pending_review/rejected/approved/offline 各至少 1 个', () => {
  const count = (s) => seed.activities.filter((a) => a.status === s).length;
  assert.ok(count('published') >= 8);
  for (const s of ['draft', 'pending_review', 'rejected', 'approved', 'offline']) assert.ok(count(s) >= 1, s);
  const rej = seed.activities.find((a) => a.status === 'rejected');
  assert.ok(rej.rejectReason && rej.rejectReason.length > 0);
});
check('org_001 名下包含全部 6 种状态', () => {
  const own = seed.activities.filter((a) => a.organizerId === 'org_001');
  for (const s of ['draft', 'pending_review', 'rejected', 'approved', 'published', 'offline']) assert.ok(own.some((a) => a.status === s), s);
});
check('每个活动：报名截止早于开始，开始早于结束，必填字段完整', () => {
  for (const a of seed.activities) {
    assert.ok(new Date(a.registrationDeadline) < new Date(a.startTime), a.id + ' deadline');
    assert.ok(new Date(a.startTime) < new Date(a.endTime), a.id + ' end');
    for (const k of ['id', 'title', 'category', 'location', 'organizer', 'organizerId', 'description', 'highlights', 'notices', 'cover']) assert.ok(a[k] && (typeof a[k] === 'string' || Object.keys(a[k]).length > 0 || a[k].length), a.id + '.' + k); assert.ok(a.cover.gradient && a.cover.emoji && a.cover.kicker, a.id + '.cover 字段');
  }
});
check('报名状态只含合法值，且已有 checked_in 历史记录', () => {
  const valid = ['pending', 'approved', 'rejected', 'cancelled', 'checked_in'];
  for (const r of seed.registrations) assert.ok(valid.includes(r.status), r.id + ' ' + r.status);
  assert.ok(seed.registrations.some((r) => r.status === 'checked_in'));
});
check('林知夏（stu_001）报名记录含 approved / pending / checked_in / cancelled', () => {
  const mine = seed.registrations.filter((r) => r.userId === 'stu_001');
  for (const s of ['approved', 'pending', 'checked_in', 'cancelled']) assert.ok(mine.some((r) => r.status === s), s);
});

console.log('2. 名额与状态规则');
const s0 = fresh();
const rem = (id) => s0.getRemaining(s0.getActivity(id));
check('AI讲座：86/120，报名中，canSignup=true', () => { const r = rem('act_ai_lecture'); assert.equal(r.occupied, 86); assert.equal(r.remaining, 34); assert.equal(r.stateLabel, '报名中'); assert.equal(r.canSignup, true); });
check('歌手决赛：78/80，名额紧张，canSignup=true', () => { const r = rem('act_singer_final'); assert.equal(r.occupied, 78); assert.equal(r.remaining, 2); assert.equal(r.stateLabel, '名额紧张'); assert.equal(r.canSignup, true); });
check('支教：已通过 18 + pending 3 = 21 占位（pending 计入），名额紧张', () => { const r = rem('act_volunteer_teach'); assert.equal(r.occupied, 21); assert.equal(r.remaining, 3); assert.equal(r.stateLabel, '名额紧张'); assert.equal(r.canSignup, true); assert.equal(s0.statsForActivity('act_volunteer_teach').pending, 3); });
check('挑战杯：报名已截止但未开始（报名截止在 2 小时前，活动在 3 天后）', () => { const r = rem('act_challenge_cup'); assert.equal(r.isDeadlinePassed, true); assert.equal(r.isStarted, false); assert.equal(r.isEnded, false); assert.equal(r.canSignup, false); assert.equal(r.stateLabel, '报名已截止'); });
check('读书会：30/30 已满，canSignup=false', () => { const r = rem('act_reading_night'); assert.equal(r.occupied, 30); assert.equal(r.remaining, 0); assert.equal(r.isFull, true); assert.equal(r.canSignup, false); assert.equal(r.stateLabel, '名额已满'); });
check('民谣音乐会：已结束；签到率 = checkedIn / approved(含已签到)', () => {
  const r = rem('act_folk_concert'); assert.equal(r.isEnded, true); assert.equal(r.stateLabel, '已结束');
  const st = s0.statsForActivity('act_folk_concert'); assert.equal(st.checkedIn, 44); assert.equal(st.approved, 47); assert.equal(st.totalValid, 47); assert.equal(st.checkinRate, 0.936); assert.equal(st.fillRate, 0.94);
});
check('已下线/待审核等非 published 活动不可报名且 stateLabel 为对应状态', () => { const r = rem('act_night_run'); assert.equal(r.canSignup, false); assert.equal(r.stateLabel, '已下线'); const r2 = rem('act_career_talk'); assert.equal(r2.canSignup, false); assert.equal(r2.stateLabel, '待审核'); });
check('工具函数 getRemaining 为纯函数', () => { const a = seed.activities[0]; const r = getRemaining(a, seed.registrations, now); assert.equal(r.occupied, 86); const st = computeStats(a, seed.registrations); assert.equal(st.totalValid, 86); });
check('时间格式化', () => { assert.ok(formatDateTime(now).length === 16); assert.ok(formatDateTimeRange(now, now + 3600000).includes('–')); assert.equal(relativeDeadline(now - 1000, now), '报名已截止'); });

console.log('3. 学生：登录 / 收藏 / 报名 / 取消');
let s = fresh();
check('未登录时报名被拦截', () => { const r = s.registerActivity('act_photography_exhibit', {}); assert.equal(r.ok, false); assert.equal(s.toggleFavorite('act_ai_lecture'), false); });
check('loginAs(student) 返回林知夏资料', () => { const r = s.loginAs('student'); assert.equal(r.ok, true); assert.equal(s.currentUser.name, '林知夏'); assert.equal(s.currentUser.studentId, '2026010218'); assert.equal(s.currentUser.role, 'student'); });
check('收藏切换：初始 3 个，取消/新增并持久化', () => {
  assert.equal(s.favorites.length, 3);
  assert.equal(s.toggleFavorite('act_photography_exhibit'), false);
  assert.equal(s.isFavorite('act_photography_exhibit'), false);
  assert.equal(s.toggleFavorite('act_ai_lecture'), true);
  assert.equal(s.isFavorite('act_ai_lecture'), true);
  const raw = storage.get('shiguang-campus-v1'); assert.equal(raw.favorites.length, 3); assert.ok(raw.favorites.includes('act_ai_lecture'));
});
check('重复有效报名（含 pending / approved）被拒绝', () => {
  assert.equal(s.registerActivity('act_ai_lecture', {}).ok, false);
  const r = s.registerActivity('act_volunteer_teach', {}); assert.equal(r.ok, false); assert.ok(r.message.includes('已报名'));
});
check('已满活动报名被拒绝', () => { const r = s.registerActivity('act_reading_night', { name: '林知夏', studentId: '2026010218', phone: '13800138000' }); assert.equal(r.ok, false); assert.ok(r.message.includes('名额已满')); });
check('已截止活动报名被拒绝', () => { const r = s.registerActivity('act_challenge_cup', { name: '林知夏', studentId: '2026010218', phone: '13800138000' }); assert.equal(r.ok, false); assert.ok(r.message.includes('报名已截止')); });
check('非 published 活动报名被拒绝', () => { const r = s.registerActivity('act_night_run', { name: '林知夏', studentId: '2026010218', phone: '13800138000' }); assert.equal(r.ok, false); });
check('表单校验：手机号 / 学号非法被拒绝', () => {
  assert.equal(s.registerActivity('act_photography_exhibit', { name: '林知夏', studentId: '2026010218', phone: '12345' }).ok, false);
  assert.equal(s.registerActivity('act_photography_exhibit', { name: '林知夏', studentId: 'abc', phone: '13800138000' }).ok, false);
});
let photoReg;
check('无需审核活动：报名成功即 approved，占位 +1', () => {
  const before = s.getRemaining(s.getActivity('act_photography_exhibit')).occupied;
  const r = s.registerActivity('act_photography_exhibit', { name: '林知夏', studentId: '2026010218', phone: '13800138000', college: '人工智能与计算机学院', majorClass: '软件工程2402', remark: '喜欢摄影' });
  assert.equal(r.ok, true, r.message); photoReg = r.registration;
  assert.equal(photoReg.status, 'approved'); assert.ok(photoReg.id.startsWith('reg_')); assert.equal(photoReg.checkedIn, false); assert.ok(photoReg.checkinCode);
  assert.equal(s.getRemaining(s.getActivity('act_photography_exhibit')).occupied, before + 1);
});
let hackReg;
check('需审核活动：新报名为 pending 且占用名额', () => {
  const before = s.getRemaining(s.getActivity('act_open_hackathon')).occupied;
  const r = s.registerActivity('act_open_hackathon', { name: '林知夏', studentId: '2026010218', phone: '13800138000', remark: '前端 Vue，可全程参与' });
  assert.equal(r.ok, true, r.message); hackReg = r.registration; assert.equal(hackReg.status, 'pending');
  assert.equal(s.getRemaining(s.getActivity('act_open_hackathon')).occupied, before + 1);
});
check('我的报名 myRegistrations 包含新报名且按时间倒序', () => { const list = s.myRegistrations(); assert.ok(list.some((r) => r.id === photoReg.id)); assert.ok(list.some((r) => r.id === hackReg.id)); for (let i = 1; i < list.length; i += 1) assert.ok(new Date(list[i - 1].createdAt) >= new Date(list[i].createdAt)); });
check('学生取消报名：pending 可取消并释放名额', () => {
  const before = s.getRemaining(s.getActivity('act_open_hackathon')).occupied;
  const r = s.cancelRegistration(hackReg.id); assert.equal(r.ok, true, r.message);
  assert.equal(s.registrations.find((x) => x.id === hackReg.id).status, 'cancelled');
  assert.equal(s.getRemaining(s.getActivity('act_open_hackathon')).occupied, before - 1);
  assert.equal(s.cancelRegistration(hackReg.id).ok, false);
});
check('学生取消报名：已签到记录不可取消', () => { const me = s.registrations.find((r) => r.userId === 'stu_001' && r.status === 'checked_in'); const r = s.cancelRegistration(me.id); assert.equal(r.ok, false); });
check('取消他人报名被拒绝', () => { const other = s.registrations.find((r) => r.userId !== 'stu_001' && r.status === 'approved'); assert.equal(s.cancelRegistration(other.id).ok, false); });
check('取消后可重新报名', () => { const r = s.registerActivity('act_open_hackathon', { name: '林知夏', studentId: '2026010218', phone: '13800138000' }); assert.equal(r.ok, true, r.message); hackReg = r.registration; });
check('学生不能保存活动 / 审核 / 发布', () => { assert.equal(s.saveActivity({ title: 'x' }).ok, false); assert.equal(s.reviewActivity('act_career_talk', 'approve').ok, false); assert.equal(s.publishActivity('act_renew_plan').ok, false); assert.equal(s.reviewRegistration(hackReg.id, 'approve').ok, false); assert.equal(s.checkInRegistration(hackReg.id).ok, false); });
check('数据写入 storage 且新 store 实例可恢复登录态与报名', () => { const raw = storage.get('shiguang-campus-v1'); assert.equal(raw.currentUser.name, '林知夏'); assert.ok(raw.registrations.some((r) => r.id === photoReg.id)); assert.equal(Object.keys(raw).sort().join(','), 'activities,currentUser,favorites,registrations'); setActivePinia(createPinia()); const s2 = useAppStore(); s2.init(); assert.equal(s2.currentUser.name, '林知夏'); assert.ok(s2.getActivity('act_ai_lecture')); });

console.log('4. 组织者：草稿 / 提交 / 发布 / 审核报名 / 签到 / 下线 / 删除');
s = fresh();
check('loginAs(organizer) 返回顾言', () => { const r = s.loginAs('organizer'); assert.equal(r.ok, true); assert.equal(s.currentUser.id, 'org_001'); assert.equal(s.currentUser.name, '顾言'); });
check('getOrganizerActivities 默认返回 org_001 名下 8 个活动', () => { const list = s.getOrganizerActivities(); assert.equal(list.length, 8); assert.ok(list.every((a) => a.organizerId === 'org_001')); });
const futureStart = new Date(now + 5 * 86400000).toISOString(); const futureEnd = new Date(now + 5 * 86400000 + 7200000).toISOString(); const futureDl = new Date(now + 4 * 86400000).toISOString();
const basePayload = { title: '自检测试活动', subtitle: '自动化测试', category: '科技', startTime: futureStart, endTime: futureEnd, registrationDeadline: futureDl, location: '测试教室', capacity: 2, auditRequired: true, description: ['第一段', '第二段'], highlights: ['亮点一'], notices: ['须知一'] };
let draftId;
check('保存草稿（无 id 新建）：status=draft，organizerId=org_001', () => {
  const r = s.saveActivity({ ...basePayload, title: '' }, {}); assert.equal(r.ok, true, r.message);
  draftId = r.activity.id; assert.ok(draftId.startsWith('act_')); assert.equal(r.activity.status, 'draft'); assert.equal(r.activity.organizerId, 'org_001'); assert.equal(r.activity.organizer, '星火社团 · 校园文化活动中心'); assert.equal(r.activity.views, 0);
});
check('空标题草稿不允许提交审核', () => { const r = s.submitActivity(draftId); assert.equal(r.ok, false); assert.ok(r.message.length > 0); });
check('保存草稿时 submit=true 且信息完整 -> 直接 pending_review', () => {
  const r = s.saveActivity({ id: draftId, ...basePayload }, { submit: true }); assert.equal(r.ok, true, r.message); assert.equal(r.activity.status, 'pending_review');
  assert.equal(s.getRemaining(s.getActivity(draftId)).canSignup, false);
});
check('pending_review 不可编辑 / 不可重复提交 / 不可发布', () => { assert.equal(s.saveActivity({ id: draftId, title: '改名' }).ok, false); assert.equal(s.submitActivity(draftId).ok, false); assert.equal(s.publishActivity(draftId).ok, false); });
check('组织者不能审核活动', () => assert.equal(s.reviewActivity(draftId, 'approve').ok, false));
check('loginAs(admin) 返回周老师', () => { const r = s.loginAs('admin'); assert.equal(r.ok, true); assert.equal(s.currentUser.name, '周老师'); assert.equal(s.currentUser.role, 'admin'); });
check('管理员驳回必须填原因；填写后 rejected 且记录 rejectReason', () => {
  assert.equal(s.reviewActivity(draftId, 'reject', '  ').ok, false);
  const r = s.reviewActivity(draftId, 'reject', '场地信息不明确，请补充'); assert.equal(r.ok, true, r.message);
  const act = s.getActivity(draftId); assert.equal(act.status, 'rejected'); assert.equal(act.rejectReason, '场地信息不明确，请补充');
});
check('非 pending_review 不可再次审核', () => assert.equal(s.reviewActivity(draftId, 'approve').ok, false));
check('loginAs(organizer)；驳回活动可编辑，保存草稿后仍为 draft，再提交 -> pending_review', () => {
  s.loginAs('organizer');
  let r = s.saveActivity({ id: draftId, ...basePayload, location: '明德楼 204' }, {}); assert.equal(r.ok, true, r.message); assert.equal(r.activity.status, 'draft'); assert.equal(r.activity.rejectReason, undefined);
  r = s.submitActivity(draftId); assert.equal(r.ok, true, r.message); assert.equal(s.getActivity(draftId).status, 'pending_review');
});
check('管理员通过活动 -> approved（不是直接 published）', () => {
  s.loginAs('admin'); const r = s.reviewActivity(draftId, 'approve'); assert.equal(r.ok, true, r.message); assert.equal(s.getActivity(draftId).status, 'approved'); assert.equal(s.getRemaining(s.getActivity(draftId)).canSignup, false);
});
check('学生不能发布；组织者发布 approved -> published', () => {
  s.loginAs('student'); assert.equal(s.publishActivity(draftId).ok, false);
  s.loginAs('organizer'); const r = s.publishActivity(draftId); assert.equal(r.ok, true, r.message); assert.equal(s.getActivity(draftId).status, 'published');
  assert.equal(s.publishActivity(draftId).ok, false);
});
let rA; let rB; let rC;
check('发布后学生报名需审核：名额 2，pending 占位，第三位被满额拦截', () => {
  s.loginAs('student');
  const fill = (remark) => s.registerActivity(draftId, { name: '林知夏', studentId: '2026010218', phone: '13800138000', college: '人工智能与计算机学院', majorClass: '软件工程2402', remark });
  let r = fill('first'); assert.equal(r.ok, true, r.message); rA = r.registration; assert.equal(rA.status, 'pending');
  assert.equal(s.registerActivity(draftId, {}).ok, false, '同一用户重复报名应失败');
  // 通过 store 直接写入第二位同学（模拟另一学生设备上的报名，仅用于容量边界测试）
  const nowIso = new Date().toISOString();
  const reg2 = { ...rA, id: 'reg_test_other', userId: 'stu_p999', name: '测试同学', studentId: '2026019999', phone: '13900009999', status: 'pending', createdAt: nowIso };
  s.registrations = [...s.registrations, reg2]; rB = reg2;
  let full = s.registerActivity(draftId, { name: '林知夏', studentId: '2026010218', phone: '13800138000' });
  s.currentUser = { ...s.currentUser, id: 'stu_other', name: '另一个同学', studentId: '2026018888', phone: '13800138888' };
  full = s.registerActivity(draftId, {}); assert.equal(full.ok, false); assert.ok(full.message.includes('名额已满'), full.message);
  s.currentUser = { id: 'stu_001', name: '林知夏', role: 'student', studentId: '2026010218', phone: '13800138000', college: '人工智能与计算机学院', className: '软件工程2402' };
  const rr = s.getRemaining(s.getActivity(draftId)); assert.equal(rr.occupied, 2); assert.equal(rr.isFull, true); assert.equal(rr.stateLabel, '名额已满');
});
check('组织者审核报名：仅 pending；reject 必填原因；approve -> approved', () => {
  s.loginAs('organizer');
  assert.equal(s.reviewRegistration(rA.id, 'reject', '').ok, false);
  assert.equal(s.reviewRegistration(rA.id, 'reject', '请补充参与原因').ok, true);
  assert.equal(s.getActivity(draftId) && s.getRemaining(s.getActivity(draftId)).occupied, 1, '驳回释放名额');
  assert.equal(s.reviewRegistration(rA.id, 'approve').ok, false);
  assert.equal(s.reviewRegistration(rB.id, 'approve').ok, true);
  assert.equal(s.registrations.find((r) => r.id === rB.id).status, 'approved');
});
check('林知夏重新报名（占用释放后的名额）-> pending，组织者通过', () => {
  s.loginAs('student'); const r = s.registerActivity(draftId, { name: '林知夏', studentId: '2026010218', phone: '13800138000' }); assert.equal(r.ok, true, r.message); rC = r.registration;
  s.loginAs('organizer'); assert.equal(s.reviewRegistration(rC.id, 'approve').ok, true); assert.equal(s.registrations.find((x) => x.id === rC.id).status, 'approved');
});
check('签到：仅 approved；错误签到码失败；正确签到码成功 -> checked_in', () => {
  assert.equal(s.checkInRegistration(rC.id, '000000').ok, false);
  assert.equal(s.checkInRegistration(rC.id).ok, true);
  assert.equal(s.registrations.find((x) => x.id === rC.id).status, 'checked_in');
  assert.equal(s.checkInRegistration(rC.id).ok, false);
  const st = s.statsForActivity(draftId); assert.equal(st.capacity, 2); assert.equal(st.approved, 2); assert.equal(st.checkedIn, 1); assert.equal(st.totalValid, 2); assert.equal(st.checkinRate, 0.5); assert.equal(st.fillRate, 1);
});
check('学生不能取消已签到报名', () => { s.loginAs('student'); assert.equal(s.cancelRegistration(rC.id).ok, false); });
check('撤销签到 -> approved，可再次签到', () => { s.loginAs('organizer'); assert.equal(s.cancelCheckIn(rC.id).ok, true); assert.equal(s.registrations.find((x) => x.id === rC.id).status, 'approved'); assert.equal(s.checkInRegistration(rC.id, rC.checkinCode).ok, true); });
let teachPendingId = '';
check('校管理员可审核任意组织者报名；组织者不能审核他人活动', () => {
  // 用种子中支教（org_005）pending 记录验证
  const teachPending = s.registrations.find((r) => r.activityId === 'act_volunteer_teach' && r.status === 'pending' && r.userId === 'stu_001');
  teachPendingId = teachPending.id;
  s.loginAs('organizer'); assert.equal(s.pendingRegistrations().some((r) => r.id === teachPending.id), false, '顾言不应看到支教的报名');
  assert.equal(s.reviewRegistration(teachPending.id, 'approve').ok, false);
  s.loginAs('admin'); assert.equal(s.pendingRegistrations().some((r) => r.id === teachPending.id), true); assert.equal(s.reviewRegistration(teachPending.id, 'approve').ok, true);
});
check('批量审核：部分失败时汇总成功数与失败列表', () => {
  s.loginAs('admin'); const otherPending = s.pendingRegistrations('act_volunteer_teach').find((r) => r.id !== teachPendingId);
  assert.ok(otherPending, '应有其他待审核记录');
  const res = s.batchReviewRegistrations([otherPending.id, 'reg_not_exist'], 'reject', '请补充可授课时间段');
  assert.equal(res.successCount, 1); assert.equal(res.failed.length, 1); assert.equal(res.ok, false); assert.equal(s.registrations.find((r) => r.id === otherPending.id).status, 'rejected');
});
check('下架活动：仅 published -> offline，提示已报名人数', () => {
  s.loginAs('organizer'); const r = s.offlineActivity(draftId); assert.equal(r.ok, true, r.message); assert.equal(s.getActivity(draftId).status, 'offline'); assert.ok(r.message.includes('2')); assert.equal(r.validCount, 2);
  assert.equal(s.offlineActivity(draftId).ok, false);
  s.loginAs('student'); assert.equal(s.getRemaining(s.getActivity(draftId)).canSignup, false);
});
check('删除活动：pending_review 禁止；published/offline 等允许并提示有效报名，同时清理关联报名与收藏', () => {
  s.loginAs('organizer');
  assert.equal(s.deleteActivity('act_career_talk').ok, false, 'pending_review 不可删');
  const r = s.deleteActivity(draftId); assert.equal(r.ok, true, r.message); assert.ok(r.validCount >= 1); assert.ok(r.warning.length > 0); assert.equal(s.getActivity(draftId), null);
  assert.equal(s.registrations.some((x) => x.activityId === draftId), false);
  assert.equal(s.deleteActivity(draftId).ok, false);
});
check('删除 published 活动：允许并返回下架提示；同时清理学生收藏', () => {
  s.loginAs('student'); s.toggleFavorite('act_orienteering'); assert.equal(s.isFavorite('act_orienteering'), true);
  s.loginAs('admin'); const r = s.deleteActivity('act_orienteering'); assert.equal(r.ok, true, r.message); assert.ok(r.message.includes('下架')); assert.equal(s.getActivity('act_orienteering'), null);
  s.loginAs('student'); assert.equal(s.isFavorite('act_orienteering'), false);
});

console.log('5. 概览 / 重置 / 角色');
check('organizerOverview(org_001) 字段与数值合理', () => {
  s = fresh(); s.loginAs('organizer'); const o = s.organizerOverview();
  assert.equal(o.activityCount, 8); assert.equal(o.publishedCount, 3); assert.equal(o.pendingReviewCount, 1); assert.equal(o.draftCount, 1); assert.equal(o.approvedCount, 1); assert.equal(o.rejectedCount, 1); assert.equal(o.offlineCount, 1);
  assert.ok(o.totalRegistrations > 0); assert.ok(o.pendingCount > 0); assert.ok(o.avgCheckinRate > 0 && o.avgCheckinRate <= 1);
  const o2 = s.organizerOverview('org_004'); assert.ok(o2.activityCount >= 1);
});
check('只有学生可收藏：组织者 / 管理员 / 游客 toggle 返回 false 且不改变 favorites', () => {
  s = fresh(); s.loginAs('organizer'); const before = s.favorites.length; assert.equal(s.toggleFavorite('act_ai_lecture'), false); assert.equal(s.favorites.length, before);
  s.loginAs('admin'); assert.equal(s.toggleFavorite('act_ai_lecture'), false); assert.equal(s.isFavorite('act_ai_lecture'), false);
});
check('resetDemoData 还原种子并清除登录态，重置后数据等于全新种子', () => {
  s = fresh(); s.loginAs('organizer'); s.saveActivity({ ...basePayload }, {}); assert.ok(s.getOrganizerActivities().length > 8);
  const r = s.resetDemoData(); assert.equal(r.ok, true); assert.equal(s.currentUser, null); assert.equal(s.activities.length, 14); assert.equal(s.favorites.length, 3);
  const prev = storage.get('shiguang-campus-v1'); assert.equal(prev.currentUser, null);
});
check('logout 清除登录态但保留数据', () => { s.loginAs('student'); const r = s.logout(); assert.equal(r.ok, true); assert.equal(s.currentUser, null); assert.equal(s.activities.length, 14); });
check('incrementViews 递增并持久化', () => { s = fresh(); const v = s.getActivity('act_ai_lecture').views; const nv = s.incrementViews('act_ai_lecture'); assert.equal(nv, v + 1); assert.equal(storage.get('shiguang-campus-v1').activities.find((a) => a.id === 'act_ai_lecture').views, v + 1); });
check('getRegistrationStatusMeta / statusLabel', () => { s = fresh(); assert.equal(s.getRegistrationStatusMeta('pending').label, '待审核'); assert.equal(s.getRegistrationStatusMeta('checked_in').label, '已签到'); assert.equal(s.getActivityStatusMeta('approved').label, '待发布'); assert.equal(s.statusLabel('cancelled', 'registration'), '已取消'); });

if (process.exitCode) { console.error('\n自检未通过：有失败用例'); process.exit(1); }
console.log('\n全部通过：' + passed + ' 项自检用例 ✓');
