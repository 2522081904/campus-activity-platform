# 拾光校园 · 校园活动服务平台 —— REST 后端（server/）

面向已上线前端（uni-app Vue3 + Pinia，`src/store/app.js`）的真实可运行后端：**Express 4 + Node 内置 `node:sqlite`（DatabaseSync）+ jsonwebtoken + bcryptjs + cors**。数据落盘到真实 SQL 关系库文件（SQLite，WAL 模式、外键开启），零原生编译、零外部服务即可启动；同时提供 MySQL 8 生产 DDL 与迁移说明。

- 测试：**28 / 28 通过**（Node v26.13.0，`npm test`，真实 HTTP + 临时 SQLite 文件）
- 默认端口：`http://127.0.0.1:3000`
- 演示账号：`Campus@2026`（详见下表）

---

## 1. 环境要求与安装

- **Node.js ≥ 22.5**（`node:sqlite` 自 22.5 引入；本机验证版本 **v26.13.0**，推荐 22 LTS / 26）。旧版 Node 无法运行。
- 依赖均为纯 JS（无 better-sqlite3 / sqlite3 / mysql2 等原生或外部驱动）：`express@4`、`cors`、`jsonwebtoken`、`bcryptjs`。安装无需编译工具链。

```bash
cd server
npm install
npm start            # 等价于 node src/index.js，默认 http://127.0.0.1:3000
# 开发热重启： npm run dev   （node --watch src/index.js）
# 运行测试：     npm test     （node --test tests/）
```

首次启动（空库）自动建表并在事务内导入前端种子：**14 个活动 / 544 条报名 / 3 条收藏 / 93 个用户**（3 个演示账号 + 5 个辅助组织者 + 85 个辅助报名同学）。已有用户的库不会重复播种；业务数据清空后重启也不会自动重灌（请用重置接口）。数据文件默认 `server/data/campus.sqlite`（已在 .gitignore 忽略，`data/.gitkeep` 保留目录）。

> 安装/启动环境若受限（如本机验证时用了自定义 `APPDATA`），请保证 Node 与 Node 自带 npm 的目录在 `PATH` 中，且 Windows 下 `ComSpec` 指向可用的 `cmd.exe`（`npm test` 需要用它执行 script）。

---

## 2. 环境变量

复制 `.env.example` 为 `.env` 按需修改（服务启动时通过 Node 内置 `process.loadEnvFile` 自动读取 `server/.env`，无需 dotenv；已存在的进程环境变量优先，不会被 `.env` 覆盖）。

| 变量 | 默认值 | 说明 |
|---|---|---|
| `PORT` | `3000` | 监听端口（1–65535 的整数，非法值回退 3000） |
| `HOST` | `127.0.0.1` | 绑定地址；仅本机前端联调保持默认；手机真机 / 局域网访问可设 `0.0.0.0`（注意防火墙与安全） |
| `JWT_SECRET` | 仅开发用的固定兜底值 | **生产必须改为足够长的随机字符串**（如 `openssl rand -hex 32`）。未设置时启动与首次签发会 `console.warn` 一次 |
| `JWT_EXPIRES_IN` | `2h` | JWT 有效期（jsonwebtoken 的 expiresIn 语法，如 `30m` / `7d`）；演示 2 小时，生产按需调整 |
| `DB_FILE` | `server/data/campus.sqlite` | SQLite 文件路径；相对路径按启动时 cwd 解析；支持 `:memory:`（仅测试/临时）；测试用独立临时文件 |
| `CORS_ORIGIN` | 未设置 / `*` → 允许任意来源 | 多个来源用英文逗号分隔，如 `http://127.0.0.1:4178,http://localhost:5173,https://<user>.github.io`。默认 `*` 覆盖 4178 / 5173 / Pages 等所有来源；生产建议配置白名单 |
| `ALLOW_DEMO_RESET` | `true` | 设为 `false`（大小写不敏感）时 `POST /api/demo/reset` 返回 403「演示数据重置已关闭」；路由每次请求读取该值 |
| `REQUEST_LOG` | `on` | 设为 `off` / `false` 关闭轻量控制台请求日志（`NODE_ENV=test` 时自动关闭） |
| `ENV_FILE` | `server/.env` | 可选：指定另一份 env 文件路径 |

> `.env` / `.env.*` 已在根与 `server/.gitignore` 忽略；`.env.example` 通过否定规则保留（可提交）。

---

## 3. 演示账号与登录

| 角色 | 姓名 | account | 密码 | user.id | 说明 |
|---|---|---|---|---|---|
| 学生 `student` | 林知夏 | `2026010218`（学号） | `Campus@2026` | `stu_001` | 初始 4 条报名（approved / checked_in / pending / cancelled），3 个收藏 |
| 组织者 `organizer` | 顾言 | `guyan` | `Campus@2026` | `org_001` | 星火社团；种子中名下 8 个活动（含 6 种状态） |
| 管理员 `admin` | 周老师 | `zhoulaoshi` | `Campus@2026` | `admin_001` | 院系管理员，可审核活动、查看全部数据 |

