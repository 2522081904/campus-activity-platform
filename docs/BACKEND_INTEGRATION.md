# 拾光校园 · 后端接入说明

> 更新日期：2026-12-24（Asia/Shanghai）。本文说明 `server/` 真实后端如何被前端接入，以及本地数据流、鉴权、测试、MySQL 迁移路径与安全边界。完整 REST API 表、请求示例与字段契约见 [server/README.md](../server/README.md)；真实后端浏览器联调结果见 [BACKEND_QA_REPORT.md](BACKEND_QA_REPORT.md)。

## 1. 当前形态

- 后端位于 `server/`：**Express 4 + Node 内置 `node:sqlite`（DatabaseSync）+ jsonwebtoken + bcryptjs + cors**，提供前缀为 `/api` 的 REST API，默认监听 `http://127.0.0.1:3000`。
- 运行时默认使用**真实 SQLite 文件库**：`server/data/campus.sqlite`（已加入 `.gitignore`），开启 WAL、外键与 `busy_timeout=5000`。首次以空库启动自动建表，并在事务内导入种子：**14 个活动 / 544 条报名 / 3 条收藏 / 93 个用户**（3 个演示账号 + 5 个辅助组织者 + 85 个辅助报名同学）；已有用户的库不会重复播种。
- `server/sql/schema.mysql.sql` 提供 MySQL 8 生产迁移 DDL，但本机 MySQL 5.7 服务停止且无可用客户端，**该 DDL 未在真实 MySQL 上执行**；当前代码未内置 MySQL 驱动、未实现自动双写，运行时仅验证 SQLite。
- 版本要求：后端 **Node.js ≥ 22.5**（`node:sqlite` 自 22.5 引入，本机验证 v26.13.0）；前端构建沿用项目根依赖与 Node.js ≥ 18 环境。

## 2. 启动与配置

```bash
# 终端 1：后端依赖只在 server/ 内安装（根脚本不会代为安装）
cd server
npm install
npm start              # 或 npm run dev（node --watch）；也可在根目录 npm run dev:server
# 终端 2：项目根目录启动前端
npm install
npm run dev:h5         # Vite 默认 5173；若占用自动递增，以终端输出为准
```

- 前端默认 `API_BASE=http://127.0.0.1:3000/api`。根 `.env.local`（已被 `.gitignore` 忽略）可覆盖；根 `.env.example` 提供样例并通过 `!.env.example` 白名单保留。
- 后端环境变量写在 `server/.env`（参考 `server/.env.example`，服务启动时由 Node 内置 `process.loadEnvFile` 读取；已有进程环境变量优先）：

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PORT` | `3000` | 监听端口（1–65535，非法值回退 3000） |
| `HOST` | `127.0.0.1` | 绑定地址；真机 / 局域网访问可设 `0.0.0.0`（注意防火墙与暴露风险） |
| `JWT_SECRET` | 仅开发用固定值 | **生产必须改为足够长的随机字符串**（如 `openssl rand -hex 32`）；未设置时启动会告警 |
| `JWT_EXPIRES_IN` | `2h` | JWT 有效期（jsonwebtoken `expiresIn` 语法） |
| `DB_FILE` | `server/data/campus.sqlite` | SQLite 文件路径；相对路径按启动 cwd 解析；`:memory:` 仅测试 / 临时 |
| `CORS_ORIGIN` | 未设置 / `*` | 默认允许任意来源；多个来源用英文逗号分隔，生产建议配置白名单 |
| `ALLOW_DEMO_RESET` | `true` | 设为 `false` 时 `POST /api/demo/reset` 返回 403「演示数据重置已关闭」 |
| `REQUEST_LOG` | `on` | 设 `off` / `false` 可关闭请求日志；`NODE_ENV=test` 时自动关闭 |
| `ENV_FILE` | `server/.env` | 可选：指定其他 env 文件路径 |

前端构建期变量（Vite 注入，修改后需重启开发服务器或重新构建）：

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `VITE_API_BASE` | `http://127.0.0.1:3000/api` | REST 根地址；去掉末尾 `/`；后端端口或域名变化时修改 |
| `VITE_API_TIMEOUT` | `5000` ms | 普通请求超时，最小 500 ms |
| `VITE_API_PROBE_TIMEOUT` | `1200` ms | 启动时 `/api/health` 探测超时，最小 300 ms |

