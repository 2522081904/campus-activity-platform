# 拾光校园 · 真实后端模式接入 QA 报告

## 结论

**PASS** — 真实 API 模式与离线 fallback 均通过。自动化脚本 **10/10 项 PASS、0 FAIL**；store 回归 **63/63 通过**。未发现阻断缺陷或需修复的 P2 问题。

- 测试时间：2026-12-24 11:02:14–11:02:46（Asia/Shanghai），随后跑 store 自检并重置演示库
- 前端预览：http://127.0.0.1:4178/ （指向已构建的 `dist/build/h5`，测试期间未重建 dist、未改业务源码、未调用 git）
- 真实后端：http://127.0.0.1:3000/api （Express + `node:sqlite`）
- 工具：Edge headless + Playwright Core 1.66.1（`.qa/lib.mjs`），viewport **390×844**
- 脚本：`.qa/backend-e2e.mjs`；原始结果：`.qa/backend-check/results.json`；截图目录：`.qa/backend-check/`
- 安全：报告与 results.json 均不包含 token 明文、密码或密码哈希；只记录“存在/长度/请求状态”。

## A. 真实 API 模式（localhost:4178，390×844）

| 项 | 结果 | 关键证据 |
|---|---|---|
| A1 探测 + 学生登录 + token/缓存 | PASS | 见下 |
| A2 歌手大赛报名 + 后端 pending + 刷新保持 | PASS | 见下 |
| A3 组织者工作台 → 审核 → 通过 → 后端 approved | PASS | 见下 |
| A4/A7 全流程控制台与网络诊断 | PASS | 0 console.error / 0 pageerror / 0 API 4xx-5xx / 0 requestfailed |
| A5 管理员审核种子 pending（通过） | PASS | 见下 |
| A6 管理员驳回新建 pending（额外覆盖 rejectReason） | PASS | 见下 |
| A8（可选）管理员审核后组织者工作台同步 | PASS | 见下 |

### A1 真实 API 探测、学生登录与缓存
- 首次打开 `http://127.0.0.1:4178/`：等待登录页出现，`.role-card` 数量 **3**。
- 浏览器网络（自动采集的 response）：`GET /api/health → 200`、`GET /api/bootstrap → 200`；点击“以学生身份进入”后 `POST /api/auth/login → 200`、`GET /api/bootstrap → 200`。
- 登录后 URL `#/pages/hall/hall`，`.act-item` 可见 **6** 张（大厅首屏分页，缓存中共 9 个已发布活动）。
- 登录后 localStorage：`shiguang-campus-token` **非空（原始长度 172，内容不输出）**；`shiguang-campus-v1` 被 uni-app 包装为 `{type, data}`，解包后 `currentUser = {id:"stu_001", name:"林知夏", role:"student"}`；缓存 counts：activities **9**、registrations **4**、favorites **3**。
- 直接 Node fetch 用 localStorage 中完整 token 调 `GET /api/auth/me` → **200**，返回 `{id:"stu_001", name:"林知夏", role:"student"}`；响应无 password_hash/passwordHash 字段。
- 截图：[01-hall.png](backend-check/01-hall.png)