- **演示一键登录**：`POST /api/auth/login` body `{ "role": "student" | "organizer" | "admin" }`，不要求密码，直接签发该演示账号的 token（仅演示用途）。
- **账号密码登录**：body `{ "account": "...", "password": "...", "role"?: "..." }`，用 bcryptjs 真实比对 `users.password_hash`（cost 10）。账号不存在、密码错误、角色与账号不符统一返回 **401 {code:401,msg:"账号或密码不正确",data:null}**，不区分原因。
- 三种角色 user 形状与前端 `src/data/users.js` 的 `DEMO_USERS` 逐字段一致，**不返回 `password_hash` / `account`**。
- 种子中还有 5 个辅助组织者（`org_002..org_006`）和 85 个辅助报名同学（`stu_p000..stu_p084`），用于满足外键完整性；它们使用随机密码散列，**不能用演示统一密码登录**。
- JWT：`Authorization: Bearer <token>`，payload 仅 `{ sub: userId, role }` + `iat` / `exp`。无状态，`logout` 仅返回成功，客户端自行丢弃 token；服务端每次按 `sub` 查库取当前用户与角色（用户不存在即 401）。

---

## 4. 统一响应、错误码与鉴权

成功（HTTP 200）：`{ "code": 0, "msg": "success", "data": ... }`；失败：`{ "code": <httpStatus>, "msg": "中文原因", "data": null }`。

| HTTP / code | 典型场景 |
|---|---|
| 400 | 参数 / 必填校验失败、无效 decision / 状态枚举、签到码不匹配、非法 JSON、请求体不是对象 |
| 401 | 未登录 `请先登录`；token 非法 / 过期 / 账号不存在 `登录已失效，请重新登录`；密码错误 `账号或密码不正确` |
| 403 | 角色不符、非本人 / 非 owner、无权查看他人活动或统计、演示重置已关闭、`无权取消他人的报名` 等 |
| 404 | 活动 / 报名不存在（活动 `活动不存在或已被删除`，报名 `报名记录不存在`）、未知 `/api` 路由 `接口不存在` |
| 409 | 状态机冲突（审核中不可编辑 / 删除 / 报名、名额已满、已截止、重复报名、重复签到、已下线等），文案与前端 store 对齐 |
| 413 | 请求体超过 `1MB`（`express.json({ limit: '1mb' })`） |
| 500 | 未预期异常，统一 `服务器内部错误，请稍后重试`；SQLite 约束冲突兜底 409 |

- 中间件：`cors` → `express.json({limit:'1mb'})` → 轻量请求日志 → 路由 → 404 → 统一错误中间件。Express 4 路由全部同步（DatabaseSync 同步执行），异常由错误中间件统一捕获，不会因请求数据异常崩进程；进程级 `uncaughtException` / `unhandledRejection` 仅记录日志。
- `authRequired`：缺少 / 非法 / 过期 token 均 401。`optionalAuth`：没有 `Authorization` 视为游客；**携带了无效 token 时仍 401**，避免前端拿着过期身份误判权限。`requireRole([...], '中文原因')` 负责角色守卫，对象归属（owner / admin）与状态在 service 中校验。
- 报名归属与状态校验顺序、错误文案尽量与前端 `src/store/app.js` 一致（如 `你已报名该活动，请勿重复提交`、`名额已满，可以看看其他活动`、`签到码不正确，请核对后重试`），前端可直接 toast `msg`。

---

## 5. 完整 API 表

约定：`:id` 为活动 ID（活动相关）或报名 ID（报名相关）；`auth` 列含义：— 公开（可选登录）、S 学生、O 组织者、A 管理员、O/A 组织者或管理员；"owner" 指组织者须为活动 `organizerId === user.id`，管理员可操作任意活动。所有成功 HTTP 200、信封 `{code:0,msg:"success",data}`。

### 5.1 系统 / 鉴权

| 方法与路径 | 鉴权 | 说明 / data |
|---|---|---|
| `GET /api/health` | — | `{status:"ok", db:"sqlite", time:"...+08:00"}` |
| `POST /api/auth/login` | — | `{role}` 演示登录或 `{account,password,role?}` 真实校验；data `{token,user}`；失败 400 / 401 |
| `GET /api/auth/me` | 登录 | 当前 user（同 DEMO_USERS 形状，无散列） |
| `POST /api/auth/logout` | 登录 | `data: null`（无状态，不维护黑名单） |
| `GET /api/bootstrap` | 可选登录 | `{currentUser, activities, registrations, favorites, serverTime}`，见 5.2 |
| `POST /api/demo/reset` | 任意登录角色 | 清空 favorites / registrations / activities / audit_logs 并在事务内重灌种子，**保留 users 账号**；data `{reset:true}`；旧 token 仍有效；`ALLOW_DEMO_RESET=false` 时 403 |

`GET /api/bootstrap` 数据范围（按 `rowid ASC` 稳定顺序，即前端种子顺序 + 新建追加；已去重）：

- **游客 / 学生**：仅 `status='published'` 的活动（种子 9 个）。学生另返回自己 `userId` 的全部报名（含 cancelled / rejected / checked_in 历史，`rowid` 顺序）与 favorites 表中的活动 ID 数组（种子为摄影展 / 歌手决赛 / 读书会）。
- **组织者**：`published` 活动 ∪ 自己 `organizerId` 的全部状态活动（`WHERE status='published' OR organizer_id=?`，天然去重）；registrations 仅自己名下活动的全部报名；`favorites = []`。
- **管理员**：全部 14 个活动、全部 544 条种子报名；`favorites = []`。
- activity / registration 字段全部 camelCase（`cover` / `description` / `highlights` / `notices` 已解 JSON；`auditRequired` / `checkedIn` 为 boolean；`rejectReason` / `reviewReason` 等可选字段仅在存在时出现）；user 不含 `password_hash`。`serverTime` 为 `+08:00` ISO 字符串。