## 3. 前端请求层与 `dataMode` 双模式

- `src/api/client.js` 用 `uni.request` 封装跨端请求：导出 `API_BASE`、`API_TIMEOUT`、`PROBE_TIMEOUT`、`TOKEN_KEY = 'shiguang-campus-token'` 及 `request / get / post / put / del`。请求自动带 `Content-Type: application/json` 与 `Authorization: Bearer <token>`；统一信封 `{code:0,msg:'success',data}` 解包为 `data`，HTTP 非 2xx、业务码非 0 或网络失败 reject 带 `message / status? / code? / isNetwork?` 的 Error。
- Pinia store `useAppStore` 新增 `dataMode: 'local' | 'api'`（初始 `local`）。`init()` 先从本地 `shiguang-campus-v1` 恢复或生成种子，然后触发 `startApiProbe()`；测试可通过 `globalThis.__SHIGUANG_FORCE_LOCAL__ = true` 或在 Node 环境设置 `SHIGUANG_LOCAL_MODE=1` 强制本地模式。
- 探测：每次应用加载只发一次 `GET /api/health`（约 1.2s 超时）。成功 → `dataMode = 'api'` → `GET /api/bootstrap` 水合 `currentUser / activities / registrations / favorites / serverTime` 并回写本地快照；失败 / 超时 → 保持 `local`，使用本地种子。后端恢复后**刷新页面**即可重新探测。
- API 模式登录：`loginAs(role)` 等待未完成的探测后，调用 `POST /api/auth/login {role}`，将返回的 JWT 写入 `shiguang-campus-token`，再 `syncFromServer()`。若登录请求本身遇到网络错误（`err.isNetwork`），会切回 `local` 并继续本地登录；业务错误（如密码 / 角色错误）则返回 `{ok:false,message}`，不静默回退。
- API 模式写操作：收藏、报名 / 取消、活动保存 / 提交 / 审核 / 发布 / 下架 / 删除、报名审核（含批量）、签到 / 撤销签到均调用 REST，成功后 `syncFromServer()` 重新水合并回写本地缓存。写请求失败（包括后端中途不可达、401 / 403 / 409 等）会返回 `{ok:false,message}` 提示，**不会在用户不知情时改写本地种子数据**；报名、重置等操作已按此实现。
- API 模式重置 `POST /api/demo/reset` 需要有效登录 token；失败返回错误，不会假装成功。本地 fallback 模式 `resetDemoData()` 只重置本机 `initSeed(now)` 并退出登录。
- 本地存储键：`shiguang-campus-v1` 保存活动 / 报名 / 收藏 / currentUser 快照；`shiguang-campus-token` 单独保存 JWT。H5 落浏览器 storage，小程序落微信本地存储。
- 本地 fallback 触发场景：后端未启动或不可达、探测超时、静态在线站（GitHub Pages 无后端，请求本机 3000 失败）。此时前端仍可完成三角色协作，但数据只在该设备，不与后端同步。

## 4. 数据流

```text
uni-app 页面（H5 / 微信小程序）
        │ action / state / getters
        ▼
Pinia store · src/store/app.js（dataMode: 'local' | 'api'）
        │
        ├─ init() → GET /api/health（PROBE_TIMEOUT ≈ 1.2s）
        │      ├─ 可达 → dataMode='api' → GET /api/bootstrap → 页面状态
        │      │        └─ 写操作 → api/client.js（uni.request + Bearer JWT）
        │      │                 → Express routes（/api/auth、/api/activities、/api/registrations、/api/stats、/api/bootstrap、/api/demo/reset …）
        │      │                 → services（角色 / 归属校验、状态机、事务、审计）
        │      │                 → db.js（node:sqlite DatabaseSync、WAL、外键、BEGIN IMMEDIATE）→ server/data/campus.sqlite
        │      │                 → 成功后 GET /api/bootstrap 重新水合 → 回写本地缓存
        │      └─ 不可达 / 超时 → dataMode='local'
        │               └─ data/seed.js + utils/activityRules.js → uni storage（shiguang-campus-v1）
```