### A2 学生报名歌手大赛（UI → API → SQLite）
- 详情 `#/pages/activity/detail?id=act_singer_final`：`GET /api/activities/act_singer_final → 200`（页面接口）；主按钮 `.bar-main` 文案 **“立即报名”**；点击后进入 `pages/signup/signup`。
- 表单默认值符合预期：只读身份含 **林知夏 / 2026010218**；`.form-card input` 3 项默认值为 `人工智能与计算机学院`、`软件工程2402`、手机号 `13800138000`；页面含“本活动报名需经组织者审核”。
- 填写备注“后端真实模式 QA 验证”，点击 `.agree-box` 后 class 含 `is-checked`，点击 `.submit-btn`。
- 浏览器捕获 **`POST /api/activities/act_singer_final/register → 200`**，响应 `{code:0, data.status:"pending", data.id:"reg_1798081341277_6ad7988a"}`；之后 `GET /api/bootstrap → 200`。
- 成功页 `.success-title` = **“报名已提交，等待组织者审核”**；含待审核标识、林知夏 · 2026010218、活动标题；页面显示的报名编号与后端一致。
- 独立 Node 重新 `POST /api/auth/login {role:"student"} → 200` 取得完整 user token，再 `GET /api/bootstrap`（带 `Authorization: Bearer <完整 token>`）→ **200**，registrations 中找到：`id=reg_1798081341277_6ad7988a, activityId=act_singer_final, userId=stu_001, name=林知夏, status=pending, createdAt=2026-12-24T11:02:21+08:00, college=人工智能与计算机学院, majorClass=软件工程2402, remark=后端真实模式 QA 验证`。报名前的种子库中 stu_001 无歌手大赛记录，因此这是本次新增记录。
- 点击成功页“查看我的报名” → `#/pages/my/my`：`.reg-card` **5** 条，首条为“星火杯 · 校园歌手大赛决赛 / 待审核 / 报名信息已提交，正在等待组织者审核。”；`myTextHasName=true`。
- `page.reload()` 后仍停留在 `#/pages/my/my`：首条仍是歌手大赛 + 待审核，`.reg-card` 5 条；token 仍非空；缓存 `currentUser={id:"stu_001",name:"林知夏",role:"student"}`，缓存中该 `regId` 状态 `pending`；`GET /api/bootstrap` 次数 **3 → 4**（真实重新拉取后端）。
- 截图：[02-signup-success.png](backend-check/02-signup-success.png)、[02b-my-after-reload.png](backend-check/02b-my-after-reload.png)

### A3 组织者顾言：工作台 → 审核 → 通过林知夏
- 在“我的”点击“退出 / 切换演示账号”，弹窗含“退出登录”，确认后：`POST /api/auth/logout → 200`；localStorage token 已清除，缓存 `currentUser` 已清空；回到登录页。
- 点击“以组织者身份进入” → `POST /api/auth/login → 200`、`GET /api/bootstrap → 200`；到达 `#/pages/organizer/workbench/workbench`，等待 `.ov-tile.is-tappable`。
- 组织者 token 非空；缓存 `currentUser={id:"org_001", name:"顾言", role:"organizer"}`；用浏览器 token `GET /api/auth/me → 200`，返回 org_001 顾言。
- 工作台 KPI 与独立 organizer API bootstrap 完全一致：`待审核报名 6 条`（种子 5 + 林知夏新报名 1；后端 expectedPending=6）、`累计报名 291 人次 / 有效报名 276 人`（expectedTotal=291）；`.act-card` **8** 张。
- 点击 `.ov-tile.is-tappable`（待审核报名）→ `#/pages/organizer/audit/audit`，等待 `.a-chip`；默认激活 `.a-chip.is-active` = **“星火杯 · 校园歌手大赛决赛 86”**；页面直接显示 **林知夏** 的 `.reg-card`：`待审核 / 人工智能与计算机学院 · 软件工程2402 / 学号 2026010218 / 报名时间 2026-12-24 11:02 · 刚刚 / 报名留言 后端真实模式 QA 验证`，带“驳回”“✓ 通过审核”。
- 点击林知夏卡片的 `.reg-btn--approve`：捕获 **`POST /api/registrations/reg_1798081341277_6ad7988a/review → 200`**，响应 `data.status="approved", data.reviewedBy="org_001"`；随后 `GET /api/bootstrap → 200`。
- UI 更新：待审核 Tab 中林知夏的“通过审核”按钮消失（pendingApproveButtonForLin=0），卡片移出待审核列表。
- 独立 organizer token `GET /api/bootstrap → 200` 验证：该 registration `status="approved", reviewedBy="org_001", reviewedAt="2026-12-24T11:02:30+08:00"`；组织者名下 pending 数 **6 → 5**。
- 额外只读直查磁盘 SQLite（`node:sqlite` 只读打开 `server/data/campus.sqlite`）：registrations 行 `{id:reg_1798081341277_6ad7988a, activity_id:act_singer_final, name:林知夏, status:approved, reviewed_by:org_001, reviewed_at:2026-12-24T11:02:30+08:00}`。**UI → API → SQLite 真写通。**
- 截图：[03-workbench.png](backend-check/03-workbench.png)、[04-audit.png](backend-check/04-audit.png)（390×2424 全页）、[04b-audit-after-approve.png](backend-check/04b-audit-after-approve.png)