### 5.2 活动浏览 / 收藏 / 统计

| 方法与路径 | 鉴权 | 说明 / data |
|---|---|---|
| `GET /api/activities` | 可选登录 | 活动数组。query 见下方规则 |
| `GET /api/activities/:id` | 可选登录 | 活动详情。`published` 任何人可看（成功读取 `views+1`）；其他状态仅 owner 或 admin 可见；非 owner 403`无权查看该活动`；不存在 404。草稿预览不增加 views |
| `POST /api/activities/:id/favorite` | S | 幂等切换收藏（有则删无则加）；只允许活动存在且 `published`（否则 404 / 409）；data `{favorited:boolean, activityId}`；非学生 403`仅学生账号可以收藏活动` |
| `GET /api/activities/:id/stats` | O/A（owner 或 admin） | data `{capacity,approved,pending,rejected,cancelled,checkedIn,totalValid,checkinRate,fillRate}`；字段与计算直接复用前端 `computeStats` |
| `GET /api/stats/overview`、`GET /api/organizer/overview` | O/A | 两个别名等价。data 与前端 `computeOverview` 完全一致：`{activityCount,publishedCount,pendingReviewCount,draftCount,offlineCount,approvedCount,rejectedCount,totalRegistrations,pendingCount,totalValid,totalCheckedIn,totalCapacity,avgCheckinRate,occupancyRate}` |

`GET /api/activities` query 规则（category 为「全部」等同不传；keyword 同时匹配 title / subtitle / tag / organizer / location / category，`%` `_` `!` 已转义；状态非法 400）：

- 不传 `status`：总是只返回 `published`。
- `status=published`：公开；`status=all`：管理员全部；组织者 = `published ∪ 自己名下`；学生 / 游客仅 `published`。
- `status=<非 published 状态>`：管理员 → 该状态全部；组织者 → **自己名下**该状态；学生 / 游客 → 403`无权查看该状态的活动`。
- `mine=1`：仅组织者 / 管理员（学生 / 游客 403）。组织者 → 自己全部状态（可用 `status` 再过滤）；管理员 → 全部（可用 `status` 过滤）。
- 排序始终为稳定插入顺序（`rowid ASC`）；前端工作台可继续用自身 getter 按 `updatedAt` 排序。

统计口径（与前端 `src/utils/activityRules.js` 相同，后端直接 import 该纯函数）：`approved` 含 `checked_in`；`checkedIn` 仅 `status='checked_in'`；`totalValid = approved + pending`；`checkinRate = round3(checkedIn / approved)`（无已通过为 0）；`fillRate = min(1, round3(totalValid / capacity))`。`overview` 作用域：组织者只能自己（传其他 `?organizerId=` → 403）；管理员默认全部，可传 `?organizerId=org_xxx` 过滤；`avgCheckinRate` 为 approved>0 活动的签到率算术平均。

### 5.3 活动管理（组织者 / 管理员）

| 方法与路径 | 鉴权 | 说明 / data |
|---|---|---|
| `POST /api/activities` | O/A | body 为前端 `saveActivity` payload（不含 id / status / views）+ 可选 `submit`。服务器生成 `id = 'act_' + Date.now() + '_' + 随机`。`submit` 为真 → `pending_review`（先完整校验，失败 400 第一条中文原因）否则 `draft`（允许不完整）。返回完整 activity（含 `createdAt` / `updatedAt` / `views:0`） |
| `PUT /api/activities/:id` | O/A | 仅 owner / admin，且仅 `draft` / `rejected` 可编辑（其他 409，文案见下）；未传字段保留旧值；`submit:true` → `pending_review` 并校验，否则 `draft`；两种情况都会清除 `rejectReason`；返回 activity |
| `POST /api/activities/:id/submit` | O/A | 仅 owner / admin；仅 `draft` / `rejected` → `pending_review`，先按当前记录完整校验（失败 400），清 `rejectReason`；其他状态 409（如 `活动已在审核中，请耐心等待` / `活动已通过审核，无需重复提交，可直接发布` / `活动已发布，无需重复提交` / `当前状态不可提交审核`）；返回 activity |
| `POST /api/activities/:id/review` | A | body `{decision:"approve"\|"reject", reason?}`；仅 `pending_review`（否则 409`该活动当前不在待审核状态`）；approve → `approved`；reject 必须非空 `reason`（否则 400`驳回活动时必须填写驳回原因`）→ `rejected` + `rejectReason`；无效 decision 400`无效的审核决定`；返回 activity |
| `POST /api/activities/:id/publish` | O/A | owner / admin；仅 `approved` → `published`；其他 409（草稿 / 已驳回 / 待审核 / 已发布 / 已下线 均有对应中文提示）；返回 activity |
| `POST /api/activities/:id/offline` | O/A | owner / admin；仅 `published` → `offline`（否则 409`仅已发布的活动可以下线`）；**返回 `data: {activity, validCount, warning?}`**：存在有效报名（pending/approved/checked_in）时 `warning = "活动已下线，请及时通知已报名的 N 位同学"` 且 `validCount=N`；无有效报名时无 `warning` 字段；报名本身不改状态 |
| `DELETE /api/activities/:id` | O/A | owner / admin；允许 `draft / rejected / approved / offline / published`；`pending_review` 禁止（409`活动正在审核中，暂不可删除，请等待审核结果`）。事务内删除该活动全部 registrations 与 favorites 并写审计日志。**返回 `data: {deleted:true, id, validCount, removedRegistrations, warning?}`**：`validCount` 为有效占位报名数，`removedRegistrations` 为全部状态报名记录数（含 cancelled / rejected）；`validCount>0` 时 `warning = "该活动已有 N 位有效报名同学，删除后请及时通知他们。"`，否则无 `warning` 字段 |

