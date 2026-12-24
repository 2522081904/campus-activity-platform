# 拾光校园 · 测试报告

- 测试日期：2026-12-24（Asia/Shanghai）
- 被测对象：拾光校园校园活动服务平台 H5 与微信小程序生产构建、Pinia Store 与 Express 4 + SQLite REST 后端；既有端到端回归基于 H5 构建快照执行，全栈联调另见后端 QA 报告。
- 测试环境：Microsoft Edge 159、Playwright-core 1.66.1、headless；Store 自检由 Node.js 直接运行；后端测试为 Node.js v26.13.0 内置 `node:test` + 真实 HTTP + 独立临时 SQLite 文件；未使用外网或 CDN。
- 证据索引：前端详细验收记录见 [QA_REPORT.md](QA_REPORT.md)；后端联调 QA 见 [BACKEND_QA_REPORT.md](BACKEND_QA_REPORT.md)（最终结论：全栈接入核心流程 10/10 检查点 PASS、0 FAIL）。自动化脚本、原始日志与过程截图位于开发工作区 `.qa`，不随仓库提交，也不作为运行或部署依赖。

## 1. 测试结论

| 验证域 | 方式 | 通过 / 总数 | 结果与诊断 |
| --- | --- | ---: | --- |
| Store 业务逻辑（本地 fallback 模式） | `npm run test:store` | 63 / 63 | ✅ exit 0，stderr 为空 |
| 后端 API 自动化 | `npm run test:server` / `cd server && npm test` | 28 / 28 | ✅ exit 0；`tests 28 / pass 28 / fail 0`，真实 HTTP + 临时 SQLite |
| H5 生产构建 | `npm run build:h5` | 1 / 1 | ✅ exit 0，`DONE Build complete` |
| 微信小程序生产构建 | `npm run build:mp-weixin` | 1 / 1 | ✅ exit 0，`DONE Build complete` |
| H5 端到端回归（历史：接入真实后端前的最终构建，本地 / 离线回退模式） | Playwright-core 驱动无头 Edge | 47 / 47 | ✅ 0 FAIL；`console.error` / `pageerror` / `requestfailed` 均为 0；不代表 API 模式页面逐项结果 |
| 后端接入联调 QA | 真实后端 + 最新 H5 构建（4178），Edge 159 headless 390×844，详见 [BACKEND_QA_REPORT.md](BACKEND_QA_REPORT.md) | 10/10 | ✅ 全栈接入核心流程全部通过（0 FAIL）；学生 UI 报名、组织者审核、管理员驳回写回 SQLite，离线回退 PASS |
| 交付截图校验 | 存在性、PNG 可解码、尺寸读取、SHA-256 去重 | 14 / 14 | ✅ 均为真实页面截图，14 张哈希互不相同 |

**最终结论**：前端自动断言 PASS 47、FAIL 0；Store 自检 PASS 63、FAIL 0；后端 API 测试 PASS 28、FAIL 0；构建 PASS 2、FAIL 0；后端接入联调 QA PASS 10、FAIL 0。其中 H5 47/47 为接入真实后端前的历史本地 / 离线回退模式回归，真实后端联调 QA 单列为 10/10 检查点 PASS。既有前端 QA 报告另记录 1 项非阻断 P2 体验观察，见第 5 节。后端接入联调结论详见 [BACKEND_QA_REPORT.md](BACKEND_QA_REPORT.md)，本报告不混算两套用例。

## 2. 测试范围

### 2.1 Store 自检（63 项，本地 fallback 模式）

- 种子数据完整性：14 个活动、7 个分类、544 条报名，覆盖 6 种活动状态与多种名额状态。
- 报名规则：表单校验、重复报名拦截、名额占用与释放、待审核占位、取消报名、时间状态机。
- 活动状态机：草稿、提交审核、管理员通过 / 驳回、组织者上架 / 下架 / 删除及权限隔离。
- 组织者与管理员：报名审核、批量审核部分成功汇总、签到码核销、错误签到码拦截、撤销签到。
- 统计口径：已通过含已签到、有效报名、签到率、名额占用率、平均签到率与总占用率。
- 持久化与角色：登出保留数据、切换角色、重置演示数据、存储恢复、收藏仅学生可用、浏览量递增等。