### A4/A7 控制台与网络诊断
- 学生+组织者会话（monA）：共 **15** 个 API 调用全部 200；`console.error=0`、`pageerror=0`、API 4xx/5xx=0、`requestfailed=0`。
- 管理员会话（monAdmin）：共 **10** 个 API 调用全部 200；`console.error=0`、`pageerror=0`、API 4xx/5xx=0、`requestfailed=0`。
- 管理员后额外组织者校验会话（monOrg2）：共 **4** 个 API 调用全部 200；console/page/API 错误/失败请求均为 0。
- 全流程无预期外 4xx/5xx；无未登录 401 出现（公开 health/bootstrap 均 200）。

### A5 管理员周老师审核种子 pending（新独立 context）
- 新 context 打开 4178 → 登录页；点击“以管理员身份进入” → `POST /api/auth/login → 200`、`GET /api/bootstrap → 200`，URL `#/pages/admin/review/review`；`.review-card` 出现。
- 管理员 token 非空；缓存 `currentUser={id:"admin_001", name:"周老师", role:"admin"}`；`GET /api/auth/me → 200` 返回 admin_001 周老师。
- 审核页卡片标题：`["从校园到职场：产品经理成长分享会"]`，页面显示“周老师 / 院系管理员审核中心”；直接 admin bootstrap 也显示 pending 活动 `act_career_talk`。
- 点击该卡片 `.action-btn--approve`，弹窗文案含“通过审核 … 产品经理成长分享会 … 待发布”；点击 `.uni-modal__btn_primary` 确认。
- 捕获 **`POST /api/activities/act_career_talk/review → 200`**，响应 `data.status="approved"`；UI 中该审核卡片消失（stillPending=0）。
- 独立 admin token `GET /api/bootstrap → 200`：`act_career_talk` `status="approved"`、`rejectReason=null`；pendingAfter=[]。只读 SQLite 直查：`{id:act_career_talk, status:approved, reject_reason:null}`。
- 截图：[05-admin-review.png](backend-check/05-admin-review.png)（390×1217 全页）、[05b-admin-after-approve.png](backend-check/05b-admin-after-approve.png)

### A6 管理员 UI 驳回（额外验证 rejectReason 落库）
- 通过 organizer API `POST /api/activities`（`submit:true`）创建测试 pending：`id=act_1798081355447_bcug5v3a, title="QA后端闭环 · 待驳回活动", status="pending_review"`（HTTP 200）。仅用于覆盖驳回分支，非种子数据。
- admin 页 `reload()` 后待审核列表出现该 QA 卡片；点击 `.action-btn--reject` 打开弹窗（`.modal-title` = “驳回活动申请”），在 `.modal-textarea textarea` 填入 `QA后端验证：活动方案不完整，请补充时间安排后重试。`，点击 `.modal-btn--danger` → 二次确认 `.uni-modal__btn_primary`。
- 捕获 **`POST /api/activities/act_1798081355447_bcug5v3a/review → 200`**，响应 `data.status="rejected"`；UI 卡片移出待审核。
- 独立 admin token bootstrap + 只读 SQLite 直查：`status="rejected"`，`rejectReason/reject_reason` 与输入**逐字一致**：`QA后端验证：活动方案不完整，请补充时间安排后重试。`；pendingLeft=[]。
- 截图：[06-admin-reject-modal.png](backend-check/06-admin-reject-modal.png)、[06b-admin-after-reject.png](backend-check/06b-admin-after-reject.png)