编辑限制文案（PUT，409）：`pending_review` →「活动正在审核中，暂不可编辑」；`approved` →「活动已通过审核、等待发布，暂不可编辑」；`published` →「已发布的活动暂不可编辑，请先下线后再创建新版本」；`offline` →「已下线的活动不支持再次编辑，可复制内容后新建活动」。管理员同样不能在 `saveActivity/PUT` 中直接修改已发布等活动，但可编辑任意 `draft` / `rejected` 活动。

payload 归一化（对齐前端 `saveActivity`）：`title/subtitle/category/tag/location/contact/targetAudience` trim；`cover` 支持对象或渐变字符串，缺失字段用 `base` 或默认封面补齐；`description/highlights/notices` 支持数组或换行字符串（去掉行首项目符号）；`auditRequired` 支持 true/1/"true"/"on"；`capacity` 非正 / 非数字归一化为 0；`startTime/endTime/registrationDeadline` 支持 ISO（带时区原样保留）或 `YYYY-MM-DD HH:mm(:ss)` / `YYYY-MM-DDTHH:mm(:ss)` 无时区格式，**按 +08:00 校园时间归一化为 ISO**（如 `"2026-12-30 19:00"` → `"2026-12-30T19:00:00+08:00"`）；payload 里的 `id / status / rejectReason / views / createdAt` 等一律忽略。归属：组织者新建时 `organizerId = 自己`、`organizer = user.organization || body.organizer || user.name`，编辑时保持原归属；管理员可传 `organizerId`（必须存在，否则 400`指定的组织者账号不存在`），不传默认自己；管理员编辑时可改归属与 `organizer`。

提交校验（`submit=true` / `POST submit`，按顺序取第一条 400，文案同前端 `validateActivityForSubmit`）：标题至少 2 字 → 合法分类（讲座 / 文艺 / 体育 / 志愿 / 科技 / 赛事 / 社团）→ 开始时间有效 → 结束时间有效 → 结束晚于开始 → 报名截止有效 → 截止早于开始 → 截止晚于当前时间 → 地点非空 → 容量为大于 0 的整数。

### 5.4 学生报名与取消

| 方法与路径 | 鉴权 | 说明 / data |
|---|---|---|
| `POST /api/activities/:id/register` | S | body `{phone?, remark?, name?, studentId?, college?, majorClass?}`。**姓名 / 学号 / 学院 / 专业班级一律取自 token 对应用户资料**（忽略 body 中这些字段，防冒名）；`phone` 可覆盖，空则用账号手机号，需满足 `/^1[3-9]\d{9}$/`；`remark` 截断 200 字。返回新 registration |
| `GET /api/registrations/my` | S | 自己的全部报名（含历史），`createdAt` 倒序 |
| `GET /api/registrations` | O/A | query `activityId`、`status`（`all` 或不传为全部）、`keyword`（name / studentId / phone / college / majorClass / remark 模糊匹配）。组织者不带 `activityId` → 自己名下全部活动报名；带 `activityId` 必须是自己的活动（否则 403）；管理员可全部；按 `createdAt ASC` 排序 |
| `POST /api/registrations/:id/cancel` | S | 仅本人（否则 403`无权取消他人的报名`）；仅 `pending / approved` 且未签到、当前时间 `< registrationDeadline` → `cancelled` + `cancelledAt`，立即释放名额。已签到 / 已取消 / 已驳回 / 截止后 / 已开始后均 409 对应中文；返回 registration |

报名规则（事务 `BEGIN IMMEDIATE` 内检查并插入，防并发超卖；DatabaseSync 同步执行，单进程请求天然串行，WAL + IMMEDIATE 兼容多进程写）：

1. 活动存在（否则 404）且 `status='published'`（离线 → 409`活动已下线，暂不可报名`；其他 → `活动尚未发布，暂不可报名`）。
2. 时间（直接复用前端 `getRemaining`）：已结束 → 409`活动已结束，无法报名`；已过截止 → `活动已开始，无法报名`（已开始）或 `报名已截止，下次要早一点哦`；已开始 → `活动已开始，无法报名`；名额已满（含 cap<=0）→ `名额已满，可以看看其他活动`。
3. 同一用户同一活动存在 `pending / approved / checked_in` 任一记录 → 409`你已报名该活动，请勿重复提交`；仅有 `rejected / cancelled` 历史时可重新报名（生成新 `reg_...` 与新签到码）。
4. 资料校验（文案同前端）：姓名 ≥2 字、学号 6–20 位字母数字、手机号 11 位大陆手机号、学院非空、专业班级非空。
5. 占位口径：**`pending`、`approved`、`checked_in` 均占名额**；`rejected`、`cancelled` 释放。`auditRequired ? pending : approved`；免审核直接通过的记录 `reviewedAt = createdAt`（无 `reviewedBy`）。`id = 'reg_' + 时间戳 + '_' + 随机 hex`；`checkinCode` 为随机 6 位数字（100000–999999），数据库全局唯一。
6. 写审计日志 `registration.create`，返回完整 registration（含 `checkinCode` 给本人 / 组织者 / 管理员）。