### 2.2 H5 端到端（47 / 47，接入真实后端前的历史本地 / 离线回退模式回归）

> 以下 47 / 47 为接入真实后端前最终 H5 构建在本地 / 离线回退模式下的历史回归结果，不代表 API 模式页面逐项回归；真实后端联调 QA 见第 1 节与 [BACKEND_QA_REPORT.md](BACKEND_QA_REPORT.md)。

| 分组 | 检查点 | 结果 |
| --- | ---: | --- |
| A 登录页 | 2 / 2 | ✅ PASS |
| B 学生端 | 14 / 14 | ✅ PASS |
| C 组织者端 | 19 / 19 | ✅ PASS |
| D 管理员与跨角色闭环 | 8 / 8 | ✅ PASS |
| E 质量与跨视口 | 4 / 4 | ✅ PASS |

### 2.3 构建与截图（接入真实后端前的前端历史最终构建）

> 以下文件数 / 字节数与截图来自接入真实后端前的前端最终构建；接入后 H5 与微信小程序生产构建已重新验证成功，本报告不记录新构建的文件数 / 字节数。

- H5：uni-app 编译器 5.39（vue3），`DONE Build complete.`，stderr 为空；产物含内联 SVG favicon，无 `/favicon.ico` 404。
- 微信小程序：同一源码编译成功，生成 app.json / app.js / app.wxss、各页面 js / wxml / wxss / json 及组件、vendor 等 87 个文件；仅验证编译产物，未在微信开发者工具或真机运行。
- 截图：14 张（login、hall、detail、signup、favorites、my-student、my-organizer、my-admin、workbench、editor、audit、stats、checkin、review），均为最终 H5 真实页面截屏，PNG 可解码且哈希互不重复。

### 2.4 后端 API 自动化（28 / 28）

- 运行方式：`cd server && npm test`（或根目录 `npm run test:server`）；Node.js 内置测试运行器启动真实 HTTP 服务，使用独立临时 SQLite 文件，不触碰 `server/data`。
- 结果：`tests 28 / pass 28 / fail 0`，约 2 秒；Node v26.13.0。
- 覆盖：health 信封；三角色演示登录与 bcryptjs 账号密码登录、统一 401、token 缺失/非法/过期、me/logout；bootstrap 按角色数据范围与去重；活动列表/搜索/权限、活动完整生命周期（草稿→提交→驳回→编辑→重提→通过→发布→下线）、提交校验与删除级联；学生报名（token 资料优先、手机号校验、待审核占位、满额/截止/重复拦截、取消释放与重报）；单条/批量审核（部分成功、越权逐条失败）；签到码核验/人工核销/重复拦截/撤销；统计口径与组织者/管理员概览；演示重置保留账号与开关、404/非法 JSON/CORS、bcrypt cost=10、6 位签到码唯一、外键、审计日志与 WAL。详细用例见 `server/tests/api.test.mjs` 与 [server/README.md](../server/README.md)。

## 3. 核心业务闭环结果摘要

> 范围说明：3.1–3.4 为接入真实后端前的历史本地 / 离线回退模式回归结果；3.5 为后端接入后的全栈联调证据。

### 3.1 学生：发现、收藏、报名与持久化

- 学生通过演示角色入口进入大厅；初始已发布活动 9 个，首屏 6 张，点击加载更多后显示 9 张；搜索“摄影”命中唯一“冬日光影 · 校园摄影展”，分类“志愿”1 条，搜索不存在关键词时显示友好空态。
- 收藏新增、取消、再次收藏均实时同步本地数据；最终“我的收藏”4 条与页面计数一致。
- 打开“星火杯 · 校园歌手大赛决赛”：详情显示已报名 78/80、剩余 2、名额紧张；报名表单预填学生资料；清空专业班级或未勾选协议均被拦截且不产生记录。
- 提交需审核活动后生成待审核报名并明确提示；新增报名带 6 位数字签到码；我的报名由 4 条增至 5 条；刷新后登录态、新报名、备注/班级与 4 个收藏全部保留。

### 3.2 组织者：工作台、报名审核、发布、签到与统计

