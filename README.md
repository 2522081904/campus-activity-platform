<div align="center">

# 🎓 拾光校园

**把每一场校园活动，装进你的口袋。**

拾光校园 · 校园活动服务平台（Campus Activity Platform）

![uni-app](https://img.shields.io/badge/uni--app-Vue%203-2F6BFF?style=flat-square)
![Vue](https://img.shields.io/badge/Vue-3.4-42B883?style=flat-square&logo=vuedotjs&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5.2-646CFF?style=flat-square&logo=vite&logoColor=white)
![Pinia](https://img.shields.io/badge/Pinia-2.1-FFD859?style=flat-square)
![Express](https://img.shields.io/badge/Express-4-000000?style=flat-square)
![SQLite](https://img.shields.io/badge/SQLite-node%3Asqlite-003B57?style=flat-square)
![JWT](https://img.shields.io/badge/Auth-JWT%20%2B%20RBAC-2F6BFF?style=flat-square)
![Platform](https://img.shields.io/badge/Platform-H5%20%7C%20%E5%BE%AE%E4%BF%A1%E5%B0%8F%E7%A8%8B%E5%BA%8F-07C160?style=flat-square)

一套代码同时构建 **H5** 与 **微信小程序** · **uni-app 前端 + Node.js/Express + SQLite 真实后端** · 面向校园场景的活动全流程服务平台

</div>

---

## 📖 项目简介

**拾光校园**是一套面向高校校园场景的活动全流程服务平台。它把“找活动、报名、审核、签到、看数据”串成一条完整闭环：

- 🎓 **学生**：发现心动的讲座、演出、志愿与赛事，收藏、报名、查看签到码、管理自己的报名；
- 🎪 **组织者**：从草稿到上架的全程活动管理，审核报名、现场核销、查看实时数据；
- 🛡️ **院系管理员**：把关活动方案，审核通过或填写原因驳回，守住活动上架前的最后一关。

项目采用 **uni-app + Vue 3 + Vite + Pinia 前端 + Express 4 REST 后端 + SQLite 真实文件持久化**的全栈实现：前端通过 `uni.request` 调用 `/api`，后端以 JWT 鉴权、bcryptjs 密码哈希与角色权限校验（RBAC）守护业务，活动、报名、收藏与审计记录落盘到 `server/data/campus.sqlite`。应用启动时自动探测后端：可用即进入 **API 模式**并拉取服务端快照，不可达时自动回退**本地种子模式**，因此在 GitHub Pages 纯静态托管下仍可零配置演示全部角色协作。

### ✨ 设计目标与亮点

| 亮点 | 说明 |
| --- | --- |
| 📱 移动优先 | 以 375px 为设计基准并兼容 320px+；H5 桌面端以居中 App-shell 呈现，手机与桌面都顺手 |
| 💙 蓝白清爽视觉 | 主色 `#2F6BFF` 搭配蓝白渐变、圆角卡片与统一设计令牌，轻盈、克制、有校园气息 |
| 🔁 跨端一致 | 一套代码构建 H5 与微信小程序；全部使用 `uni.*` API，不直接操作 DOM，纯 CSS 封面双端还原 |
| 👥 完整角色闭环 | 学生、组织者、院系管理员三端围绕同一份实时数据协作；前端登录页保留一键角色演示入口，后端另支持账号密码登录（演示凭据，供 API 调试） |
| 🧩 真实可交互 | 名额占用、重复报名校验、活动状态机、批量审核、签到核销、签到率统计全部真实生效；API 模式写入后端 SQLite，回退模式写入本地存储，刷新页面数据仍在 |
| 🧱 全栈服务端 | Express 4 + Node 内置 `node:sqlite` 真实 SQL 文件库（WAL / 外键 / 事务）；JWT + bcryptjs + cors；REST 写操作后重新水合，前端页面与业务规则保持一致 |

## 🌐 在线体验与界面预览

> **在线体验**：[https://2522081904.github.io/campus-activity-platform/](https://2522081904.github.io/campus-activity-platform/)（已部署到 GitHub Pages 静态站点；如果暂时返回 404，请稍候刷新。）
>
> **在线版为无后端静态预览，自动使用本地演示数据；完整前后端（Express API + SQLite + JWT）请在本机启动或自部署后体验**，步骤见下方“快速开始”与 [后端接入说明](docs/BACKEND_INTEGRATION.md)。

### 📸 界面预览

**登录与多角色个人中心**（`docs/screenshots/`）

| 登录页 · 三角色演示入口 | 我的 · 学生 | 我的 · 组织者 | 我的 · 院系管理员 |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/login.png" width="200" alt="拾光校园登录页" /> | <img src="docs/screenshots/my-student.png" width="200" alt="学生个人中心" /> | <img src="docs/screenshots/my-organizer.png" width="200" alt="组织者个人中心" /> | <img src="docs/screenshots/my-admin.png" width="200" alt="院系管理员个人中心" /> |
| 品牌票根 + 三身份演示卡片 | 林知夏 · 我的报名与签到码 | 顾言 · 组织者快捷入口 | 周老师 · 院系审核台 |

**核心业务页面**

| 活动大厅 | 活动详情 | 活动报名 | 我的收藏 | 组织者工作台 |
| :---: | :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/hall.png" width="150" alt="活动大厅" /> | <img src="docs/screenshots/detail.png" width="150" alt="活动详情" /> | <img src="docs/screenshots/signup.png" width="150" alt="活动报名" /> | <img src="docs/screenshots/favorites.png" width="150" alt="我的收藏" /> | <img src="docs/screenshots/workbench.png" width="150" alt="组织者工作台" /> |
| 搜索 · 分类 · Banner · 分页 | 活动信息与名额进度 | 表单预填与校验 | 学生收藏聚合 | 待办与活动状态管理 |
| **发布 / 编辑活动** | **报名审核** | **数据统计** | **现场签到** | **活动审核（管理员）** |
| <img src="docs/screenshots/editor.png" width="150" alt="发布活动" /> | <img src="docs/screenshots/audit.png" width="150" alt="报名审核" /> | <img src="docs/screenshots/stats.png" width="150" alt="数据统计" /> | <img src="docs/screenshots/checkin.png" width="150" alt="现场签到" /> | <img src="docs/screenshots/review.png" width="150" alt="活动审核" /> |
| 草稿 → 提交审核 | 单条 / 批量通过或驳回 | 报名、签到率看板 | 6 位签到码核验 | 院系把关与驳回原因 |

> 截图共 14 张，由 Playwright 驱动无头 Edge 对最终 H5 构建产物真实渲染生成，存放于 `docs/screenshots/`。

## ✨ 功能特性

### 🎓 学生端

- **活动大厅**：仅呈现已发布活动；支持关键词搜索、7 大分类筛选（讲座 / 文艺 / 体育 / 志愿 / 科技 / 赛事 / 社团）、Banner 推荐位、分页加载与下拉刷新。
- **活动详情**：主题封面、活动时间地点、组织者、报名倒计时、实时报名进度与剩余名额、活动介绍、亮点与参与须知；可收藏 / 取消收藏。
- **我的收藏**：只看自己收藏的活动，随时回到详情；仅学生账号拥有收藏（游客、组织者、管理员不展示学生收藏）。
- **报名表单**：自动预填当前学生资料，校验姓名（至少 2 个字）、学号（6–20 位字母或数字）、手机号（11 位大陆手机号）、所在学院、专业班级，备注可选且最多 200 字。
- **智能报名结果**：活动未开启审核 → 提交即“已通过”；开启“报名需审核” → 进入“待审核”。无论哪种，都会生成专属的 6 位数字签到码。
- **我的报名**：按 全部 / 待审核 / 已通过 / 已签到 筛选并显示数量；查看报名状态说明、驳回原因；已通过时展示现场签到码；可在截止前取消待审核 / 已通过且未签到的报名，名额立即释放；历史记录保留在“全部”中。
- **规则拦截**：重复有效报名、名额已满、报名已截止、活动已开始 / 已结束、活动未发布或已下线等情况都会被阻止并给出明确提示。
- **游客模式**：登录页“先随便逛逛”以游客身份浏览大厅；报名、收藏等操作需返回登录页选择学生身份。

### 🎪 组织者端

- **组织者工作台**：一屏掌握名下活动的待办与状态分布（已发布、待审核、待发布、草稿、已下线等），快速进入发布、报名审核、现场签到与数据统计。
- **发布 / 编辑活动**：填写标题、分类、时间、地点、容量、是否需要报名审核、活动介绍、亮点与须知等；支持**保存草稿**或**直接提交审核**。提交时校验标题字数、分类、时间先后（报名截止 < 开始 < 结束，且截止晚于当前时间）、地点与正整数容量。
- **活动状态管理**：草稿 / 被驳回的活动可继续编辑；被驳回活动显示驳回原因，修改后可重新提交；通过审核后由上架发布，已发布活动可下架或删除；待审核活动锁定不可编辑 / 删除。删除会同步清理该活动的全部报名记录与收藏，若已有有效报名会先提示人数并二次确认。
- **报名审核**：按活动查看待审核报名，支持单条或批量“通过 / 驳回”；驳回必须填写原因并回显给学生；批量操作逐条执行并汇总成功与失败数量，部分失败不影响已成功记录。
- **现场签到**：选择活动后查看报名名单，输入并核验学生出示的 6 位签到码，也支持按名单人工核验；仅“已通过”报名可签到，重复签到或未通过审核会被拦截；已签到可撤销回“已通过”。
- **数据看板**：单活动与整体概览双维度，展示容量、已通过（含已签到）、待审核、已驳回、已取消、已签到人数，以及签到率、名额占用率等核心指标。

### 🛡️ 院系管理员（活动审核）

- **活动审核中心**：登录后直达，集中查看组织者提交的待审核活动及方案详情。
- **通过 / 驳回**：通过 → 活动进入“待发布”，由组织者完成上架；驳回必须填写原因 → 活动进入“已驳回”，组织者可查看原因、修改后重新提交。
- **审核边界清晰**：管理员把关上架前的活动方案，报名审核、现场签到与数据统计由组织者负责；管理员审核通过不等于学生可见。

### 🧰 通用能力

- **演示角色一键登录（演示端点）**：学生 林知夏 / 组织者 顾言 / 院系管理员 周老师；点击登录页身份卡片即可进入各自首页。API 模式下前端调用演示登录端点 `POST /api/auth/login {role}` 获取 JWT，无需输入密码；本地回退模式直接在本地登录，不请求后端。另设游客入口。该端点与统一演示密码 `Campus@2026` 仅用于本地演示，生产必须关闭或替换。
- **角色化导航**：登录后自动进入角色首页（学生 → 活动大厅、组织者 → 工作台、管理员 → 活动审核）；底部毛玻璃导航随角色变化（学生：大厅 / 收藏 / 我的；组织者：工作台 / 发布 / 数据 / 我的；管理员：活动审核 / 我的）。
- **双模式持久化**：API 模式下经 REST 完成写操作并由后端写入 SQLite 文件，同时把快照缓存到 `uni.setStorageSync("shiguang-campus-v1", …)`，JWT 存于 `shiguang-campus-token`；后端不可达时回退本地种子模式，每次变更写入本机 storage，刷新或重新打开后自动恢复。
- **重置演示数据**：在“我的”页一键重置；API 模式需已登录，调用 `POST /api/demo/reset` 清空活动、报名、收藏并重灌种子（保留用户账号），`ALLOW_DEMO_RESET=false` 时返回 403；本地回退模式清空本机改动并重建种子，均退出登录。API 重置失败（后端不可达 / 登录失效 / 开关关闭）会提示错误，不会假装成功。
- **友好反馈**：所有业务 action 失败均返回 `{ ok: false, message }` 而非抛出异常，页面通过 Toast / 弹窗给出可读的原因。

## 🔄 核心业务流程与规则

### 活动生命周期

~~~mermaid
stateDiagram-v2
    [*] --> draft: 组织者新建并保存草稿
    [*] --> pending_review: 新建并直接提交审核
    draft --> pending_review: 提交审核（校验完整信息）
    pending_review --> approved: 院系管理员通过
    pending_review --> rejected: 院系管理员驳回（必填原因）
    rejected --> draft: 修改后保存草稿
    rejected --> pending_review: 修改后重新提交
    approved --> published: 组织者上架发布
    published --> offline: 组织者下架
~~~

- **只有 `published` 的活动才会出现在学生大厅与收藏中**，也才接受新报名。`approved` 仅代表“审核通过、待发布”，学生仍看不到。
- **可编辑状态仅 `draft` / `rejected`**；被驳回活动重新编辑保存为草稿会清除旧的驳回原因。`pending_review`、`approved`、`published`、`offline` 均不可编辑（已下线活动不支持再次编辑，可复制内容后新建）。
- **删除**：`draft` / `rejected` / `approved` / `offline` / `published` 均可删除（已发布的会先下架）；`pending_review` 不可删除。删除会同步移除该活动的全部报名记录与收藏，若存在有效报名会返回警告人数。
- **下架**：`published → offline`，已有的报名记录保持原状态，但活动不再接受新报名，并提示组织者通知已报名的同学。
- 种子活动的时间以生成当天为基准相对推算，跨天后“报名中 / 已截止 / 已结束”等状态会自然变化，可在“我的 → 重置演示数据”刷新。

### 报名状态与名额占用

| 状态 | 含义 | 占用名额 | 学生可取消 | 说明 |
| --- | --- | :---: | :---: | --- |
| `pending` 待审核 | 报名已提交，等待组织者审核 | ✅ | ✅ 截止前 | 开启“报名需审核”活动的新报名状态；**待审核也占名额** |
| `approved` 已通过 | 报名成功 / 审核通过，尚未签到 | ✅ | ✅ 截止前且未签到 | 可在“我的报名”查看 6 位签到码，到场核验 |
| `checked_in` 已签到 | 现场核销完成 | ✅ | ❌ | 仅能从 `approved` 核销而来；撤销签到后回到 `approved` |
| `rejected` 已驳回 | 组织者驳回报名（需填原因） | ❌ 释放 | — | 原因记录在 `reviewReason`；仍在本轮报名期内且有名额时可重新报名 |
| `cancelled` 已取消 | 学生在截止前主动取消 | ❌ 释放 | — | 记录保留在“全部”中；截止前且有名额时可重新报名 |

- **名额计算**：`occupied = pending + approved + checked_in`，`remaining = capacity − occupied`。
- **可报名条件**：活动为 `published`，且未结束、未过报名截止、未开始、未满员。
- **状态判定顺序**（`getRemaining`）：非 `published` 显示活动状态 → 已结束 → 已过截止（已开始则“活动进行中”，否则“报名已截止”）→ 名额已满 → 活动已开始 → 名额紧张（剩余名额 ≤ `max(3, ceil(capacity × 10%))`）→ 报名中。
- **重复报名**：同一学生对同一活动只允许存在一条有效报名（`pending` / `approved` / `checked_in`）；取消或被驳回后释放名额，可在报名截止前重新报名。
- **API 报名权威资料**：后端 `POST /api/activities/:id/register` 的姓名、学号、学院、专业班级一律取自 token 对应用户资料（忽略请求体中的同名字段以防冒名）；手机号可按表单覆盖（须为 11 位大陆手机号），备注截断至 200 字。`pending` 照常占名额；状态按 `pending → approved / rejected`、`approved → checked_in`（可撤销回 `approved`）流转；签到码为全局唯一的 6 位数字。

### 报名审核、签到与统计口径

- **报名审核**：只有 `pending` 可被审核；通过 → `approved`，驳回必须填写原因 → `rejected`。待审核本就占用名额，因此“通过”不改变占位总数，“驳回”会立即释放名额。仅该活动的组织者或管理员可操作。
- **取消报名**：仅学生本人、仅 `pending` / `approved`、且当前时间早于报名截止、尚未签到；取消后状态变为 `cancelled` 并立即释放名额。已签到、已取消、已驳回、报名已截止或他人的报名均不可取消。
- **现场签到**：仅 `approved` 且未签到的报名可核销；填写了签到码且与记录的 `checkinCode` 不一致时失败；成功 → `checked_in`，写入签到时间与操作人。`pending` 需先通过审核，`rejected` / `cancelled` / `checked_in` 均不可签到；撤销签到恢复为 `approved`，可再次签到。
- **API 与数据一致性**：报名占位检查与插入在 `BEGIN IMMEDIATE` 事务内完成以防超卖；删除活动在事务内级联清理全部报名与收藏（`validCount` 与含历史记录的 `removedRegistrations` 分开返回）；演示重置在单事务内清空并重灌种子；统计口径前后端共用 `src/utils/activityRules.js`。
- **统计口径**：

| 指标 | 计算口径 |
| --- | --- |
| `approved` 已通过人数 | `status ∈ { approved, checked_in }`，**包含已签到** |
| `pending` 待审核人数 | `status === pending` |
| `checkedIn` 已签到人数 | `status === checked_in` |
| `totalValid` 有效报名 | `approved + pending`（即全部占位人数） |
| `checkinRate` 签到率 | `checkedIn / approved`；`approved = 0` 时为 0；结果 0–1，保留 3 位小数 |
| `fillRate` 名额占用率 | `totalValid / capacity`，封顶 1（0–1，保留 3 位小数） |
| `avgCheckinRate` 平均签到率 | 对范围内 `approved > 0` 的活动，取各自签到率的算术平均 |
| `occupancyRate` 总占用率 | `totalValid / totalCapacity` |

## 🏗 技术栈与架构

| 层次 | 选型 | 说明 |
| --- | --- | --- |
| 跨端框架 | uni-app（`@dcloudio/uni-app` 3.0.0-5030920261208003） | 一套 Vue 3 代码同时构建 H5 与微信小程序 |
| 视图层 | Vue 3.4.21（`<script setup>` 组合式 API） | 响应式数据驱动，页面只关注交互与呈现 |
| 状态管理 | Pinia 2.1.7（`defineStore("app")`） | 单一全局 store：登录态、活动、报名、收藏与全部业务 action |
| 构建工具 | Vite 5.2.8 + `@dcloudio/vite-plugin-uni` | 开发热更新、生产构建；别名 `@` 指向 `src` |
| 样式方案 | 原生 CSS + CSS 变量设计令牌 | 无 UI 组件库、无 Sass/Less、无外部字体、图标库与图片依赖 |
| 网络层 | `src/api/client.js`（`uni.request` 封装） | `API_BASE` 默认 `http://127.0.0.1:3000/api`，可被 `VITE_API_BASE` 覆盖；统一响应解包、超时与错误处理，token 自动附带 `Authorization: Bearer` |
| 后端运行时 | Node.js ≥ 22.5 + Express 4 | 独立包位于 `server/`；REST API 前缀 `/api`，分层 routes → services → db；JWT（jsonwebtoken）+ bcryptjs + cors |
| 数据持久化 | Node 内置 `node:sqlite`（DatabaseSync） | 真实 SQL 文件库，默认 `server/data/campus.sqlite`，WAL 模式、外键开启、事务与审计日志；首次空库自动播种 |
| 回退持久化 | uni storage（`setStorageSync` / `getStorageSync`） | API 可达时缓存快照；后端不可达时进入本地种子模式，键名 `shiguang-campus-v1`，H5 落浏览器本地存储、小程序落微信本地存储 |
| 自检与 QA | Node.js 断言脚本 + node:test + Playwright-core（无头 Edge） | `npm run test:store` 63 项、`npm run test:server` 28 项；既有 H5 构建通过无头 Edge 端到端回归 47/47；真实 API 模式浏览器验证见下文 |

### 架构与数据流

~~~text
pages/*.vue  （uni-app Vue 3 页面：登录、大厅、详情、报名、收藏、我的、工作台、编辑、审核、签到、统计）
        │  调用 action / 读取响应式 state、getters
        ▼
Pinia store · src/store/app.js  （登录与角色、浏览收藏、报名与取消、活动状态机、报名审核、签到、统计；dataMode: 'api' | 'local'）
        │  init() 自动探测：GET /api/health（约 1.2s 超时）
        ├──▶ API 可达 → dataMode='api'，GET /api/bootstrap 水合
        │        │  写操作全部走 REST，成功后重新 syncFromServer()
        │        ▼
        │   src/api/client.js（uni.request 封装，token 存 shiguang-campus-token）
        │        ▼
        │   Express REST  /api  （cors → json → 路由 → 鉴权/RBAC → 统一错误）
        │        ├──▶ routes/*       auth / system / activities / registrations / stats
        │        ├──▶ services/*     归属校验、状态机、批量审核、事务与审计日志
        │        └──▶ node:sqlite    server/data/campus.sqlite（WAL / 外键 / 事务）
        │
        └──▶ 后端不可达 → dataMode='local'，回退本地种子模式
                 ├─▶ utils/activityRules.js   纯函数：getRemaining / computeStats / computeOverview
                 ├─▶ data/seed.js             initSeed(now)：按当前时间动态生成种子数据
                 ├─▶ data/users.js            DEMO_USERS / ROLE_HOME / ROLE_META（三演示角色）
                 └─▶ uni storage              写入 shiguang-campus-v1，刷新 / 重启后恢复
~~~

**单向数据流**：页面不直接改 store state，而是调用 action；API 模式下 action 调用 REST，写操作成功后再拉取 `/api/bootstrap` 重新水合，Vue 响应式系统把服务端快照推回页面；本地回退模式下 action 完成校验与状态变更后写入 storage。两种模式共用 `utils/activityRules.js` 的纯函数计算名额与统计，因此“待审核占位”“驳回释放”“签到后签到率变化”会在各端即时联动。

### 为什么保留 API 与本地回退双模式？

1. **真实服务端闭环**：`server/` 是独立可运行的 Express + SQLite 后端，JWT 鉴权、bcrypt 密码校验、角色/归属 RBAC、状态机、事务、外键与审计日志真实生效；前端页面无需感知数据来自 SQLite 还是本地种子。
2. **零门槛静态演示**：GitHub Pages 只托管 H5 静态产物，不含后端；探测失败时前端自动回退本地种子模式，活动/报名/收藏保存在当前浏览器，仍可完整演示三角色协作。
3. **边界透明**：默认运行数据库是 SQLite 文件库；`server/sql/schema.mysql.sql` 仅提供 MySQL 8 建表 DDL，本机 MySQL 57 停止，未对真实 MySQL 实例执行；Redis、文件上传、微信登录等仍未接入。接入细节、迁移路径与安全注意见 [后端接入说明](docs/BACKEND_INTEGRATION.md)，完整 API 契约见 [server/README.md](server/README.md)。

### 目录结构

~~~text
campus-activity-platform/
├─ index.html                  # H5 入口（uni-app CLI 要求）
├─ package.json                # 脚本与依赖
├─ vite.config.js              # Vite + uni 插件、@ → src 别名
├─ .env.example                # 前端环境变量样例（VITE_API_BASE 等；经 !.env.example 白名单保留）
├─ src/
│  ├─ main.js / App.vue        # 应用入口；onLaunch 初始化 store
│  ├─ api/client.js            # uni.request 封装、API_BASE、token 存取
│  ├─ manifest.json            # 应用配置（H5 hash 路由、mp-weixin touristappid）
│  ├─ pages.json               # 12 个页面路由、全局样式
│  ├─ store/app.js             # Pinia store：state、getters 与全部业务 actions
│  ├─ data/
│  │  ├─ users.js              # DEMO_USERS / ROLE_HOME / ROLE_META
│  │  └─ seed.js               # initSeed(now)：确定性动态种子数据
│  ├─ utils/
│  │  ├─ activityRules.js      # 纯函数：名额、活动统计、组织者概览
│  │  ├─ status.js             # 分类 / 状态元信息 / 常量
│  │  └─ format.js             # 时间、倒计时、问候、数字格式化
│  ├─ styles/global.css        # 设计令牌、通用类、动效、封面图案
│  ├─ components/              # AppHeader / BottomNav / ActivityCard / StatusBadge / EmptyState / SectionTitle / ProgressBar
│  └─ pages/
│     ├─ login/                # 品牌登录 · 三角色演示入口
│     ├─ hall/ · activity/ · signup/ · favorites/ · my/
│     ├─ organizer/            # workbench / editor / audit / checkin / stats
│     └─ admin/review/         # 院系管理员活动审核
├─ scripts/
│  ├─ store.selftest.mjs       # Store 逻辑自检（63 项断言）
│  └─ ui-smoke.mjs             # 无头 Edge 冒烟脚本（可选）
├─ server/                     # Express 4 REST 后端（独立 npm 包）
│  ├─ README.md                # 后端启动、环境变量、API 表与数据模型
│  ├─ .env.example             # 后端环境变量样例（PORT/HOST/JWT_SECRET/DB_FILE...）
│  ├─ sql/schema.mysql.sql     # MySQL 8 建表 DDL（未在真实 MySQL 实跑）
│  ├─ src/                     # index / app / config / db / auth / routes / services / utils
│  ├─ tests/api.test.mjs       # node:test + 真实 HTTP + 临时 SQLite（28 项）
│  └─ data/.gitkeep            # 运行期 SQLite 文件目录（campus.sqlite* 已忽略）
├─ docs/
│  ├─ FRONTEND_CONTRACT.md     # 前端开发契约
│  ├─ BACKEND_INTEGRATION.md   # 后端接入说明：数据流、鉴权、API、MySQL 迁移路径与安全注意
│  ├─ USER_GUIDE.md            # 用户操作指南（含后端启动与双模式说明）
│  ├─ TEST_REPORT.md           # 测试报告摘要（前端 + 后端）
│  ├─ QA_REPORT.md             # 前端独立 QA 验收报告
│  ├─ BACKEND_QA_REPORT.md     # 后端联调 QA 报告（10/10 检查点 PASS）
│  └─ screenshots/             # 14 张真实 H5 界面截图
└─ dist/                       # 构建产物（由 npm run build:* 生成）
~~~

## ⚡ 快速开始

### 环境要求

- **Node.js ≥ 22.5**（`node:sqlite` 自 22.5 引入；推荐 22 LTS / 26，本机后端验证 **v26.13.0**），npm 随 Node 一同安装即可。
- 无需全局安装 uni-app CLI，所有依赖由项目本地安装；Windows / macOS / Linux 命令一致。
- 仅体验 H5 时只需现代浏览器；调试微信小程序需另装[微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)。
- 后端依赖全部为纯 JS（express@4 / cors / jsonwebtoken / bcryptjs），使用 Node 内置 SQLite，无需安装或启动 MySQL、Redis 等外部服务；首次空库自动建表并播种。

### 1. 全栈本地联调（推荐）

**终端 1：启动后端**（默认 `http://127.0.0.1:3000`，API 前缀 `/api`）

~~~bash
cd server
npm install
npm start
~~~

也可在根目录先执行 `npm install`，再用 `npm run dev:server`（等价于 `npm --prefix server start`，仍需先安装 server 依赖）。后端默认监听 `127.0.0.1:3000`，数据落盘到 `server/data/campus.sqlite`；启动后可用 `curl http://127.0.0.1:3000/api/health` 检查（返回 `db: "sqlite"`）。端口、JWT 密钥、数据库文件、CORS 等可在 `server/.env` 配置，样例见 `server/.env.example`。

**终端 2：启动前端**（根目录）

~~~bash
npm install
npm run dev:h5
~~~

打开终端打印的本地地址（Vite 默认端口 **5173**，被占用会自动递增，以实际输出为准）。页面初始化会自动 `GET /api/health`（约 1.2 秒超时），成功后切换到 `dataMode='api'` 并 `GET /api/bootstrap`；之后登录、收藏、报名、审核、签到、发布等写操作全部走 REST，成功后重新水合。也可 `npm run build:h5` 后用任意静态服务器托管 `dist/build/h5`（如 `npx serve dist/build/h5 -l 4178`，端口按需调整）。

**API 地址配置**：`src/api/client.js` 的 `API_BASE` 默认是 `http://127.0.0.1:3000/api`。如需覆盖，在根目录新建 `.env.local`（已被 git 忽略）并填写：

~~~bash
VITE_API_BASE=http://127.0.0.1:3000/api
~~~

修改后需重启 Vite（生产构建则在构建期注入，需重新构建）。可参考根目录 `.env.example`（含 `VITE_API_TIMEOUT` / `VITE_API_PROBE_TIMEOUT` 等样例）；Store 自检脚本通过 `globalThis.__SHIGUANG_FORCE_LOCAL__=true` 强制本地模式，Node 环境也可设 `SHIGUANG_LOCAL_MODE=1`。

**如果后端没有启动或不可达**：前端探测失败会自动回退 `dataMode='local'`，按本地种子运行并写入浏览器 storage，不会白屏；刷新或重启后端后可再次进入 API 模式。GitHub Pages 在线站同样只运行静态前端，无后端时自动回退本地模式。

### 2. 仅启动前端 H5（本地回退演示 / 静态托管）

~~~bash
npm install
npm run dev:h5
~~~

不启动后端时打开页面会自动使用本地种子模式，数据保存在当前浏览器。若后端已在 3000 端口运行，则会自动接入 API 模式（见上节）。修改源码保存后页面热更新。

### 3. 构建 H5

~~~bash
npm run build:h5
~~~

产物输出到 `dist/build/h5`。H5 使用 hash 路由，资源配置为 `./` 相对路径，可直接部署到任意静态服务器或 GitHub Pages 子路径，无需额外修改 `base`。纯静态托管（如 GitHub Pages）不含后端，访问时会自动回退本地模式。

### 4. 微信小程序端

~~~bash
# 开发模式：监听源码变化并持续输出（产物 dist/dev/mp-weixin）
npm run dev:mp-weixin
# 生产构建（产物 dist/build/mp-weixin）
npm run build:mp-weixin
~~~

1. 打开微信开发者工具，选择“导入项目”；
2. 项目目录选择 `dist/dev/mp-weixin`（开发）或 `dist/build/mp-weixin`（生产）；
3. AppID 使用测试号即可：`src/manifest.json` 已配置为 **`touristappid`**（仅用于本地演示与工具导入，正式发布需替换为真实 AppID 并在微信公众平台配置域名等）；
4. 在开发者工具「详情 → 本地设置」勾选 **不校验合法域名、web-view（业务域名）、TLS 版本以及 HTTPS 证书**；否则开发态请求 `http://127.0.0.1:3000` 可能被合法域名校验拦截。联调本机后端时保持后端运行，未连接时仍会自动回退本地模式；真机联调需将后端 `HOST` 设为 `0.0.0.0` 并将 `VITE_API_BASE` 指向电脑的局域网地址；正式上线必须使用 HTTPS，并在微信公众平台配置合法 request 域名。
5. 在模拟器中即可体验与 H5 一致的功能。

> 也可以使用 **HBuilderX** 导入项目目录，按提示安装对应插件后运行到浏览器或微信开发者工具。

### 5. 运行 Store 自检

~~~bash
npm run test:store
~~~

Node.js 直接执行 `scripts/store.selftest.mjs`，mock `uni` 本地存储，共 **63 项断言**，覆盖种子数据完整性、名额与时间状态机、报名表单校验、取消释放、活动状态流转、角色权限、批量审核、签到与撤销、统计口径、持久化恢复、登出与重置等核心逻辑，是每次改动的必跑回归。该自检结论对应**本地 fallback 模式**（脚本强制本地）；API 模式由后端测试与真实后端联调 QA 覆盖。

构建 H5 后还可以运行 `node scripts/ui-smoke.mjs`，用无头 Edge + CDP 对真实页面做冒烟并输出截图（需要本机安装 Microsoft Edge）。

### 6. 运行后端测试

~~~bash
npm run test:server   # 等价于 npm --prefix server test；需先 cd server && npm install
# 或：cd server && npm test
~~~

使用 Node 内置 `node:test` 启动真实 HTTP 服务并指向独立临时 SQLite 文件，不触碰 `server/data`；共 **28 项**全部通过（`tests 28 / pass 28 / fail 0`）。覆盖鉴权与 RBAC、种子与数据范围、活动全生命周期、报名/审核/签到/统计、重置、事务、外键、审计与 CORS。API 契约与测试明细见 [server/README.md](server/README.md)。

## 🎭 演示账号与 5 分钟演示路线

### 演示账号

| 角色 | 演示账号（account） | 演示密码 | 身份说明 | 登录后首页 |
| --- | --- | --- | --- | --- |
| 🎓 学生 | **2026010218**（林知夏，学号） | `Campus@2026` | 人工智能与计算机学院 · 软件工程2402 | 活动大厅 |
| 🎪 组织者 | **guyan**（顾言） | `Campus@2026` | 星火社团 · 校园文化活动中心 活动运营负责人 | 组织者工作台 |
| 🛡️ 院系管理员 | **zhoulaoshi**（周老师） | `Campus@2026` | 人工智能与计算机学院 · 院系管理员 | 活动审核 |

> 以上均为虚构演示身份。密码统一为 `Campus@2026`，**仅用于演示**。登录页的身份卡片一键登录调用后端演示端点 `POST /api/auth/login { role }`，无需输入密码；后端同时支持账号密码登录 `{ account, password, role? }`（bcryptjs 真实校验；前端 H5 登录页目前保留角色卡片入口，账号密码可通过 API 客户端 / curl 验证）。演示数据里的其他同学与辅助组织者使用随机密码散列，不能用统一演示密码登录；本项目无真实注册与找回密码流程。

### 种子数据里有什么

以下种子在前端本地回退模式初始化生成；API 模式下由后端首次空库启动时从同一套 `src/data/seed.js` 播种到 SQLite。

- **14 个活动**覆盖 7 大分类与全部 6 种状态（`published` 9 个，其余 `pending_review` / `approved` / `rejected` / `draft` / `offline` 各 1 个），共 544 条确定性生成的报名记录。
- **林知夏**初始有 4 条报名：AI 前沿讲座（已通过）、「冬日回声」民谣音乐会（已签到）、周末微光支教（待审核）、校园定向越野（已取消）；初始收藏 3 个：冬日光影摄影展、星火杯歌手大赛决赛、青禾读书会。一进大厅就能看到报名中、名额紧张、名额已满、报名已截止、已结束等不同状态。
- **顾言**名下有 8 个活动，横跨全部 6 种状态：3 个已发布、1 个待审核（从校园到职场：产品经理成长分享会）、1 个待发布（冬日旧物新生计划）、1 个已驳回（校园辩论邀请赛 · 冬季赛，带驳回原因）、1 个已下线（暖冬荧光夜跑）、1 个草稿（拾光市集 · 冬日游园会）；其中星火杯歌手大赛决赛有 5 条待审核报名，打开报名审核即可处理。
- **周老师**登录后即可看到待审核的“从校园到职场：产品经理成长分享会”，也可以审核你在演示中提交的新活动。

### 推荐 5 分钟演示路线

| 步骤 | 身份 | 操作 | 观察点 |
| :---: | --- | --- | --- |
| 1 | 🎓 林知夏 | 登录页点击「以学生身份进入」→ 活动大厅试试搜索 / 分类筛选 → 打开「星火杯 · 校园歌手大赛决赛」详情并收藏，再进入报名页提交预填信息 | 歌手大赛开启“报名需审核”，种子数据 78/80 名额紧张；提交后“我的报名”显示**待审核**，但占用名额变为 79/80 → 待审核同样占位 |
| 2 | 🎪 顾言 | 在「我的」退出并切换到顾言 → 工作台查看待办 → 进入「报名审核」，选择歌手大赛，找到林知夏的申请并「通过」（也可试试批量通过或填写原因驳回） | 待审核报名数量随新报名增加；通过后林知夏的报名变为**已通过**，可在“我的报名”看到 6 位签到码；审核通过不改变占位总数 |
| 3 | 🎪 顾言 | 进入「发布」，填写标题、分类、时间、地点、容量等信息；想体验一键报名可关闭“报名需审核”；点击「提交审核」 | 表单校验生效（报名截止 < 开始 < 结束、截止晚于当前、容量为正整数等）；提交后活动为**待审核**，组织者暂不能上架 |
| 4 | 🛡️ 周老师 | 切换到周老师 → 自动进入「活动审核」→ 找到刚提交的活动 → 查看详情并「通过」（或填写原因体验驳回） | 通过后状态为**待发布**（approved），此时学生大厅仍看不到；驳回则组织者可看到原因并修改重提 |
| 5 | 🎪 顾言 | 切换回顾言 → 工作台找到刚通过的活动 → 「上架 / 发布」 | 状态变为**已发布**（published），学生端大厅与搜索中可见并可报名 |
| 6 | 🎓 林知夏 | 切回林知夏 → 大厅找到新活动并报名 | 若步骤 3 关闭了报名审核，此时直接**已通过**并在“我的报名”出现签到码；若开启了审核，则再切回顾言在报名审核中通过一次 |
| 7 | 🎪 顾言 | 切换到顾言 → 「现场签到」选择新活动 → 输入林知夏出示的 6 位签到码核验（或按名单人工核验）→ 完成签到 → 打开「数据统计」 | 仅“已通过”可签到；签到后变为**已签到**，重复签到被拦截，也可撤销；数据看板与工作台概览中的已签到人数、签到率同步更新 |

### 切换角色与重置数据

- 🔄 **切换角色**：进入「我的」→ 页面底部「设置与关于」→「退出 / 切换演示账号」→ 确认后回到登录页，重新选择学生、组织者或院系管理员。退出 / 切换只清除登录态与本地 JWT（`shiguang-campus-token`）；API 模式下活动、报名、收藏保存在后端 SQLite，本地回退模式保存在本机 storage，退出**不会清除**业务数据。
- ♻️ **重置演示数据**：进入「我的」→「重置演示数据」→ 确认。API 模式需已登录，前端调用后端 `POST /api/demo/reset`，清空服务端活动、报名、收藏并重灌种子（保留用户账号），同时清除本地登录态；`ALLOW_DEMO_RESET=false` 时重置返回 403 失败。本地回退模式清空本机改动并按当前时间重新生成种子。两种模式都会退出到登录页，此操作不可撤销。
- 💡 演示前建议先重置一次数据，确保名额、时间与待审核列表处于初始状态。

## 🎨 设计系统

- **色彩**：主色 `#2F6BFF`（深阶 `#1F4FD8`、浅阶 `#5B8CFF`、柔和底 `#EAF1FF`），辅以青绿 `#0FA99A`、暖橙 `#F97316`；语义色包含成功 `#16A34A`、警告 `#D97706`、危险 `#E11D48`、信息 `#0284C7`、紫 `#7C5CFC`；文本分三级，页面底色 `#F5F7FB`，卡片纯白。全部定义为 `src/styles/global.css` 中的 CSS 变量（`--c-*`），统一且易于换肤。
- **布局**：移动优先，以 **375px** 为设计基准并兼容 320px+；H5 桌面端由 `uni-page-body` 限宽 **460px** 居中成 App-shell，外层衬以浅灰蓝渐变与柔和阴影；底部导航为悬浮毛玻璃胶囊并适配安全区；小程序端自适应全屏。
- **形态**：大圆角卡片（主圆角 20px，令牌覆盖 8 / 14 / 20 / 26 / 999px）、轻阴影、柔和描边；统一按钮、标签、状态徽标、表单、空状态、标题等通用类，构成不依赖第三方 UI 库的基础组件层。
- **视觉语言**：蓝白渐变与柔光光晕打底，封面由**纯 CSS** 生成——渐变、点阵 / 柔光 / 同心环 / 斜纹波浪 / 网格 / 斜条纹六种图案搭配大号 emoji 主题符号；没有外链图片、图标字体与外部字体，双端一致且离线可用。
- **动效**：入场 `fade-in` / `fade-up` / `pop-in`，列表按序错峰；按钮与卡片的按压缩放反馈；进度条生长动画。全部基于 CSS 实现，轻量流畅。
- **可读与易用**：状态徽标采用文字 + 色彩双编码；表单统一标签、必填星号、提示与错误样式；交互热区按不小于 40px 设计，对触屏更友好。

## ✅ 测试与验证

| 验证项 | 方式 | 结果 |
| --- | --- | :---: |
| Store 业务逻辑（本地 fallback 模式） | `npm run test:store`：Node.js 直接运行，63 项断言 | ✅ 63/63 通过 |
| 后端 API 自动化 | `npm run test:server` / `cd server && npm test`：node:test + 真实 HTTP + 临时 SQLite 文件，28 个用例 | ✅ 28/28 通过 |
| H5 生产构建 | `npm run build:h5` → `dist/build/h5` | ✅ 通过 |
| 微信小程序生产构建 | `npm run build:mp-weixin` → `dist/build/mp-weixin`；仅验证编译产物 | ✅ 通过 |
| H5 端到端回归（历史最终回归：接入真实后端前，本地 / 离线回退模式） | Playwright-core 驱动无头 Edge 对接入前的最终 H5 构建执行 47 个检查点（A 登录 2 + B 学生 14 + C 组织者 19 + D 管理员闭环 8 + E 质量 4） | ✅ 47/47 通过，0 console 错误 / 页面错误 / 请求失败（不代表 API 模式页面逐项结果） |
| API 模式浏览器验证 | 真实浏览器打开最新 H5 构建（4178）：自动 `GET /api/health` → `GET /api/bootstrap`；学生演示登录 `POST /api/auth/login` 返回 200 并进入大厅、token 写入 `shiguang-campus-token`；UI 报名 / 审核 / 驳回写回 SQLite，无后端时回退本地 | ✅ 通过，见联调报告 |
| 真实后端联调 QA | [后端联调 QA 报告](docs/BACKEND_QA_REPORT.md)：真实后端 3000 + 最新 H5 构建（4178），Edge 159 headless 390×844，覆盖自动探测与登录、学生 UI 报名、组织者审核、管理员审核（通过 / 驳回）、组织者工作台同步与无后端回退 | ✅ 10/10 检查点 PASS，0 FAIL（报告结论） |
| 全流程演示路线 | 按上方 5 分钟路线在 H5 或微信小程序端手工复现 | 🧪 可复现 |

> 说明：项目默认使用 Express + SQLite 后端，后端不可达时自动回退本地持久化演示，仍非生产系统。后端自动化（28/28）与既有前端自动化分开统计，不把两套用例数相加冒充同一套测试。自动化回归脚本与详细 QA 报告位于开发工作区 `.qa`，不随仓库提交，也不作为运行依赖；仓库内已归档摘要与验收结果见 [测试报告](docs/TEST_REPORT.md)、[QA 验收报告](docs/QA_REPORT.md)，后端联调 QA 见 [后端联调 QA 报告](docs/BACKEND_QA_REPORT.md)（10/10 检查点 PASS，0 FAIL）。

- **逻辑层（前端本地 fallback）**：自检脚本直接 import `src/store/app.js`、`src/data/seed.js` 与工具函数，mock `uni` 存储，不依赖浏览器环境；同时断言种子数值（如 14 个活动、歌手决赛 78/80、读书会已满、挑战杯已截止未开始等），防止规则回归。
- **构建层**：H5 与微信小程序两套产物均由 uni-app 官方 CLI 构建；H5 产物为相对路径 + hash 路由，小程序产物使用 `touristappid` 供开发者工具导入。微信小程序端仅完成生产构建验证，未在微信开发者工具或真机中运行。
- **界面层（历史回归，本地 / 离线回退模式）**：使用 Playwright-core 驱动无头 Edge 对**接入真实后端前**的最终 H5 构建做真实渲染与交互回归，47/47 检查点全部通过，`console.error`、`pageerror`、`requestfailed` 均为 0。覆盖登录与退出切换角色、学生大厅搜索 / 分类 / 收藏 / 详情 / 报名 / 我的、组织者工作台 / 报名审核 / 编辑发布 / 签到 / 统计、管理员审核通过 / 驳回与组织者上架、空结果 / 满额拦截 / 已结束活动 / 不存在活动等边界页面，以及 390×844 移动与 1440×900 桌面视口无横向溢出。最终 14 张截图由该流程基于最终 H5 构建生成，全部存放于 `docs/screenshots/` 且互不重复。
- **全栈联调层**：后端 `npm test` 以真实 HTTP、独立临时 SQLite 文件与 bcrypt/JWT 跑通 28 项；真实浏览器已在 4178 验证最新 H5 构建的启动探测 health/bootstrap、学生演示登录 200 并进入大厅、token 持久化、学生 UI 报名 / 组织者审核 / 管理员驳回写回 SQLite、无后端时本地回退，且无 console.error / pageerror。[后端联调 QA 报告](docs/BACKEND_QA_REPORT.md) 最终结论为 **10/10 检查点 PASS、0 FAIL**。

## 🧭 已知边界与后续规划

### 当前边界（有意为之的演示范围）

| 方面 | 当前边界 |
| --- | --- |
| 数据与账号 | 默认由 Express + SQLite 真实后端落盘（JWT + bcryptjs + 三角色/归属 RBAC），同一后端下其他浏览器登录同一账号可访问其服务端数据；后端不可达时自动回退本机 uni storage，此时仅当前设备、不跨浏览器/多设备同步。无真实注册、找回密码、刷新令牌/吊销、登录限流或验证码；演示一键登录与统一演示密码仅演示用途，生产必须关闭/替换 |
| 时间相关种子 | 活动时间以种子生成当天为基准动态推算；API 模式服务端首次空库导入种子并落盘，本地回退模式在本机生成种子。数据放久或跨多日后，报名中 / 已截止 / 已结束等状态会自然变化；“我的 → 重置演示数据”在 API 模式调用后端重置并重灌种子，回退模式重建本地种子即可刷新 |
| 现场签到 | 采用 **6 位数字签到码模拟核验 + 名单人工核验**，不调用摄像头、不做二维码扫描，也不发送真实短信或微信订阅消息 |
| 微信生态 | 小程序端使用 `touristappid` 测试号供开发者工具导入；**未接入**微信登录、微信支付、订阅消息、真实头像 / 活动照片上传与对象存储 |
| 视觉素材 | 活动封面全部由 CSS 渐变、图案与 emoji 生成，不依赖外链图片与外部字体；暂不支持上传真实活动海报 |
| 服务端 | 默认 **Express 4 + Node 内置 `node:sqlite`**（`server/data/campus.sqlite`，WAL / 外键 / 事务 / 审计日志），JWT + bcryptjs + cors；**未接入** Redis / 缓存 / 消息队列、文件上传、支付或真实短信/邮件；JWT 默认 secret **仅供开发**，生产必须改为足够长的随机密钥，并关闭演示端点/演示密码、配置 CORS 白名单 |
| MySQL 8 | `server/sql/schema.mysql.sql` 提供核心 5 表 MySQL 8 DDL；本机 MySQL57 服务停止，**未对真实 MySQL 实例执行**；当前运行代码使用 SQLite 方言，未接 MySQL 驱动、未实现自动双写，迁移需替换数据访问层，详见 [server/README.md](server/README.md) 第 9 节 |

### 后续规划（Roadmap）

- 🧱 **生产级基础设施**：在现有 Express + SQLite 后端基础上，将 `schema.mysql.sql` 在可用 MySQL 8 实例实跑并迁移数据访问层；引入 Redis 缓存/会话/验证码与登录限流，补充生产密钥托管、HTTPS、日志脱敏、监控与备份；下线演示登录端点与统一演示密码，细化 RBAC。
- 📱 **完善微信生态**：替换真实 AppID，接入微信登录与手机号绑定、订阅消息（审核结果、活动变更与签到提醒）、真实图片上传与对象存储。
- 🎯 **现场体验升级**：接入真实扫码 / 二维码签到与现场大屏，通过 WebSocket 或 3 秒级轮询实时刷新签到人数与签到率。
- 🚀 **多端兼容性**：在现有无头 Edge 自动化回归基础上，补充 Firefox / Safari、微信开发者工具与真机运行验证，并持续扩展真实设备覆盖。

## 📚 文档与致谢

### 项目文档

| 文档 | 内容 |
| --- | --- |
| [README.md](README.md) | 项目总览、核心规则、技术架构、运行与演示指南 |
| [docs/USER_GUIDE.md](docs/USER_GUIDE.md) | 三角色操作步骤、后端启动与双模式说明、演示路径、账号切换、重置数据与常见问题 |
| [docs/TEST_REPORT.md](docs/TEST_REPORT.md) | 测试范围、结果摘要（前端 + 后端 28/28）、全栈模式/fallback 与测试限制 |
| [docs/QA_REPORT.md](docs/QA_REPORT.md) | 前端独立 QA 验收报告（纯前端 / 离线回退模式历史回归）：端到端 47/47 检查点、截图校验与已知观察 |
| [server/README.md](server/README.md) | 后端启动、环境变量、完整 REST API 表、SQLite 数据模型与 MySQL 8 迁移说明 |
| [docs/BACKEND_INTEGRATION.md](docs/BACKEND_INTEGRATION.md) | 后端接入说明：API 前缀、JWT / RBAC、双模式数据流、SQLite → MySQL 8 迁移路径与安全注意 |
| [docs/BACKEND_QA_REPORT.md](docs/BACKEND_QA_REPORT.md) | 后端联调 QA 报告：真实后端接入核心流程 10/10 检查点 PASS、0 FAIL；含 UI 写回 SQLite、离线回退证据与已知边界 |
| [docs/FRONTEND_CONTRACT.md](docs/FRONTEND_CONTRACT.md) | 前端开发契约：数据 Schema、Pinia Store actions、共享组件、工具函数与设计令牌 |
| [docs/screenshots/](docs/screenshots/) | 14 张真实 H5 界面截图（登录、个人中心与核心业务页面） |

### 致谢

在界面与交互方案设计过程中，以下开源项目提供了产品形态与页面组织思路上的参考：

- [liping-qu/campus-club-platform](https://github.com/liping-qu/campus-club-platform)
- [TDesignOteam/tdesign-uniapp-starter-apply](https://github.com/TDesignOteam/tdesign-uniapp-starter-apply)

> **特别说明**：以上项目仅作为设计思路与交互形态的参考，本项目**未复制其代码、样式或素材**。实际实现基于 uni-app 官方生态与 Vue、Pinia、Vite 等开源技术栈，感谢所有开源贡献者。

## 📄 License

本项目为课程实训演示项目，仅用于学习交流与教学展示；第三方依赖（uni-app、Vue、Pinia、Vite 等）遵循各自的开源许可协议。

---

<div align="center">
<sub>拾光校园 · SHIGUANG CAMPUS — 把每一场校园活动，装进你的口袋。</sub>
</div>