### 5.5 报名审核与现场签到

| 方法与路径 | 鉴权 | 说明 / data |
|---|---|---|
| `POST /api/registrations/:id/review` | O/A | 对应活动 owner 或 admin（否则 403`无权审核该活动的报名`）；body `{decision:"approve"\|"reject", reason?}`；仅 `pending`（否则 409`仅待审核的报名可以审核`）；approve → `approved`；reject 必须非空 `reason`（否则 400`驳回报名时必须填写原因`）→ `rejected` + `reviewReason`；均写 `reviewedBy = 操作者 id`、`reviewedAt`；无效 decision 400`无效的审核决定`；返回 registration。审核不改变总占位（reject 释放 1 个名额） |
| `POST /api/registrations/batch-review` | O/A | body `{ids:[], decision:"approve"\|"reject", reason?}`。逐条按单条规则处理并汇总，**部分成功会保留**（每条独立事务）。预校验失败 400：空 / 非数组 ids → `请选择要审核的报名`；非法 decision → `无效的审核决定`；reject 空 reason → `驳回报名时必须填写原因`。成功 HTTP 200，data `{ok, successCount, failed:[{id,message}], results:[{ok,message,registration?}], message}`，与前端 `batchReviewRegistrations` 一致：`ok = failed.length===0 && successCount>0`；`message` 为「已通过/驳回 N 条报名」/「已通过/驳回 N 条，另有 M 条失败：<首条失败原因>」/「操作失败：<首条失败原因>」。不存在、非 pending、越权等按条进入 `failed`，不影响其余条目 |
| `POST /api/registrations/:id/checkin` | O/A | 对应活动 owner 或 admin（否则 403`仅活动组织者或管理员可以办理签到`）；body `{code?}`。仅 `approved` 且未签到；传入非空 `code` 且记录有 `checkinCode` 时必须**完全一致**（字符串比对），否则 400`签到码不正确，请核对后重试`；不传 / 空串视为人工核销。成功：`status='checked_in'`、`checkedIn=true`、`checkedInAt`、`checkedInBy=操作者 id`；返回 registration。状态错误均为 409：pending → `该报名尚未通过审核，不能签到`；rejected → `该报名已被驳回，无法签到`；cancelled → `该报名已取消，无法签到`；checked_in → `该报名已完成签到，请勿重复操作` |
| `POST /api/registrations/:id/cancel-checkin` | O/A | 对应活动 owner 或 admin（否则 403`仅活动组织者或管理员可以撤销签到`）；仅 `checked_in` → `approved`、`checkedIn=false`、数据库 `checked_in_at/checked_in_by` 置 NULL（响应 registration 中这两个可选字段省略）；否则 409`仅已签到的报名可以撤销签到`；返回 registration |

说明：单条审核/签到端点成功时 `data` 直接是 registration 对象（不是 `{ok,registration}`；失败用 HTTP 错误信封）；批量端点明确返回上述 `ok` 汇总对象。签到码错误为 400，状态冲突（重复签到 / 未通过审核 / 已取消 / 已驳回）为 409。

---

## 6. 请求示例

```bash
# 健康检查
curl http://127.0.0.1:3000/api/health

# 演示一键登录（学生）
curl -X POST http://127.0.0.1:3000/api/auth/login -H "Content-Type: application/json" -d '{"role":"student"}'

# 账号密码登录
curl -X POST http://127.0.0.1:3000/api/auth/login -H "Content-Type: application/json" -d '{"account":"2026010218","password":"Campus@2026"}'

# 用 token 水合（把 <TOKEN> 换成上一步 data.token）
curl http://127.0.0.1:3000/api/bootstrap -H "Authorization: Bearer <TOKEN>"

# 组织者：创建并提交审核（时间请使用未来时间）
curl -X POST http://127.0.0.1:3000/api/activities \
  -H "Authorization: Bearer <ORG_TOKEN>" -H "Content-Type: application/json" \
  -d '{"title":"周末算法分享会","category":"科技","location":"砺志楼 101","capacity":50,"auditRequired":true,"startTime":"2030-01-05 19:00","endTime":"2030-01-05 20:30","registrationDeadline":"2030-01-04 18:00","description":["第一段","第二段"],"submit":true}'

# 管理员审核通过 → 组织者发布 → 学生报名
curl -X POST http://127.0.0.1:3000/api/activities/<ACT_ID>/review -H "Authorization: Bearer <ADMIN_TOKEN>" -H "Content-Type: application/json" -d '{"decision":"approve"}'
curl -X POST http://127.0.0.1:3000/api/activities/<ACT_ID>/publish -H "Authorization: Bearer <ORG_TOKEN>"
curl -X POST http://127.0.0.1:3000/api/activities/<ACT_ID>/register -H "Authorization: Bearer <STU_TOKEN>" -H "Content-Type: application/json" -d '{"phone":"13800138000","remark":"希望参加"}'

# 签到（首个参数为报名 reg_ id）
curl -X POST http://127.0.0.1:3000/api/registrations/<REG_ID>/checkin -H "Authorization: Bearer <ORG_TOKEN>" -H "Content-Type: application/json" -d '{"code":"<6位签到码>"}'

# 批量审核
curl -X POST http://127.0.0.1:3000/api/registrations/batch-review -H "Authorization: Bearer <ORG_TOKEN>" -H "Content-Type: application/json" -d '{"ids":["reg_seed_0000"],"decision":"reject","reason":"名额已满，敬请谅解"}'

# 重置演示数据
curl -X POST http://127.0.0.1:3000/api/demo/reset -H "Authorization: Bearer <TOKEN>"
```