### A8（可选）组织者工作台同步管理员结果
- 新 context 登录顾言 → 工作台 `.act-card` 就绪：产品经理分享会卡片显示“待发布 … 审核已通过！立即上架后，学生即可在活动大厅看见并报名 … 立即上架”；QA 测试卡片显示“已驳回 … 驳回原因 QA后端验证：活动方案不完整，请补充时间安排后重试。”。
- 证据字段：`careerReady=true`、`qaRejectedWithReason=true`。截图：[07-organizer-after-admin.png](backend-check/07-organizer-after-admin.png)

## B. 离线 fallback（模拟静态 Pages 无后端）
- 新 context，`page.route("**/api/**", route => route.abort())` 拦截所有 API。
- **B1 PASS**：打开 4178 登录页 `.role-card`=3；点击“以学生身份进入”后仍到达 `#/pages/hall/hall`，`.act-item` 可见 **6** 张种子卡片，页面含“星火杯 · 校园歌手大赛决赛”。localStorage **无 token**；缓存解包后 `currentUser={id:"stu_001", name:"林知夏", role:"student"}`（本地模式登录）。仅触发的 API 请求为被拦截的 `GET http://127.0.0.1:3000/api/health`。
- **B2 PASS**：点击“星火杯 · 校园歌手大赛决赛”卡片进入详情 `#/pages/activity/detail?id=act_singer_final`，`.act-title` 正确显示标题，正文含“活动地点”“报名”等，不白屏；进入 `#/pages/my/my`，`.my-page` 显示“林知夏”，`.reg-card` **4** 条，不白屏。
- 离线诊断：`pageErrors=0`；`console.error=1`，内容仅 `Failed to load resource: net::ERR_FAILED`（被拦截的 `/api/health` 导致的预期网络错误）；`requestfailed` 仅 1 条 `GET /api/health net::ERR_FAILED`；非 API 请求失败 0、非网络 console error 0。属预期，不影响功能。
- 后端未被离线流程改动：测试前后学生 bootstrap `registrations 5→5, activities 9→9, favorites 3→3`，`backendUnchanged=true`。
- 截图：[offline-01-hall.png](backend-check/offline-01-hall.png)、[offline-02-detail.png](backend-check/offline-02-detail.png)、[offline-03-my.png](backend-check/offline-03-my.png)

## C. 回归与 store 关键实现审查

### C1 `npm run test:store`
命令（等效）：`D:/node.js/node.exe D:/node.js/node_modules/npm/bin/npm-cli.js run test:store`（cwd=`campus-activity-platform`），exit code **0**，输出末行：**“全部通过：63 项自检用例 ✓”**。

### C2 关键实现（只读检查，未修改源码）
- `src/api/client.js:8`：`API_BASE = VITE_API_BASE || "http://127.0.0.1:3000/api"`；`:9-10` 超时 `API_TIMEOUT=5000`、`PROBE_TIMEOUT=1200`；`:11` `TOKEN_KEY="shiguang-campus-token"`；`:13-39` token 读写/清除；`:57-101` `uni.request` 自动附带 `Authorization: Bearer`，统一解包 `{code:0,data}`。
- `src/store/app.js:37-44`：`probeBackendHealth()` 只发一次 `GET /health`，失败 resolve `false` 不抛错。
- `src/store/app.js:47-72`：`startApiProbe()` 健康检查通过才置 `dataMode="api"` 并 `syncFromServer()`；失败仅保持/回退 `"local"`。
- `src/store/app.js:254-281`：`syncFromServer()` 用 `/bootstrap` 覆盖 `activities/registrations/favorites/currentUser` 并持久化；token 触发 401/403 时清 token、清用户并重试游客快照。
- `src/store/app.js:283-312`：`loginAs()` 等待探测结束后，API 模式 `POST /auth/login` → `setToken()` → `syncFromServer()`；仅网络错误才回退本地登录。
- `src/store/app.js:467-484`：`registerActivity()` API 模式 `POST /activities/:id/register` → `syncFromServer()`；`pending` 返回“报名已提交，请等待组织者审核”。
- `src/store/app.js:897-912`：`reviewRegistration()` API 模式 `POST /registrations/:id/review {decision, reason}` → `syncFromServer()`；`:729-745` `reviewActivity()` 同理走 `/activities/:id/review`。
- 运行时证据：4178 页面真实发出并对 3000 后端成功完成上述请求；登录后 token 非空且 `/auth/me` 校验通过，因此**当前构建确实处于 API 模式**（并非只靠读代码推断）。缓存 `currentUser` 保存在 uni-app 的 `{type,data}` 包装内，属 uni storage 正常格式，不是缺陷。
- 结论：store API 分支与后端返回契约一致，本 scope 未发现需修复 bug。