统计与名额计算复用无 uni / DOM 依赖的前端纯函数 `src/utils/activityRules.js`、`status.js`；后端种子直接复用 `src/data/seed.js`、`src/data/users.js`。因此部署 `server/` 时需保留仓库根这些纯 ESM 模块（单独拷贝 `server/` 会启动失败，除非一并带上它们）。

## 5. API 前缀、响应约定与端点速览

- 所有接口以 `/api` 为前缀；成功为 HTTP 200 + `{code:0,msg:'success',data}`，失败为对应 HTTP 状态码 + `{code:<httpStatus>,msg:'中文原因',data:null}`。常见状态码：400 参数 / 签到码 / JSON 校验失败，401 未登录或 token 失效，403 角色不符 / 越权 / 重置关闭，404 不存在，409 状态机冲突 / 重复报名 / 名额已满，413 请求体超过 1MB，500 未预期异常。
- 完整端点、请求体与返回字段见 [server/README.md](../server/README.md) 第 5 节；分组如下：

| 分组 | 端点（均在 `/api` 下） | 说明 |
| --- | --- | --- |
| 系统 / 鉴权 | `GET /health`、`POST /auth/login`、`GET /auth/me`、`POST /auth/logout`、`GET /bootstrap`、`POST /demo/reset` | health 公开；login 支持 `{role}` 演示登录与 `{account,password,role?}` 密码登录；bootstrap 按当前身份返回可见快照；reset 需登录 |
| 活动浏览 / 收藏 / 统计 | `GET /activities`、`GET /activities/:id`、`POST /activities/:id/favorite`、`GET /activities/:id/stats`、`GET /stats/overview`（别名 `/organizer/overview`） | 列表 / 详情按角色范围过滤；收藏仅学生；统计仅组织者 / 管理员（owner 或 admin） |
| 活动管理 | `POST /activities`、`PUT /activities/:id`、`POST /activities/:id/submit`、`.../review`、`.../publish`、`.../offline`、`DELETE /activities/:id` | 新建 / 编辑限草稿或被驳回；审核仅管理员；发布 / 下架 / 删除限 owner 或管理员；删除级联清理报名与收藏 |
| 学生报名 | `POST /activities/:id/register`、`GET /registrations/my`、`POST /registrations/:id/cancel` | 仅学生本人；报名占位在事务内完成；取消释放名额 |
| 审核 / 签到 | `GET /registrations`、`POST /registrations/:id/review`、`POST /registrations/batch-review`、`POST /registrations/:id/checkin`、`POST /registrations/:id/cancel-checkin` | 仅对应活动 owner 或管理员；单条审核 / 签到返回 registration，批量审核返回 `{ok,successCount,failed,results,message}` |

## 6. 鉴权、账号与核心业务规则

- **JWT**：`Authorization: Bearer <token>`；payload 为 `{sub: userId, role}` 加 `iat / exp`，默认 2h；无状态，不维护黑名单或 refresh token。服务端每次按 `sub` 查库取当前用户，缺失 / 非法 / 过期 / 用户不存在均 401；`logout` 仅返回成功，客户端自行清除 token。
- **RBAC 与归属**：`authRequired` / `optionalAuth` / `requireRole` 做登录与角色守卫；`owner` 指组织者须满足 `activity.organizerId === user.id`，管理员可审核 / 管理全部；详情、报名列表、统计与审核等接口在 service 内再次校验归属与状态。
- **演示账号（仅本地演示）**：

| 角色 | 姓名 | account | 密码 | 说明 |
| --- | --- | --- | --- | --- |
| 学生 `student` | 林知夏 | `2026010218` | `Campus@2026` | 初始 4 条报名、3 个收藏 |
| 组织者 `organizer` | 顾言 | `guyan` | `Campus@2026` | 名下 8 个活动覆盖 6 种状态 |
| 管理员 `admin` | 周老师 | `zhoulaoshi` | `Campus@2026` | 可审核活动、查看全部数据 |

  当前前端登录页仍只有角色卡片一键入口与游客入口；API 模式点击卡片后由前端调用 `POST /api/auth/login {role}`（演示端点，不要求密码）取得 JWT。账号密码登录 `POST /api/auth/login {account,password,role?}` 使用 bcryptjs 真实比对（cost 10，错误统一 401「账号或密码不正确」），供 API 调试 / curl 验证，前端暂无密码表单。辅助账号使用随机散列，不能用统一演示密码登录。**生产必须移除或关闭演示一键登录端点并替换演示密码。**