JavaScript（浏览器 / 前端适配层）示例：

```js
async function api(path, { token, method = 'GET', body } = {}) {
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch('http://127.0.0.1:3000' + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const json = await res.json();
  if (json.code !== 0) throw new Error(json.msg); // 统一中文 toast 原因
  return json.data;
}
// 登录 → 水合：
// const { token } = await api('/api/auth/login', { method: 'POST', body: { role: 'student' } });
// const { currentUser, activities, registrations, favorites } = await api('/api/bootstrap', { token });
```

前端接入要点：`bootstrap` 的 `activities / registrations / favorites / currentUser` 可直接替换 Pinia store 状态；写操作拿到 `data` 后替换 / 追加对应记录即可。注意后端注册会以 token 用户资料为准、`GET /api/activities/:id` 已自增 views（若前端再调用 `incrementViews` 会重复 +1，接入时请二选一）、以及 `offline` / `delete` 返回的是带 `activity` 与 `warning` 的包装对象。

---

## 7. 代码结构

```text
server/
├─ package.json / package-lock.json   # 独立包：type=module；start / dev / test
├─ .env.example / .gitignore / README.md
├─ data/.gitkeep                      # 运行期 SQLite 文件目录（campus.sqlite* 已忽略）
├─ sql/schema.mysql.sql               # MySQL 8 生产 DDL（核心 5 表，utf8mb4、外键、索引、注释）
├─ src/
│  ├─ index.js                        # 启动入口：监听 PORT/HOST、启动日志、优雅关闭、进程级兜底
│  ├─ app.js                          # createApp()：中间件、路由挂载、统一 404 / 错误处理；导出 app 供测试
│  ├─ config.js                       # env 读取（.env 自动加载）、演示账号、JWT 配置、CORS 来源
│  ├─ db.js                           # DatabaseSync 连接；WAL / foreign_keys / busy_timeout；建表 DDL；查询助手、transaction()、writeAuditLog()；首次 seed / resetDemoData()
│  ├─ seed-data.js                    # 直接复用前端 ../../src/data/seed.js 与 users.js（同源，不复制，保证种子一致）
│  ├─ auth.js                         # signToken、authRequired、optionalAuth、requireRole
│  ├─ mappers.js                      # 行 → 前端对象（rowToUser / rowToActivity / rowToRegistration）
│  ├─ routes/                         # auth.js / system.js（health、bootstrap、demo reset）/ activities.js / registrations.js / stats.js
│  ├─ services/                       # userService / activityService / registrationService / statsService（业务校验、状态机、事务、审计）
│  └─ utils/                          # errors.js（AppError 工厂）、format.js（str/toBool/toList/时间归一化/escapeLike）、activity.js（cover、校验、字段归一化）、rules.js（复用前端 activityRules/status）、http.js
└─ tests/api.test.mjs                 # node:test + app.listen(0) + fetch 真实 HTTP，28 个用例
```

分层：`routes` 只做鉴权 / 角色守卫与 HTTP 适配 → `services` 负责归属、状态机、事务与业务校验 → `db` 提供同步 SQL 与事务/审计。统计与时间/名额纯函数直接复用前端 `src/utils/activityRules.js`、`status.js`（无 uni / DOM 依赖），种子直接复用 `src/data/seed.js`，**因此部署 server 时需保留仓库根 `src/data/`、`src/utils/` 这三个纯 ESM 模块**（或后续把它们复制进 server）。未改动任何前端文件。

### 7.1 数据库表（SQLite）

- `users`：id PK、name、role（student/organizer/admin）、account UNIQUE、password_hash、student_id、college、major_class、phone、organizer_name、avatar_text、created_at；另扩展 `major / subtitle / organization / title` 以完整还原前端 user 形状（无这些列前端资料会缺字段）。
- `activities`：id PK + 前端全部字段一一映射（snake_case 列 → mapper 转 camelCase）、organizer_id → users(id)、capacity / audit_required / status CHECK、description / highlights / notices / cover 存 JSON TEXT（`JSON.stringify` / `JSON.parse`）、reject_reason、created_at、updated_at、views 默认 0；索引 status / organizer_id / category。
- `registrations`：id PK；activity_id → activities(id) `ON DELETE CASCADE`；user_id → users(id) `RESTRICT`；name / student_id / college / major_class / phone / remark / status CHECK / checked_in / created_at / reviewed_by / reviewed_at / review_reason / checked_in_at / checked_in_by / cancelled_at / checkin_code；索引 activity_id、user_id、(activity_id,status)、(user_id,activity_id)。
- `favorites`：PRIMARY KEY(user_id, activity_id)，两外键 `ON DELETE CASCADE`，created_at；索引 activity_id。
- `audit_logs`：id INTEGER PK AUTOINCREMENT、actor_id、action、entity_type、entity_id、detail(JSON 文本)、created_at；索引 (entity_type, entity_id)、actor_id。
- 连接参数：`PRAGMA journal_mode=WAL`（实测返回 wal）、`PRAGMA foreign_keys=ON`、`PRAGMA busy_timeout=5000`。建表 `CREATE TABLE IF NOT EXISTS` 在模块加载时幂等执行；`resetDemoData` 在单个 `BEGIN IMMEDIATE … COMMIT` 事务里完成清空 + 重灌（失败整体回滚）。时间一律存为带 `+08:00` 的 ISO 字符串（与前端种子一致）；新记录 ID 带随机后缀避免同毫秒碰撞。
- 审计动作：`activity.create / update / submit / review.approve / review.reject / publish / offline / delete / favorite / unfavorite`；`registration.create / cancel / review.approve / review.reject / checkin / cancel_checkin`。重置与登录不记审计。