## D. 测试限制与收尾
- 仅覆盖 Edge headless、390×844 移动视口；未跨浏览器、未做桌面宽屏视觉回归、未跑 mp-weixin 真机运行。
- 按任务分工未重复执行 `build:h5` / `build:mp-weixin`；未跑旧 `.qa/e2e.mjs` 全 47 项（其基于本地模式）。
- 未验证真实账号密码登录、JWT 过期/刷新、并发抢名额、跨标签同步或安全渗透；本报告只对已列接口与流程负责。
- 离线 fallback 以 `page.route` abort 模拟无后端，并非物理断网。
- 证据采集后，已通过 `POST /api/demo/reset`（admin token，200）将默认演示库重置为种子，避免污染默认库。重置后核对：health 200；preview 200；student `activities=9/regs=4/favorites=3`；organizer `activities=14/regs=290/pendingRegs=5`，pendingActs=[act_career_talk]；admin `activities=14/regs=544/pendingRegs=23`；学生歌手大赛报名 0 条、QA 测试活动 0 条。截图中的测试记录已随重置清理，但上述 API/SQLite 证据采集于重置之前。
- 未启动额外后端；Playwright 浏览器在脚本 finally 中关闭；预览 4178 与后端 3000 保持运行。

## 失败项 / 需修问题
- **无失败项**；无需修复的阻断或 P2 缺陷。
- 预期现象（非缺陷）：离线模拟产生 1 条网络 `console.error` 与 1 条 `/api/health` 请求失败；真实模式 0 错误。

## 截图索引

| 场景 | 文件 |
|---|---|
| 学生大厅（真实 API 模式） | [01-hall.png](backend-check/01-hall.png) |
| 报名成功页 | [02-signup-success.png](backend-check/02-signup-success.png) / [02b-my-after-reload.png](backend-check/02b-my-after-reload.png) |
| 组织者工作台 | [03-workbench.png](backend-check/03-workbench.png) |
| 审核页（林知夏 pending / 通过后） | [04-audit.png](backend-check/04-audit.png) / [04b-audit-after-approve.png](backend-check/04b-audit-after-approve.png) |
| 管理员审核（初始 / 通过后 / 驳回弹窗 / 驳回后） | [05-admin-review.png](backend-check/05-admin-review.png) / [05b-admin-after-approve.png](backend-check/05b-admin-after-approve.png) / [06-admin-reject-modal.png](backend-check/06-admin-reject-modal.png) / [06b-admin-after-reject.png](backend-check/06b-admin-after-reject.png) |
| 管理员结果同步到组织者工作台 | [07-organizer-after-admin.png](backend-check/07-organizer-after-admin.png) |
| 离线 fallback（大厅 / 详情 / 我的） | [offline-01-hall.png](backend-check/offline-01-hall.png) / [offline-02-detail.png](backend-check/offline-02-detail.png) / [offline-03-my.png](backend-check/offline-03-my.png) |
