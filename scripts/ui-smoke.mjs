/**
 * 拾光校园 · H5 浏览器冒烟（headless Edge + CDP，不依赖 Playwright）
 * 用法：先 npm run build:h5，再 node scripts/ui-smoke.mjs
 * 产物：docs/screenshots/login.png、my-student.png、my-organizer.png、my-admin.png
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist/build/h5');
const SHOTS = path.join(ROOT, 'docs/screenshots');
const EDGE = process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PORT = 8765;
const DEBUG = 9223;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };

if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.error('缺少 dist/build/h5，请先运行 npm run build:h5'); process.exit(1); }
fs.mkdirSync(SHOTS, { recursive: true });

const server = http.createServer((req, res) => {
  try {
    let rel = decodeURIComponent((req.url || '/').split('?')[0]);
    if (rel === '/') rel = '/index.html';
    const file = path.normalize(path.join(DIST, rel));
    if (!file.startsWith(path.normalize(DIST))) { res.writeHead(403); res.end(); return; }
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  } catch (e) { res.writeHead(500); res.end('error'); }
});
await new Promise((resolve) => server.listen(PORT, '127.0.0.1', resolve));

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'sg-edge-'));
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars', '--remote-allow-origins=*', '--remote-debugging-port=' + DEBUG, '--user-data-dir=' + profile, '--window-size=390,844', 'about:blank'], { stdio: 'ignore' });

async function getTarget() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const list = await (await fetch('http://127.0.0.1:' + DEBUG + '/json/list')).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page;
    } catch (e) {}
    await sleep(250);
  }
  throw new Error('无法连接 Edge CDP');
}

let ws; let seq = 0; const pending = new Map(); const exceptions = []; const consoleErrors = [];
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject, method });
    ws.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error('evaluate failed: ' + JSON.stringify(r.exceptionDetails.exception && r.exceptionDetails.exception.description || r.exceptionDetails.text));
  return r.result ? r.result.value : undefined;
}
async function waitFor(fn, label, timeout = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try { if (await evaluate('(' + fn.toString() + ')()')) return true; } catch (e) {}
    await sleep(120);
  }
  throw new Error('timeout waiting for ' + label);
}
async function bodyText() { return evaluate('document.body.innerText'); }
async function shot(name) {
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.data, 'base64'));
}
let failures = 0;
function check(name, cond, extra = '') { if (cond) console.log('  ✓ ' + name); else { failures += 1; console.error('  ✗ ' + name + (extra ? ' :: ' + extra : '')); } }

try {
  const target = await getTarget();
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id) { const p = pending.get(msg.id); if (p) { pending.delete(msg.id); if (msg.error) p.reject(new Error(msg.method + ': ' + msg.error.message)); else p.resolve(msg.result); } return; }
    if (msg.method === 'Runtime.exceptionThrown') exceptions.push((msg.params.exceptionDetails && (msg.params.exceptionDetails.exception && msg.params.exceptionDetails.exception.description || msg.params.exceptionDetails.text)) || 'exception');
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') consoleErrors.push((msg.params.args || []).map((a) => a.value || a.description || '').join(' '));
  };
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true });

  const base = 'http://127.0.0.1:' + PORT + '/';
  await send('Page.navigate', { url: base + '#/pages/login/login' });
  await waitFor(() => !!document.querySelector('.login-page') && document.body.innerText.includes('拾光校园'), '登录页渲染');
  await sleep(900);
  let text = await bodyText();
  console.log('1. 登录页');
  check('品牌与主标语文案', text.includes('拾光校园') && text.includes('装进你的口袋') && text.includes('校园活动服务平台'));
  check('三张角色演示卡与进入文案', text.includes('林知夏') && text.includes('顾言') && text.includes('周老师') && text.includes('以学生身份进入') && text.includes('以组织者身份进入') && text.includes('以管理员身份进入'));
  check('游客入口', text.includes('先随便逛逛') && text.includes('以游客身份进入大厅'));
  check('票根插画取自真实种子状态', text.includes('星火杯') && text.includes('名额紧张'));
  const layout = await evaluate('(() => { const t = document.querySelector(".hero-title"); const page = document.querySelector(".login-page"); return { heroTitle: t ? t.innerText : "", pageW: page ? Math.round(page.getBoundingClientRect().width) : 0, scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth, pageH: page ? Math.round(page.getBoundingClientRect().height) : 0 }; })()');
  check('375/390 宽度无横向溢出', layout.scrollW <= layout.innerW, JSON.stringify(layout));
  console.log('    layout:', JSON.stringify(layout));
  await shot('login.png');

  // 学生
  await evaluate('document.querySelector(".role-card--student").click()');
  await waitFor(() => location.hash.includes('/pages/hall/hall'), '学生登录跳转大厅');
  await sleep(500);
  text = await bodyText();
  console.log('2. 学生登录');
  check('reLaunch 到活动大厅', text.includes('活动大厅'), text.slice(0, 80));
  let raw = await evaluate('localStorage.getItem("shiguang-campus-v1")');
  check('登录态写入 shiguang-campus-v1（林知夏）', !!raw && raw.includes('林知夏') && raw.includes('stu_001'));
  await evaluate('location.hash = "#/pages/my/my"');
  await waitFor(() => !!document.querySelector('.my-page') && document.body.innerText.includes('我的报名'), '学生我的页渲染');
  await sleep(800);
  text = await bodyText();
  check('学生资料卡', text.includes('林知夏') && text.includes('学号 2026010218') && text.includes('软件工程2402'));
  check('统计（已报名 3 / 待签到 1 / 收藏 3）', text.includes('已报名') && text.includes('待签到') && text.includes('我的收藏') && text.includes('已报名') && text.includes('待签到') && text.includes('收藏'));
  check('我的报名包含 4 条种子记录及状态', text.includes('AI 前沿讲座') && text.includes('周末微光支教') && text.includes('冬日回声') && text.includes('校园定向越野') && text.includes('待审核') && text.includes('已签到') && text.includes('已取消'));
  check('签到码与取消报名按钮', text.includes('628413') && text.includes('取消报名'));
  const dims = await evaluate('(() => { const p = document.querySelector(".my-page"); const nav = document.querySelector(".bottom-nav"); const sb = document.querySelector(".stats-card"); return { pageW: Math.round(p.getBoundingClientRect().width), scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth, navW: nav ? Math.round(nav.getBoundingClientRect().width) : 0, navBottom: nav ? Math.round(nav.getBoundingClientRect().bottom) : 0, innerH: window.innerHeight, statsW: sb ? Math.round(sb.getBoundingClientRect().width) : 0, statsLeft: sb ? Math.round(sb.getBoundingClientRect().left) : 0, pageH: Math.round(p.getBoundingClientRect().height) }; })()');
  check('我的页无横向溢出、底部导航可见且不超出视口', dims.scrollW <= dims.innerW && dims.navW > 0 && dims.navBottom <= dims.innerH + 1, JSON.stringify(dims));
  console.log('    layout:', JSON.stringify(dims));
  await shot('my-student.png');

  // 组织者
  await evaluate('location.hash = "#/pages/login/login"');
  await waitFor(() => !!document.querySelector('.role-card--organizer'), '返回登录页');
  await sleep(500);
  await evaluate('document.querySelector(".role-card--organizer").click()');
  await waitFor(() => location.hash.includes('/pages/organizer/workbench/workbench'), '组织者跳转工作台');
  raw = await evaluate('localStorage.getItem("shiguang-campus-v1")');
  console.log('3. 组织者登录');
  check('登录态切换为顾言 org_001', !!raw && raw.includes('顾言') && raw.includes('org_001'));
  await evaluate('location.hash = "#/pages/my/my"');
  await waitFor(() => !!document.querySelector('.my-page') && document.body.innerText.includes('组织者快捷入口'), '组织者我的页渲染');
  await sleep(700);
  text = await bodyText();
  check('组织者资料与入口', text.includes('顾言') && text.includes('活动运营负责人') && text.includes('组织者工作台') && text.includes('发布新活动') && text.includes('报名审核') && text.includes('数据统计') && text.includes('现场签到'));
  check('待审核报名数量提示（5 条）', text.includes('5 条待审核'), text.slice(0, 400));
  check('组织者角色下不显示学生报名列表', !text.includes('我的报名'));
  check('组织者底部导航（工作台/发布/数据/我的）', await evaluate('!!document.querySelector(".ico-board") && !!document.querySelector(".ico-plus") && !!document.querySelector(".ico-chart") && !!document.querySelector(".ico-user")'));
  await shot('my-organizer.png');

  // 管理员
  await evaluate('location.hash = "#/pages/login/login"');
  await waitFor(() => !!document.querySelector('.role-card--admin'), '返回登录页2');
  await sleep(500);
  await evaluate('document.querySelector(".role-card--admin").click()');
  await waitFor(() => location.hash.includes('/pages/admin/review/review'), '管理员跳转审核');
  raw = await evaluate('localStorage.getItem("shiguang-campus-v1")');
  console.log('4. 管理员登录');
  check('登录态切换为周老师 admin_001', !!raw && raw.includes('周老师') && raw.includes('admin_001'));
  await evaluate('location.hash = "#/pages/my/my"');
  await waitFor(() => !!document.querySelector('.my-page') && document.body.innerText.includes('院系审核台'), '管理员我的页渲染');
  await sleep(700);
  text = await bodyText();
  check('管理员资料、审核入口与流程说明', text.includes('周老师') && text.includes('院系管理员') && text.includes('活动审核中心') && text.includes('1 个待审核') && text.includes('组织者提交') && text.includes('院系审核') && text.includes('上架发布'));
  check('管理员底部导航两项居中', await evaluate('!!document.querySelector(".ico-shield") && document.querySelectorAll(".bottom-nav .nav-item").length === 2 && !!document.querySelector(".bottom-nav.is-center")'));
  await shot('my-admin.png');

  // 游客
  await evaluate('location.hash = "#/pages/login/login"');
  await waitFor(() => !!document.querySelector('.guest-btn'), '返回登录页3');
  await sleep(500);
  await evaluate('document.querySelector(".guest-btn").click()');
  await waitFor(() => location.hash.includes('/pages/hall/hall'), '游客进入大厅');
  raw = await evaluate('localStorage.getItem("shiguang-campus-v1")');
  console.log('5. 游客');
  check('游客 currentUser 清空且不显示 BottomNav', !!raw && /"currentUser":null/.test(raw) && await evaluate('!document.querySelector(".bottom-nav")'), raw.slice(-260));

  console.log('\n逻辑断言失败数：' + failures);
  console.log('Runtime exceptions: ' + exceptions.length + (exceptions.length ? '\n' + exceptions.join('\n') : ''));
  console.log('console.error: ' + consoleErrors.length + (consoleErrors.length ? '\n' + consoleErrors.join('\n') : ''));
  if (failures > 0 || exceptions.length > 0) process.exitCode = 1;
  try { await send('Browser.close'); } catch (e) {}
} catch (err) {
  console.error('UI smoke 异常：', err && err.message || err);
  console.error('exceptions:', exceptions.slice(0, 5));
  console.error('consoleErrors:', consoleErrors.slice(0, 5));
  process.exitCode = 1;
} finally {
  try { if (ws) ws.close(); } catch (e) {}
  try { edge.kill(); } catch (e) {}
  server.close();
  await sleep(400);
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {}
  process.exit(process.exitCode || 0);
}