---

## 8. 测试

```bash
cd server
npm test
# 等价： node --test tests/  或  node --test tests/api.test.mjs
```

实际输出（Node v26.13.0，本机 2026-12-24）：`tests 28 / pass 28 / fail 0`，约 2 秒；首次输出 `[db] 首次启动：已初始化演示种子数据（14 个活动 / 544 条报名 / 3 条收藏）`。

- 测试在导入 app 之前设置 `process.env.DB_FILE = <os.tmpdir()>/campus-api-test-*/test.sqlite`、`NODE_ENV=test` 与测试 `JWT_SECRET`，使用独立临时 SQLite 文件，不触碰 `server/data`；`before` 用 `app.listen(0, '127.0.0.1')` 起真实 HTTP 服务并用全局 `fetch` 调用；每个用例 `beforeEach` 调 `POST /api/demo/reset` 重置种子；`after` 关闭 server、关闭数据库并删除临时目录。不使用任何未声明的测试库（仅 node:test / node:assert / node:fs / node:os / node:path / jsonwebtoken / bcryptjs）。
- 覆盖（用例标题见 tests/api.test.mjs）：health 信封；三角色演示登录 user 深等于 DEMO_USERS 且不泄露散列；bcrypt 密码登录成功 / 错误统一 401 / 角色不符 / 未知角色；me / logout / 缺失、非法、过期、错误密钥、不存在用户的 token；bootstrap 游客 / 学生 / 组织者 / 管理员数据范围与去重；活动列表 category / keyword（含 LIKE 通配符转义）/ status / mine 权限；活动详情可见性、views 递增与 stats 权限；收藏 toggle 幂等 / 非学生 403 / 非 published 409；报名校验（角色、published、token 资料优先、手机号、remark 截断、免审核直接 approved）；名额 pending 占位、满额、取消释放、重报；时间窗口已结束 / 已截止 / 已开始；取消报名本人 / 状态 / 截止 / 已签到 / 已驳回；取消与驳回后重报；单条审核 approve / reject 必填原因 / owner vs admin vs 越权；批量审核预校验、部分成功、全成功、重复提交、越权逐条失败；签到错误码 400 / 成功 / 重复 409 / 人工核销 / 撤销签到 / pending、cancelled、rejected 状态限制；活动完整生命周期草稿→提交→驳回→编辑→重提→通过→发布→学生可见→下线；提交校验 19 种非法输入与归一化；编辑限制与管理员改归属；审核 / 发布 / 下线越权与非法状态；删除 pending 禁止、warning、级联清理报名与收藏（含 removedRegistrations 与 validCount 差异）；报名列表 /my、范围、状态、关键字；overview 与前端 computeOverview 深等于（组织者、管理员、organizerId 过滤、无数据）；重置保留账号与 hash、关闭开关；404、非法 JSON、数组 body、CORS 头；用户 bcrypt cost=10 与签到码 6 位唯一、FK 生效、审计日志、WAL。
- 另外做了一次真实启动冒烟：用临时 `DB_FILE` 运行 `node src/index.js`，`GET /api/health`、演示登录、`/api/bootstrap` 正常后终止进程（不留后台进程）。

---

## 9. SQLite 默认运行 与 MySQL 8 生产迁移

**当前实现**：默认就是真实 SQLite 文件库，无需切换即可完整运行与持久化（重启后数据仍在；可用 `DB_FILE` 指向任意位置）。本地验证选择 SQLite 的原因：本机 MySQL57 服务处于 STOPPED 且无可用 `mysql.exe` / 管理员权限，无法依赖外部 MySQL 做自动化验证；Node 26 内置 `node:sqlite` 零原生依赖、零外部服务即可真实执行 SQL、事务、外键与约束。

**MySQL 8 DDL**：`server/sql/schema.mysql.sql` 提供可执行的核心 5 表建表脚本：`users`、`activities`、`registrations`、`favorites`、`audit_logs`，含 `utf8mb4 / utf8mb4_0900_ai_ci / InnoDB`、ENUM / CHECK、JSON 列、`DATETIME(3)`、外键（活动 → 用户 RESTRICT；报名 → 活动 CASCADE、用户 RESTRICT、审核人 / 签到人 SET NULL；收藏双 CASCADE）、索引与中文 `COMMENT`。执行：`mysql -u root -p --default-character-set=utf8mb4 < server/sql/schema.mysql.sql`（建议 MySQL 8.0.16+）。**该 DDL 未在本机 MySQL 实例上实际执行**（环境限制），仅按 MySQL 8 语法编写；上线前请在可用的 MySQL 8 上跑一遍并配合迁移脚本验证。

**从 SQLite 原型迁到 MySQL 的路径**（当前工程未内置 MySQL 驱动 / 未实现自动双写，需按下述改造）：