- **API 报名规则**：`POST /api/activities/:id/register` 的姓名、学号、学院、专业班级一律取自 token 对应用户资料（忽略请求体同名字段以防冒名）；手机号可覆盖（`/^1[3-9]\d{9}$/`），备注截断 200 字。`pending`、`approved`、`checked_in` 均占名额；`rejected`、`cancelled` 释放。状态流转：`pending → approved / rejected`，`approved → checked_in`；签到码为全局唯一的 6 位数字（100000–999999），签到传非空 `code` 时须完全匹配，不传 / 空串视为人工核销；撤销签到仅 `checked_in → approved`。
- **活动删除与重置**：删除仅允许 `draft / rejected / approved / offline / published`，`pending_review` 禁止；事务内清理该活动全部报名与收藏并写审计日志。`POST /api/demo/reset` 需登录，清空 `favorites / registrations / activities / audit_logs` 后保留 users 并重灌种子；`ALLOW_DEMO_RESET=false` 返回 403；无状态旧 token 在过期前仍有效，前端在成功后清除本地 token。
- **并发与事务**：报名在 `BEGIN IMMEDIATE` 事务内检查名额、重复报名并插入，避免超卖；重置与删除在事务内完成，失败回滚；SQLite 开启 WAL 与外键。

## 7. 测试与联调证据

| 验证项 | 方式 / 范围 | 结果 |
| --- | --- | --- |
| 后端集成测试 | `npm test`（或根 `npm run test:server`）；`node:test` 真实 HTTP + 独立临时 SQLite，不触碰 `server/data` | ✅ 28/28 通过，约 2 秒（Node v26.13.0） |
| Store 自检 | `npm run test:store`；mock uni 存储直接运行 store（本地 fallback 模式） | ✅ 63/63 通过 |
| 前端构建 | `npm run build:h5`、`npm run build:mp-weixin`（接入后重建） | ✅ 均通过；小程序仅验证编译产物 |
| 前端 H5 端到端回归（历史） | Playwright-core 无头 Edge；**接入真实后端前的最终构建，本地 / 离线回退模式** | ✅ 47/47 检查点通过，0 console / pageerror / requestfailed（详见 [QA_REPORT.md](QA_REPORT.md)） |
| 真实后端联调 QA | H5 静态预览 4178 + 后端 3000；Edge 159 headless 390×844，真实浏览器联调 | ✅ **10/10 检查点 PASS，0 FAIL**（见 [BACKEND_QA_REPORT.md](BACKEND_QA_REPORT.md)） |

后端 28/28 覆盖认证 / 角色、活动全生命周期、报名名额 / 并发 / 驳回 / 签到 / 撤销 / 收藏 / 统计 / 重置 / 403 等；联调 QA 的 10 项覆盖自动探测与登录、学生 UI 报名写回 SQLite、组织者审核写回、管理员审核（通过 / 驳回）写回、组织者工作台同步与断网回退，但不等于全部页面在 API 模式下的逐项 UI 回归。两套用例不混算。详细范围与限制见 [TEST_REPORT.md](TEST_REPORT.md) 与 [BACKEND_QA_REPORT.md](BACKEND_QA_REPORT.md)。

## 8. 从 SQLite 到 MySQL 8 的生产迁移路径

**现状**：运行时默认 SQLite，已验证 SQLite 上的真实 SQL、事务、外键与 WAL。`server/sql/schema.mysql.sql` 是 MySQL 8 DDL（5 张核心表 `users / activities / registrations / favorites / audit_logs`，含 `utf8mb4` / `InnoDB` / ENUM / CHECK / JSON / `DATETIME(3)` / 外键 / 索引），但未在真实 MySQL 执行；本机 MySQL 5.7 停止，无 `mysql.exe` 或管理员权限，故未做 MySQL 验证。