- 工作台与本地存储重算一致：累计报名 291、有效报名 276、待审核 6、已签到 44、平均签到率 23%、名下活动 8 个且已发布 3 个；点击待审核 KPI 进入报名审核并自动选中星火杯。
- 报名审核通过：林知夏记录 pending → approved，待审核 6→5、已通过 73→74；驳回宋以宁时必填原因，空原因被拦截，填写后记录 rejected 并保存原因；工作台待审核随之变为 4。
- 发布活动：空表单保存被拦截；主题切换实时预览；保存草稿新增活动（14→15，状态 draft）；从草稿卡提交审核后状态变为 pending_review。
- 数据统计：4 张 KPI、汇总、单场分析、转化漏斗、活动对比全部渲染，无 NaN / Infinity / undefined，数值与 store 重算一致。
- 现场签到：错误签到码 000000 提示“签到码不正确，请核对后重试”且状态不变；正确 6 位码核销成功 → checked_in，已签到 0→1、签到率 0%→1%；撤销后恢复 approved，已签到 1→0、签到率回落 0%，名单与统计同步。组织者“我的”视图与快捷入口正常。

### 3.3 管理员与跨角色发布闭环

- 管理员周老师登录后进入真实活动审核台，待审核列表含种子分享会与组织者新提交的活动。
- 驳回新活动：空原因被拦截，填写原因并确认后变为 rejected，从待审核列表移除；通过种子分享会：变为 approved，待审核清空并出现“暂无待审核活动”空态。
- 组织者工作台同步管理员结果：已通过活动出现“立即上架”，已驳回活动显示原因并可继续编辑 / 重新提交。
- 组织者上架已通过活动 → published；学生大厅已发布数 9→10，搜索“产品经理”命中且状态为报名中；被驳回的新活动在大厅搜索无结果，仍为 rejected。验证“管理员通过 → 组织者上架 → 学生可见”与“驳回 → 不对外可见”两条闭环。

### 3.4 质量与边界

- 不存在活动详情：无白屏，显示“活动不存在或已下架 / 返回活动大厅”。
- 已满额活动报名直链：被拦截并提示名额已满；已结束、截止、已开始等状态规则由 Store 自检覆盖。
- 游客入口：可浏览 6 张已发布活动卡，无底部角色导航，顶部提示“登录后收藏与报名”。
- 角色切换：学生退出后回到登录页，本机数据保留；组织者 / 管理员“我的”视图与角色导航正常。
- 跨视口：14 个真实页面状态分别在移动 390×844 与桌面 1440×900 测量，共 28 条记录；mobile 无横向溢出（scrollWidth=390），desktop 均为居中 460px App-shell（x=490），底部导航不横跨全屏。
- 诊断：最终构建完整流程 `console.error=0`、`pageerror=0`、`requestfailed=0`；favicon 已内联，动态 chunk 全部加载成功。

### 3.5 全栈模式与自动回退

- **默认真实 API 模式**：后端为 Express 4 + Node 内置 `node:sqlite` 真实 SQL 文件库（默认 `server/data/campus.sqlite`，WAL / 外键 / 事务），JWT（jsonwebtoken）+ bcryptjs + cors；空库首次启动自动建表并播种与前端同源的种子。
- **前端接入方式**：`src/api/client.js` 使用 `uni.request` 封装，`API_BASE` 默认 `http://127.0.0.1:3000/api`（`VITE_API_BASE` 可覆盖，`.env.example` 已给样例），JWT 存于 `shiguang-campus-token`；store 的 `init()` 自动 `GET /api/health`（约 1.2 秒超时），成功则 `dataMode='api'` 并 `GET /api/bootstrap` 水合。
- **写操作与回退**：API 模式下写操作全部走 REST，成功后重新水合；后端不可达时自动回退 `dataMode='local'`，使用本地种子与 `shiguang-campus-v1` 存储，不白屏。GitHub Pages 纯静态站无后端，访问时自动本地回退。
- **真实浏览器验证（2026-12-24，见后端 QA 报告）**：Edge 159 headless、390×844，在 4178 打开最新 H5 构建：依次 `GET /api/health`、`GET /api/bootstrap`；点击学生登录触发 `POST /api/auth/login` 200 及重新 bootstrap；大厅显示 6 张首屏活动卡，`shiguang-campus-token` 存在且该页 console/pageerror 为 0。
- **UI 写回 SQLite**：学生 UI 报名“星火杯 · 校园歌手大赛决赛”后，用学生 JWT 通过 bootstrap 查到林知夏新增 1 条 `pending` 记录（含 6 位签到码）；组织者通过审核后记录变为 `approved` 且写入 `reviewedBy/reviewedAt`；管理员驳回种子活动后 `status=rejected`、`rejectReason` 与填写一致。测试结束已调用 `POST /api/demo/reset` 恢复默认种子。
- **离线回退**：新上下文拦截全部 `/api/**` 请求后打开预览，登录页仍显示 3 张角色卡，学生登录后大厅仍显示 6 张活动卡、无 pageerror，验证 GitHub Pages 静态演示可回退本地种子。
- **完整后端接入 QA**：[BACKEND_QA_REPORT.md](BACKEND_QA_REPORT.md) 最终结论为 **全栈接入核心流程全部通过（10/10 检查点）、0 FAIL**；上游 47/47 离线回退模式回归继续适用于静态站 / 离线场景，不计入真实 API 模式 UI 回归。