1. 建库建表：执行 `schema.mysql.sql`（核心 5 表；如后续需要通知、上传、审计归档等可再扩展表）。
2. 数据访问层替换：`src/db.js` 现用同步 `DatabaseSync`（`get/all/run` + `transaction(fn)`）。生产改为 `mysql2/promise` 连接池：`get/all/run` 变 `async`，`transaction` 改为取连接 `beginTransaction / commit / rollback` 并透传连接；`services/*` 与 `routes/*` 需相应改成 `async/await` 并在 Express 4 中包 `asyncHandler`（或将 `app` 升到可自动捕获 rejected Promise 的封装）。业务规则、校验、状态机、统计函数无需改变。
3. 时间转换：SQLite 存的是 `...T...+08:00` ISO 字符串；MySQL 版为 `DATETIME(3)`。导入种子 / 历史数据时把 ISO 解析为 `YYYY-MM-DD HH:mm:ss.SSS`（建议统一 UTC 写入，读取时序列化回 +08:00 ISO 以保持前端契约）；`checkinCode` 与所有时间字段在 SQL 层的比较方式同步调整。
4. JSON 列：`cover/description/highlights/notices` 与 `audit_logs.detail` 在 SQLite 是 JSON 文本，在 MySQL 用原生 JSON；`mysql2` 默认会解析 JSON，mapper 中 `parseJson` 对已是对象的值应做直通；写入保留 `JSON.stringify` 亦可。
5. 种子 / 演示数据：生产不要导入演示报名的辅助账号与 544 条种子报名；仅迁移真实用户与业务数据。`resetDemoData` 仅用于演示环境，生产应设 `ALLOW_DEMO_RESET=false`。
6. 连接与运维：设置连接池 `charset: 'utf8mb4'`、时区 `timezone: 'Z'`、事务隔离与重试；开启慢查询与定期备份（SQLite 阶段可直接复制 `campus.sqlite` 或 `sqlite3 .backup`）。
7. 验证：在可用 MySQL 8 上重跑 `tests/api.test.mjs`（将测试环境切到 MySQL 测试库后逐项回归）与 `schema.mysql.sql` 建表 / 外键 / 事务并发报名验证。

---

## 10. 已知边界与限制（如实说明）

- **单机演示级后端**：无 Redis / 内存缓存、无消息队列、无 refresh token / token 黑名单 / 吊销、无登录限流验证码、无文件上传（封面是前端渐变/emoji 对象，非图片文件）、无微信登录 / 短信 / 邮件通知 / 支付、无多租户与细粒度 RBAC（仅 student / organizer / admin 三角色 + owner 校验）。真实上线请加网关限流、HTTPS、密钥托管、日志脱敏与监控。
- **演示登录端点** `{role}` 不要求密码，只适合本地演示 / 原型；生产接入前应删除或加开关关闭。演示统一密码 `Campus@2026` 亦应替换。
- **MySQL 切换未自动化**：见第 9 节；当前运行代码为 SQLite 方言（`rowid`、`BEGIN IMMEDIATE`、`sqlite_sequence` 等），仅在 SQLite 上验证；`schema.mysql.sql` 未在 MySQL 实例上实测。
- **多进程部署**：DatabaseSync 同步执行 + WAL + busy_timeout + `BEGIN IMMEDIATE` 可挡住写并发（并发报名名额检查在事务内），但整库写入串行且没有跨进程房间 / 推送；高并发生产请按第 9 节切 MySQL 并加连接池 / 负载均衡。`:memory:` 不支持跨进程共享。
- **分页**：活动与报名列表当前不分页（演示数据量小）；数据量大时应在 `GET /api/activities`、`GET /api/registrations` 增加 `page/pageSize`。
- **上传 / 图片**：封面为 JSON 配置（gradient / accent / emoji / kicker / pattern）；若以后需要真实图片，需另加对象存储与上传接口。
- **可选字段**：`reviewedAt / reviewedBy / reviewReason / checkedInAt / checkedInBy / cancelledAt / rejectReason / warning` 仅在存在 / 非空时出现（与前端可选字段用法一致）；撤销签到后 `checkedInAt / checkedInBy` 被清除（响应中省略）。前端若用严格 `=== null` 判断，请改用 falsy 判断或自行规范化。
- **views**：只有成功读取 `published` 活动详情才 +1；组织者草稿 / 待审核预览不计。前端接入时注意不要与本地 `incrementViews` 叠加。
- **种子依赖前端目录**：`server/src/seed-data.js`、`utils/rules.js` 通过相对路径导入仓库根的 `src/data/seed.js`、`src/data/users.js`、`src/utils/activityRules.js`、`src/utils/status.js`；若单独拷贝 `server` 目录到别处运行，需要同时带上这些前端纯模块（否则启动报找不到模块）。这样做是为了保证与前端种子 / 统计口径永远同源。
- **测试环境**：`npm test` 依赖 Node 可用的 `node:test` 与全局 `fetch`（Node ≥18/22 自带）；临时 SQLite 文件放在系统临时目录，已覆盖正常关闭与清理；未做真实浏览器 / 前端页面联调（仅按前端 store / 契约对齐接口与文案），也未做压力 / 并发基准（仅验证事务内占位逻辑与 28 个功能集成用例）。
- **未在 Windows 以外平台实测**：开发与验证均在当前 Windows + 本机 Node v26.13.0 环境；代码本身跨平台（路径用 node:path）。