迁移步骤（当前工程未内置 MySQL 驱动 / 自动双写，需按此改造）：

1. 在可用 MySQL 8（建议 8.0.16+）建库并执行 `server/sql/schema.mysql.sql`。
2. 替换数据访问层：`src/db.js` 现在使用同步 `DatabaseSync`（`get/all/run` + `transaction(fn)`）；生产改用 `mysql2/promise` 连接池，`get/all/run` 异步化，`transaction` 取连接后 `beginTransaction / commit / rollback` 并透传连接；`services/*` 与 `routes/*` 改为 `async/await`，并在 Express 4 中包 `asyncHandler` 或等价封装。业务校验、状态机、统计纯函数无需改变。
3. 时间转换：SQLite 存 `...+08:00` ISO 字符串，MySQL 用 `DATETIME(3)`；迁移时解析并统一时区（建议 UTC 写入，读取序列化回 `+08:00` ISO 以保持前端契约），SQL 中的时间比较与签到码比较同步调整。
4. JSON 列：`cover / description / highlights / notices` 与审计日志 `detail` 在 SQLite 是 JSON 文本，MySQL 可用原生 JSON；`mysql2` 通常已解析 JSON，mapper 的 `parseJson` 对对象做直通。
5. 数据迁移：生产仅迁移真实用户与业务数据，不导入演示辅助账号和 544 条种子报名；生产设 `ALLOW_DEMO_RESET=false`，移除演示登录与统一密码。
6. 运维：连接池设置 `charset: 'utf8mb4'`、`timezone: 'Z'`，配置事务隔离 / 重试 / 慢查询 / 备份与监控；SQLite 阶段可直接备份 `campus.sqlite`（或 `sqlite3 .backup`）。
7. 验证：在真实 MySQL 8 上重跑 `tests/api.test.mjs`（测试环境切到 MySQL 测试库）并验证 DDL、外键、事务并发报名与前端联调。

## 9. 安全注意与已知边界

- **开发默认值不可用于生产**：`JWT_SECRET` 未设置时使用固定开发兜底值并告警，生产必须改为高强度随机密钥并做密钥托管；当前 `JWT_EXPIRES_IN=2h`、无 refresh token / 黑名单 / 吊销 / 登录限流 / 图形验证码。
- **演示端点与密码**：`POST /api/auth/login {role}` 不要求密码，统一密码 `Campus@2026` 仅作演示；生产必须移除或关闭，接入真实账号体系与密码策略。JWT 存在前端 storage（H5 为浏览器存储），需防 XSS 并避免在日志 / 报告输出 token 明文（联调报告只记录长度）。
- **网络面**：默认 `CORS_ORIGIN=*` 仅适合本地演示，生产配置白名单并启用 HTTPS；小程序开发期请求 `http://127.0.0.1:3000` 需在微信开发者工具勾选“不校验合法域名、web-view（业务域名）、TLS 版本以及 HTTPS 证书”，线上必须 HTTPS 且在微信公众平台配置合法 request 域名。
- **未接入能力**：无 Redis / 缓存 / 消息队列、无文件上传 / 对象存储（封面是渐变 / emoji 配置，不是图片文件）、无微信登录 / 订阅消息 / 短信 / 邮件 / 支付、无真实摄像头扫码（签到为 6 位码核验 + 名单人工核验）、无真实注册 / 找回密码；接口未分页，无多进程房间 / 推送 / WebSocket；高并发生产需迁移 MySQL 连接池并做压测。
- **静态在线站**：GitHub Pages 无后端，前端自动进入本地 fallback，数据仅存当前浏览器；完整前后端需在本机按第 2 节启动或自部署后端后再访问。
- **测试边界**：后端 28/28 是 API 层真实 HTTP + 临时 SQLite 自动化；应用联调 QA 为 10/10 项关键链路检查；两者均不是全页面 / 全设备 / 压力基准。微信小程序仅验证过生产构建，未在开发者工具 / 真机实际运行；MySQL 迁移路径未实测；Windows 以外平台未实测。