## 4. 可复现命令

在项目根目录执行：

```bash
# Store 逻辑自检（63 项断言）
npm run test:store

# 后端 API 自动化（28 项；首次需 cd server && npm install）
npm run test:server

# H5 生产构建，产物 dist/build/h5
npm run build:h5

# 微信小程序生产构建，产物 dist/build/mp-weixin
npm run build:mp-weixin
```

- 后端测试使用 Node 内置 `node:test` 与临时 SQLite 文件，不依赖本机 MySQL / Redis；详见 [server/README.md](../server/README.md)。
- 前端端到端自动化不在仓库运行依赖中：脚本与 Playwright-core 位于开发工作区 `.qa`，使用本机 Microsoft Edge 无头模式针对构建产物执行；具体证据说明见 [QA_REPORT.md](QA_REPORT.md)。
- 全栈手工体验：终端 1 执行 `cd server && npm install && npm start`（默认 `http://127.0.0.1:3000`），终端 2 在根目录执行 `npm install && npm run dev:h5`（默认 5173）；后端不可达会自动回退本地种子模式。按 README 的 5 分钟演示路线操作。

## 5. 测试限制与已知观察

1. **双模式与边界**：默认运行后端为 Express + 真实 SQLite 文件库（`server/data/campus.sqlite`），接口经 JWT + bcryptjs + 角色/归属 RBAC；后端不可达时前端自动回退本地种子模式，数据仅保存在当前浏览器 / 设备，不跨设备、不跨浏览器、不多用户实时同步。`server/sql/schema.mysql.sql` 仅提供 MySQL 8 DDL，本机 MySQL57 停止，未对真实 MySQL 执行；当前未接入 Redis / 缓存 / 消息队列、文件上传、支付、真实短信 / 邮件或微信登录；无 refresh token / 限流 / 验证码；JWT 默认 secret 仅供开发，生产必须改为足够长的随机密钥并关闭演示登录端点与统一演示密码。
2. 未做真实微信开发者工具 / 真机运行时验证，小程序仅验证生产构建成功与产物数量 / 大小；未测 Firefox / Safari、真实移动设备、触屏手势与所有 DPI / 字体差异。
3. 现场签到为 6 位签到码核验与名单人工核验的模拟，不调用摄像头、不做二维码扫描，也不发送真实短信或订阅消息。
4. E2E 侧重主链路与代表页面；未逐一报名全部 14 个种子活动，未逐项在 UI 修改 picker 日期 / 时间或验证容量 0 / 负数等所有表单边界，相关规则由 Store 自检覆盖，不等同于全部页面 UI 覆盖。后端 28/28 为 API 层真实 HTTP 自动化，不等同于全量 UI 在 API 模式下的回归；完整后端接入联调结论见 [BACKEND_QA_REPORT.md](BACKEND_QA_REPORT.md)（10/10 PASS、0 FAIL）。
5. 已知非阻断观察（P2）：游客以“先随便逛逛”进入后打开已结束活动详情时，页面底部仍显示可点击的“登录后报名”（点击跳转登录页）而非禁用态；不影响数据与报名 / 审核主流程，47 / 47 断言全部通过，后续可优化文案与禁用逻辑。
6. 本报告结论仅对应 2026-12-24 最终构建；若后续源码或依赖变更，应以新的构建与回归结果为准。
