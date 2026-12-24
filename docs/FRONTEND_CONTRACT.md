# 拾光校园 · 前端开发契约（FRONTEND_CONTRACT）

> 项目：校园活动服务平台（Campus Activity Platform）· 仓库名 `campus-activity-platform`
> 技术栈：uni-app Vue 3（`3.0.0-5030920261208003`）+ Vite `5.2.8` + Pinia `2.1.7`，一套代码构建 H5 与微信小程序。
> 本文档是基础底座（store / 数据 / 组件 / 全局样式 / 登录页 / 我的页）对后续功能页面的**唯一契约**。所有页面都与 Pinia store 交互，当前为纯前端本机演示版（无后端）。

## 1. 快速开始与构建

```bash
# 在项目根目录 campus-activity-platform 下
npm install
npm run dev:h5          # H5 本地开发（Vite）
npm run build:h5        # 产物：dist/build/h5（assets 为 ./ 相对路径，hash 路由，可静态托管 / GitHub Pages 子路径）
npm run dev:mp-weixin   # 微信开发者工具导入 dist/dev/mp-weixin
npm run build:mp-weixin # 产物：dist/build/mp-weixin（appid: touristappid，可用测试号导入）
npm run test:store      # Node 直接运行 store 逻辑自检（scripts/store.selftest.mjs，mock uni storage）
node scripts/ui-smoke.mjs # 可选：无头 Edge + CDP 浏览器冒烟（需先 build:h5；截图输出到 docs/screenshots/）
```

- `package.json` 设置 `"type": "module"`：便于 Node 直接 import `src/store/app.js`、`src/data/seed.js` 做自检；`vite.config.js` 已做 CommonJS 插件默认导出兼容（`uniPlugin.default`），**不要删除**。
- H5 的 HTML 入口实际在**项目根目录** `index.html`（uni CLI 要求）；`src/index.html` 为同内容备份，不要只改 src 里的那份。
- `vite.config.js`：`plugins:[uni()]`，alias `@` → `src`（`import x from '@/store/app'` 已可用）。
- 全部为纯 CSS，无 sass / 图标库 / 外部字体 / 外链图片；页面不要使用 DOM API（`document`、`window`、`localStorage`），统一用 `uni.*`，以保证小程序端可编译。
- 移动优先 375px，兼容 320px+；H5 桌面由 `uni-page-body` 限宽 460px 居中，外层为浅灰蓝渐变 + 柔和阴影画框。

## 2. 目录结构

```
campus-activity-platform/
├─ index.html                 # H5 入口（实际生效）
├─ package.json / vite.config.js / .gitignore
├─ scripts/store.selftest.mjs # store 自检（63 条断言）
├─ src/
│  ├─ main.js                 # createSSRApp + Pinia（return { app, Pinia }）
│  ├─ App.vue                 # onLaunch 调 useAppStore().init()；引入 styles/global.css
│  ├─ pages.json              # 12 个页面路由；navigationStyle: custom；无原生 tabBar
│  ├─ manifest.json           # h5.router.mode: hash、base: ./；mp-weixin appid: touristappid
│  ├─ index.html              # 根 index.html 的同内容备份
│  ├─ styles/global.css       # 设计令牌 / 通用类 / 动效 / 封面图案
│  ├─ store/app.js            # defineStore('app')，全部业务 actions
│  ├─ data/users.js           # DEMO_USERS / ROLE_HOME / ROLE_META
│  ├─ data/seed.js            # initSeed(now=Date.now())
│  ├─ utils/format.js         # 时间 / 倒计时 / 问候
│  ├─ utils/status.js         # 分类、状态元信息、常量
│  ├─ utils/activityRules.js  # getRemaining / computeStats / computeOverview（纯函数）
│  ├─ components/             # AppHeader / BottomNav / ActivityCard / StatusBadge / EmptyState / SectionTitle / ProgressBar
│  └─ pages/
│     ├─ login/login.vue      # ✅ 已完成：品牌登录页
│     ├─ my/my.vue            # ✅ 已完成：多角色个人中心
│     ├─ hall/hall.vue        # 占位（功能 agent 实现）
│     ├─ activity/detail.vue  # 占位
│     ├─ signup/signup.vue    # 占位
│     ├─ favorites/favorites.vue        # 占位
│     ├─ organizer/workbench/workbench.vue # 占位
│     ├─ organizer/editor/editor.vue       # 占位
│     ├─ organizer/audit/audit.vue         # 占位
│     ├─ organizer/stats/stats.vue         # 占位
│     ├─ organizer/checkin/checkin.vue     # 占位
│     └─ admin/review/review.vue           # 占位
├─ docs/FRONTEND_CONTRACT.md
└─ dist/build/h5、dist/build/mp-weixin（构建产物，已 gitignore）
```

## 3. 路由表（pages.json）

| 路由（不带前导 /） | URL | 页面说明 | 对应 BottomNav active |
|---|---|---|---|
| `pages/login/login` | `/pages/login/login` | 入口 / 品牌登录 / 三角色演示账号 / 游客 | 无 |
| `pages/hall/hall` | `/pages/hall/hall` | 活动大厅（学生 / 游客） | `hall` |
| `pages/activity/detail` | `/pages/activity/detail?id=act_xxx` | 活动详情；`onLoad(query)` 取 `query.id` | 无 |
| `pages/signup/signup` | `/pages/signup/signup?id=act_xxx` | 报名表单 | 无 |
| `pages/favorites/favorites` | `/pages/favorites/favorites` | 我的收藏（学生） | `favorites` |
| `pages/my/my` | `/pages/my/my` | 多角色个人中心（已完成） | `my` |
| `pages/organizer/workbench/workbench` | 同路由 | 组织者工作台 | `workbench` |
| `pages/organizer/editor/editor` | `.../editor?id=act_xxx`（可选 id；编辑仅 draft/rejected） | 发布 / 编辑活动 | `editor` |
| `pages/organizer/audit/audit` | `.../audit?id=act_xxx`（可选） | 报名审核 | 无（或 `workbench`） |
| `pages/organizer/stats/stats` | `.../stats?id=act_xxx`（可选） | 数据统计 | `stats` |
| `pages/organizer/checkin/checkin` | `.../checkin?id=act_xxx`（可选） | 现场签到 | 无（或 `workbench`） |
| `pages/admin/review/review` | `/pages/admin/review/review` | 管理员活动审核 | `review` |

- 所有页面 `navigationStyle: custom`，页面内用 `AppHeader` 或自绘头部；页面最外层统一 `<view class="page">`（自带左右 20px 与底部导航留白；若页面自己管理留白可加 `page--no-nav`）。
- 登录后跳转：`uni.reLaunch({ url: ROLE_HOME[role] })`；切换账号用 `reLaunch('/pages/login/login')`。BottomNav 内部已统一 `uni.reLaunch`。
- 二级页返回：`AppHeader show-back` 自带 `navigateBack`，没有历史栈时自动回到角色首页 / 登录页。
- 所有业务数据用语义化种子 id（见第 9 节）；新数据 id 为 `'act_' + Date.now()` / `'reg_' + Date.now()`（冲突会自动追加 `_2` 等）。

## 4. 演示账号 DEMO_USERS（`@/store/app.js` 具名导出，也在 `src/data/users.js`）

| role | 常量 key | 对象 |
|---|---|---|
| 学生 | `student` | `{ id:'stu_001', name:'林知夏', role:'student', avatarText:'夏', subtitle:'人工智能与计算机学院 · 软件工程2402', college:'人工智能与计算机学院', major:'软件工程', className:'软件工程2402', studentId:'2026010218', phone:'13800138000' }` |
| 组织者 | `organizer` | `{ id:'org_001', name:'顾言', role:'organizer', avatarText:'顾', subtitle:'星火社团 · 活动运营负责人', college:'星火社团', organization:'星火社团 · 校园文化活动中心', title:'活动运营负责人', phone:'13912345678' }` |
| 管理员 | `admin` | `{ id:'admin_001', name:'周老师', role:'admin', avatarText:'周', subtitle:'人工智能与计算机学院 · 院系管理员', college:'人工智能与计算机学院', title:'院系管理员', phone:'13700001234' }` |

`currentUser` 为 `null`（游客）或上表对象的深拷贝。`ROLE_HOME = { student:'/pages/hall/hall', organizer:'/pages/organizer/workbench/workbench', admin:'/pages/admin/review/review' }`；`ROLE_META[role] = { label, emoji, home, tone }`（label：学生 / 组织者 / 院系管理员）。`loginAs(role)` 为纯演示登录，无密码。

## 5. 数据 Schema

### 5.1 Activity（活动）

```js
{
  id: 'act_xxx', title, subtitle, category,       // category ∈ 讲座|文艺|体育|志愿|科技|赛事|社团
  tag: '热门讲座',                                  // 可选，短标签
  cover: { gradient: 'linear-gradient(135deg, ...)', accent: '#BBD8FF', emoji: '🤖', kicker: 'AI TALKS · 前沿讲座', pattern: 'dots' },
  startTime, endTime, registrationDeadline,         // ISO 字符串（种子为 +08:00，如 2026-12-28T19:00:00+08:00）；满足 deadline < start < end
  location: '砺志楼 · 学术报告厅',
  organizer: '星火社团 · 校园文化活动中心',         // 组织者显示名称（字符串）
  organizerId: 'org_001',
  capacity: 120,                                    // 正整数
  auditRequired: false,                             // true 时新报名为 pending，需组织者审核
  status: 'draft'|'pending_review'|'approved'|'rejected'|'published'|'offline',
  description: ['段落1','段落2'],                    // 字符串数组
  highlights: ['亮点1', ...], notices: ['须知1', ...],
  contact: '', targetAudience: '',                  // 可选字符串
  rejectReason: '...',                              // 仅 rejected 存在
  createdAt, updatedAt,                             // +08:00 ISO 字符串
  views: 1286                                      // 数字（仅 published 种子非零）
}
```

- `cover.pattern` 支持：`dots`（点阵）、`glow`（柔光）、`rings`（同心环）、`waves`（斜纹波浪）、`grid`（网格）、`diagonal`（斜条纹）。全局 CSS 提供 `.cover-pattern` + `.pattern-{name}`：`<view class="cover-pattern" :class="'pattern-' + cover.pattern"/>`（容器需 `position:relative;overflow:hidden`）。
- 状态流转：
  - 新建保存草稿：`draft`；新建且 `{submit:true}`：直接 `pending_review`。
  - `draft` / `rejected` →（组织者保存草稿仍为 `draft`，清空 rejectReason；提交）→ `pending_review`。
  - `pending_review` →（管理员 approve）→ `approved`（待发布，**不是直接 published**）；→（管理员 reject，必须 reason）→ `rejected`（写 `rejectReason`）。
  - `approved` →（组织者 publish）→ `published` →（offline）→ `offline`。
- 可编辑状态：**仅 `draft` / `rejected`**；`approved` / `pending_review` / `published` / `offline` 调 `saveActivity` 会被拒绝并返回原因。
- `deleteActivity` 允许 `draft / rejected / approved / offline / published`（published 会先下架）；`pending_review` 禁止删除。删除会同步移除该活动的全部报名记录与收藏 id；若存在有效报名，返回值带 `warning / validCount / removedRegistrations`，页面应先二次确认并在 Toast / Modal 中提示。

### 5.2 Registration（报名记录）

```js
{
  id: 'reg_xxx', activityId, userId, name, studentId, college, majorClass, phone,
  remark: '',                                  // 可选
  status: 'pending'|'approved'|'rejected'|'cancelled'|'checked_in',
  checkedIn: false,                            // 仅 checked_in 时为 true
  createdAt,                                   // +08:00 ISO
  checkinCode: '528413',                       // 6 位数字签到码（所有记录都有，签到/我的页可展示）
  reviewedAt?, reviewedBy?,                    // 审核后写入
  reviewReason?,                               // 仅 rejected（活动驳回）或报名被驳回时写入
  checkedInAt?, checkedInBy?,                  // 仅 checked_in
  cancelledAt?                                 // 仅 cancelled（学生取消时写入）
}
```

- 占用名额状态：`pending` / `approved` / `checked_in`（**待审核也占位**）；`rejected` / `cancelled` 释放名额。
- 新报名：`activity.auditRequired ? 'pending' : 'approved'`，`checkedIn:false`，自动生成签到码。
- 有效报名（同一学生 + 同一活动）不可重复：已存在 pending / approved / checked_in 时 `registerActivity` 失败；取消或驳回后可重新报名。
- 状态文案（`utils/status.js`）：pending→待审核(warning)，approved→已通过(success)，rejected→已驳回(danger)，cancelled→已取消(muted)，checked_in→已签到(primary)。

## 6. Pinia Store 契约（`import { useAppStore, DEMO_USERS, ROLE_HOME, ROLE_META, STORAGE_KEY } from '@/store/app.js'`）

`defineStore('app')`（options store）。

**State**：`currentUser:null|object`、`activities:[]`、`registrations:[]`、`favorites:string[]`（学生收藏的活动 id；仅 `stu_001` 使用，切换角色不显示）、`seeded:boolean`、`resetAt:string|null`。
**Getters**（只读）：`isLoggedIn`、`currentRole`（无登录为 `'guest'`）、`publishedActivities`。

**持久化**：每次变更调用 `uni.setStorageSync('shiguang-campus-v1', { activities, registrations, favorites, currentUser })`（`resetDemoData` 后 `currentUser:null`）。`init()` 在无有效数据时用 `initSeed(Date.now())` 写入种子；若 storage 中 `activities` 为数组（哪怕为空数组，如删光了）也会恢复，不再重新播种。所有 action 内部都会 `_ensureInit()`，页面也可在 `onLoad` 主动 `store.init()`（幂等）。

### 6.1 初始化 / 登录
| Action | 返回 | 说明 |
|---|---|---|
| `init()` | `void` | 首次启动恢复或播种；幂等 |
| `loginAs(role)` | `{ok, message, user?, home?}` | role ∈ student/organizer/admin；非法返回 `{ok:false,message}`；成功写入 currentUser 并持久化 |
| `logout()` | `{ok:true, message}` | currentUser=null，保留数据与收藏 |
| `resetDemoData()` | `{ok:true, message}` | 重新 initSeed(Date.now())，清空 currentUser，还原收藏，持久化；之后请 reLaunch 到登录页 |

### 6.2 读取 / 收藏 / 浏览
| Action | 返回 | 说明 |
|---|---|---|
| `getActivity(id)` | `activity|null` | 按 id 查找（返回 state 中对象引用，只读） |
| `incrementViews(id)` | `number|false` | views+1 并持久化，返回新 views；不存在返回 false |
| `getRemaining(activity)` | `{occupied, remaining, isFull, isDeadlinePassed, isEnded, isStarted, canSignup, stateLabel, stateTone}` | 基于 store 当前全部报名实时计算，**响应式**（computed 中调用会随报名变化刷新）。详见 §7 |
| `isFavorite(activityId)` | `boolean` | 仅学生登录且收藏过才为 true |
| `toggleFavorite(activityId)` | `boolean` | 仅学生、且活动存在时切换收藏；返回切换后是否已收藏；游客 / 组织者 / 管理员返回 false 且不修改 |
| `getRegistrationStatusMeta(status)` / `getActivityStatusMeta(status)` | `{label, tone, emoji, ...}` | 状态元信息 |
| `statusLabel(status, type?)` | `string` | type 默认 `'registration'`，活动传 `'activity'` |

### 6.3 学生报名
| Action | 返回 | 说明 |
|---|---|---|
| `registerActivity(activityId, form)` | `{ok, message, registration?}` | 校验：已登录且 role=student；活动存在且 `status==='published'`；未结束、未开始、未过截止；未满额；非本人重复有效报名。然后表单校验：`name`≥2 字（缺省取 currentUser）、`studentId` 6–20 位字母数字（缺省取 currentUser）、`phone` /^1[3-9]\d{9}$/（缺省取 currentUser）、`college`、`majorClass`（缺省取 currentUser.college / className）；`remark` 可选（截断 200）。成功 push，返回 registration 副本（含 checkinCode），余额 / 占位立即更新。失败统一 `{ok:false,message}`，message 可直接 Toast |
| `cancelRegistration(regId)` | `{ok, message}` | 仅当前登录用户自己的报名；仅 pending/approved 且当前时间 < 报名截止时间、未签到；状态改 `cancelled` 并写 `cancelledAt`，立即释放名额。已签到 / 已取消 / 已驳回 / 已截止 / 他人报名均返回失败原因 |
| `myRegistrations(userId?)` | `registration[]` | userId 缺省为当前登录用户；按 createdAt 倒序；无用户返回 []；包含有效与历史（cancelled/rejected/checked_in）记录；活动信息请自行 `getActivity(reg.activityId)`（删除活动会同步删记录） |

### 6.4 组织者活动管理（权限：organizer 仅自己的活动；admin 任意活动）
| Action | 返回 | 说明 |
|---|---|---|
| `saveActivity(payload, options = {})` | `{ok, message, activity?, errors?}` | 无 `payload.id` 新建（id=`act_时间`，organizerId=当前组织者 id 或 admin 使用 payload.organizerId/当前 id，organizer 名称=组织者 `user.organization` 或 admin 传入的 payload.organizer）；有 id 更新（必须存在且可管理）。`options.submit===true` 时校验完整信息并直接 `pending_review`，否则 `draft`。可编辑仅 draft/rejected；保存会清空 rejectReason。新建草稿可不完整（空标题保留为空字符串，提交时才校验）；字段归一化：`description/highlights/notices` 可为数组或换行字符串，`capacity` 转整数，`startTime/endTime/registrationDeadline` 接受 ISO 或 `'YYYY-MM-DD HH:mm'` 自动转 +08:00 ISO，`cover` 可为字符串或对象缺失字段补默认。提交校验：标题≥2字、分类合法、开始/结束/截止时间有效且 截止 < 开始 < 结束、截止晚于当前时间、地点非空、容量为正整数；失败返回第一条 `message` 与全部 `errors` |
| `submitActivity(id)` | `{ok, message, activity?}` | 仅 draft/rejected → `pending_review`；重新校验完整信息；清空 rejectReason；其他状态返回提示 |
| `reviewActivity(id, decision, reason='')` | `{ok, message, activity?}` | **仅 admin**；仅 pending_review；`decision='approve'|'reject'`；approve → `approved`；reject 必须非空 reason → `rejected` + `rejectReason`；否则失败 |
| `publishActivity(id)` | `{ok, message, activity?}` | organizer（自己的）/admin；仅 approved → published；其他状态给出明确失败原因 |
| `offlineActivity(id)` | `{ok, message, validCount?, activity?}` | organizer（自己的）/admin；仅 published → offline；若已有有效报名，message 提醒人数，`validCount` 为有效报名数；报名本身不改状态 |
| `deleteActivity(id)` | `{ok, message, warning, validCount, removedRegistrations}` | organizer（自己的）/admin；允许 draft/rejected/approved/offline/published；pending_review 拒绝；同步删除该活动全部报名与收藏，published 的 message 含“下架”；有效报名 >0 时 warning 非空（“该活动已有 N 位有效报名同学…”） |
| `getOrganizerActivities(organizerId?)` | `activity[]` | organizerId 缺省：组织者→自己的；admin→全部；游客→[]。按 updatedAt（无则 createdAt）倒序 |
| `registrationsForActivity(activityId)` | `registration[]` | 全部状态，createdAt 升序 |
| `pendingRegistrations(activityId?)` | `registration[]` | 仅 status=pending；学生/游客返回 []；组织者只返回自己名下活动（可按 activityId 再筛选）；admin 全部。createdAt 升序 |

### 6.5 报名审核 / 签到
| Action | 返回 | 说明 |
|---|---|---|
| `reviewRegistration(regId, decision, reason='')` | `{ok, message, registration?}` | 权限：对应活动组织者或 admin；仅 pending → approve 为 `approved`（reviewedAt/reviewedBy）；reject 必须 reason → `rejected` + `reviewReason`。审核不改变占用名额总数（pending 本就占位） |
| `batchReviewRegistrations(ids, decision, reason?)` | `{ok, message, successCount, failed:[{id,message}], results}` | 逐条执行 `reviewRegistration` 并汇总；空 ids / 非法 decision / reject 无原因时直接失败（successCount=0）。`ok = 全部成功且至少 1 条`；部分成功会有 `successCount>0` 且 `ok:false`，message 已汇总，可自定义提示 |
| `checkInRegistration(regId, code?)` | `{ok, message, registration?}` | 权限：组织者（自己的）/admin。仅 status=approved 且未签到；pending/rejected/cancelled/checked_in 分别失败并提示。传入 `code` 且记录有 checkinCode 时必须一致；不传则视为人工核销。成功：`status='checked_in'`, `checkedIn:true`, `checkedInAt`, `checkedInBy`。重复签到失败 |
| `cancelCheckIn(regId)` | `{ok, message, registration?}` | 权限同上；仅 checked_in → 恢复 `approved`、`checkedIn:false`、清空 checkedInAt/By |

### 6.6 统计
| Action | 返回 / 字段 | 定义 |
|---|---|---|
| `statsForActivity(id)` | `{capacity, approved, pending, rejected, cancelled, checkedIn, totalValid, checkinRate, fillRate}` | **approved = 已通过人数（含已签到）** 即 status ∈ {approved, checked_in}；checkedIn 仅 status=checked_in；totalValid = approved + pending；**checkinRate = checkedIn / approved**（0~1，保留 3 位；approved=0 时为 0）；**fillRate = totalValid / capacity**（0~1，封顶 1）；活动不存在返回全 0 对象 |
| `organizerOverview(organizerId?)` | `{activityCount, publishedCount, pendingReviewCount, draftCount, offlineCount, approvedCount, rejectedCount, totalRegistrations, pendingCount, totalValid, totalCheckedIn, totalCapacity, avgCheckinRate, occupancyRate}` | 默认范围同 getOrganizerActivities（组织者自己的；admin 全部；可显式传 organizerId）。totalRegistrations = 范围内活动全部报名记录数（含取消/驳回）；pendingCount = 范围内 status=pending 的报名数；avgCheckinRate = 对范围内 **approved>0** 的活动取各自 checkinRate 的算术平均（0~1，保留 3 位）；occupancyRate = totalValid / totalCapacity（0~1）。页面展示百分比请 `Math.round(rate * 100)` |

> 所有失败 action 都返回 `{ok:false,message}` 而不抛出异常；**不要把返回值当异常捕获**。返回的 registration/activity 为副本或只读对象，修改 state 请只通过 actions。

### 6.7 种子数据速查（14 个活动，均挂在 `activities`；按 time=now 相对生成）

| id | 标题 | 分类 | 状态 | 关键特征（种子数值） |
|---|---|---|---|---|
| `act_ai_lecture` | AI 前沿讲座：当大模型走进校园 | 讲座 | published | 开放报名 86/120，无需审核，林知夏已通过；倒计时 |
| `act_photography_exhibit` | 冬日光影 · 校园摄影展 | 文艺 | published | 38/60，无需审核；林知夏收藏 |
| `act_singer_final` | 星火杯 · 校园歌手大赛决赛 | 文艺 | published | **需审核**，已通过 73 + pending 5 = 78/80 → **名额紧张**；林知夏收藏 |
| `act_folk_concert` | 「冬日回声」校园民谣音乐会 | 文艺 | published | **已结束（-6 天）**；已签到 44（含林知夏）/已通过 47，取消 4，驳回 1；checkinRate .936 |
| `act_orienteering` | 校园定向越野挑战赛 | 体育 | published | 63/100，无需审核；林知夏有一条 **cancelled** 历史 |
| `act_volunteer_teach` | 周末微光支教志愿者招募 | 志愿 | published | **需审核**，通过 18 + pending 3（含林知夏）= 21/24 → **名额紧张** |
| `act_open_hackathon` | 开源黑客松 48h | 科技 | published | **需审核**，通过 47 + pending 8 = 55/60 → **名额紧张**；org_004 |
| `act_challenge_cup` | “挑战杯”校内选拔赛 · 冬季路演 | 赛事 | published | **报名已截止（2 小时前）且未开始（+3 天）**；通过 34 + pending 7 = 41/50；org_004 |
| `act_reading_night` | 青禾读书会 · 十二月共读夜 | 社团 | published | **已满 30/30**；org_002；林知夏收藏 |
| `act_career_talk` | 从校园到职场：产品经理成长分享会 | 讲座 | **pending_review** | org_001；管理员审核演示 |
| `act_night_run` | 暖冬荧光夜跑 | 体育 | **offline** | org_001；历史上有 64 条有效报名（下架/删除提示用） |
| `act_renew_plan` | 冬日旧物新生计划 | 志愿 | **approved** | org_001；待发布，供组织者演示 publishActivity |
| `act_debate_invite` | 校园辩论邀请赛 · 冬季赛 | 赛事 | **rejected** | org_001；rejectReason “活动方案中的场地与决赛时间存在冲突，请调整后重新提交。”可编辑后重新提交 |
| `act_winter_market` | 拾光市集 · 冬日游园会 | 社团 | **draft** | org_001；草稿；名称“拾光市集 · 冬日游园会” |

- org_001（顾言）名下 8 个活动：published 3（AI 讲座 / 歌手决赛 / 民谣音乐会）、pending_review 1、offline 1、approved 1、rejected 1、draft 1。其 pending 报名 = 歌手决赛 5 条（审核页有数据）；overview.pendingCount=5。
- 林知夏 `stu_001` 初始报名 4 条：AI 讲座 approved（有签到码）、民谣音乐会 checked_in、支教 pending、定向越野 cancelled；初始收藏 3 个（摄影展 / 歌手决赛 / 读书会）。
- 只有 `published` 活动出现在学生大厅 / 收藏；收藏页对已失效 id 请自行过滤 `store.getActivity(id)`。

## 7. getRemaining 状态机（名额 / 时间）

输入 `activity`（store 版自动带 registrations 与 Date.now()）；`canSignup = status==='published' && !isEnded && !isDeadlinePassed && !isStarted && !isFull`。`isDeadlinePassed = now >= registrationDeadline`；`isStarted = now >= startTime`；`isEnded = now >= endTime`。

`stateLabel / stateTone` 判定顺序：
1. `status !== 'published'` → 对应活动状态文案（草稿 muted / 待审核 warning / 待发布 info / 已驳回 danger / 已下线 muted / 已发布 success），`canSignup=false`。
2. `isEnded` → `已结束` / muted。
3. `isDeadlinePassed` → 已开始则 `活动进行中` / primary，否则 `报名已截止` / muted。
4. `isFull`（cap<=0 或 occupied>=cap）→ `名额已满` / danger。
5. `isStarted` → `活动进行中` / primary。
6. 名额紧张阈值：`remaining <= Math.max(3, Math.ceil(capacity * 0.1))` → `名额紧张` / warning；否则 `报名中` / success。两种均可报名（`canSignup=true`）。

提示：卡片 / 详情展示状态时用 `<StatusBadge :status="info.stateLabel" :tone="info.stateTone" :text="info.stateLabel" />`；展示活动后台流转状态用 `<StatusBadge type="activity" :status="activity.status" />`。

## 8. 共享组件（均位于 `@/components/`，自包含 scoped 样式）

### 8.1 `<AppHeader>`
Props：`title?:string`（不传显示“拾光校园”）、`eyebrow?:string`（标题上方小字；无 title 时默认 `SHIGUANG CAMPUS`）、`subtitle?:string`、`showBack?:boolean=false`（显示返回圆钮，否则显示品牌 Logo）、`transparent?:boolean=false`（透明底，可用于封面图上）、`tone?:'light'|'dark'='light'`（dark 为深底白字）、`sticky?:boolean=true`。插槽：`#right` 右侧操作区（如“⋯”按钮）。Events：`@back`（点击返回时先 emit，再自动 navigateBack / 回角色首页）。自带顶部安全区与负边距通栏毛玻璃底（在 `.page` 内使用；页面若自带左右 padding 需自行调整）。

### 8.2 `<BottomNav>`
Props：`active:string` —— `'hall'|'favorites'|'my'|'workbench'|'editor'|'stats'|'review'`。根据 `store.currentUser.role` 自动渲染：学生 → 活动大厅(hall) / 我的收藏(favorites) / 我的(my)；组织者 → 工作台(workbench) / 发布(editor) / 数据(stats) / 我的(my)；管理员 → 活动审核(review) / 我的(my)（两项居中）；游客不渲染。点击统一 `uni.reLaunch({url})`；点击当前项无动作。Events：`@change(key)`（可选）。固定底部悬浮胶囊，带毛玻璃，宽 min(100%, 460px) 居中，自带 `env(safe-area-inset-bottom)`；全局 `.page` 已预留底部 116px 的 `--nav-space`，有 BottomNav 的页面直接使用即可；无 BottomNav 的二级页建议 `class="page page--no-nav"` 或自行加底部留白。

### 8.3 `<ActivityCard>`
Props：`activity:Object(required)`；`favorite?:boolean`（不传自动读取 `store.isFavorite(id)`；工作台 / 收藏页可显式覆盖；类型为 Boolean 且默认 undefined）；`compact?:boolean=false`（更矮的封面与更紧凑间距，用于工作台预览 / 收藏）；`showFavorite?:boolean=true`（工作台等非学生场景务必传 `false`）；`showStatus?:boolean=true`（封面左下角状态徽标，来自 getRemaining）；`clickable?:boolean=true`。Events：`@open(id)`（点击卡片时 emit；若 clickable 还会自动 `uni.navigateTo('/pages/activity/detail?id=' + id)`）；`@favorite(id, isFavorited)`（点击收藏按钮后 emit）。行为：点击卡片 → emit open + 自动跳详情（除非 `:clickable="false"`）；点击右上角收藏（`@click.stop`）→ 非学生 / 游客仅 Toast 提示；学生调用 `store.toggleFavorite` 并 Toast，卡片心形自动响应。展示：CSS 渐变封面 + 图案 + emoji + kicker、状态徽标、分类 pill、标题（2 行截断）、副标题（非 compact，1 行）、时间（`formatDateTimeRange`）、地点、组织者首字头像 + 名称、倒计时 / 状态文案、报名进度条（已报名人数/容量）。仅用于 `activity` 为真实活动对象的场景；不要传 null。

### 8.4 `<StatusBadge>`
Props：`status?:string`（状态值）、`type?:'registration'|'activity'='registration'`、`text?:string` / `label?:string`（直接指定文案）、`tone?:string`（直接指定色调，同时存在 tone 时以 text/label/status 作为文案，不再查 meta）、`dot?:boolean=true`、`size?:'sm'|'md'|'lg'='sm'`。示例：`<StatusBadge status="pending" />`、`<StatusBadge type="activity" status="approved" />`、`<StatusBadge :tone="info.stateTone" :text="info.stateLabel" status="custom" />`。自带 `tone-*` 软底色，全局 CSS 已定义 tone 变量。

### 8.5 `<EmptyState>`
Props：`emoji?:string='✨'`、`title:string(required)`、`description?:string`、`actionText?:string`（非空才显示主按钮）。Events：`@action`（点击按钮）。自带 CSS 插画圆形底与装饰点。外层可包 `.card` 使用。

### 8.6 `<SectionTitle>`
Props：`title:string(required)`、`subtitle?:string`、`moreText?:string`（非空显示右侧“更多 ›”）。Events：`@more`。插槽：默认插槽未使用；`#right` 可替换右侧（用了 right 时 moreText 仍会显示，建议二选一）。左侧有蓝绿渐变竖向标记。

### 8.7 `<ProgressBar>`（额外赠送）
Props：`value:number`（0–100）、`tone?:string='primary'`、`height?:number|string=8`、`showLabel?:boolean=false`、`label?:string='完成进度'`。自动 clamp 0–100；进入时进度条生长动画；轨道/填充自适应容器宽度，可用于统计页或详情页。

## 9. 工具函数

`@/utils/format.js`：
- `formatDateTime(iso, pattern='YYYY-MM-DD HH:mm')` —— 支持 token `YYYY MM DD HH mm ss M D`；无效返回 ''。
- `formatShortDate(iso, withWeekday=false)` → `'12月28日'` / `'12月28日 周一'`；`formatWeekday(iso)` → `'周一'`；`formatTime(iso)` → `'19:00'`。
- `formatDateTimeRange(start, end)`（别名 `formatActivityTime`）—— 同天 `'12月28日 周一 19:00–20:30'`，跨天 `'1月5日 09:00 – 1月7日 09:00'`。
- `relativeDeadline(deadline, now=Date.now())` → `'报名已截止' | '不足 1 小时截止' | '还剩 N 小时报名' | '还剩 N 天 M 小时报名'（≤3 天带小时）| '还剩 N 天报名'`。
- `timeAgo(iso, now=Date.now())` → `'刚刚' | 'N 分钟前' | 'N 小时前' | 'N 天前'`；`getDayGreeting(now)` → 早上好/上午好/中午好/下午好/晚上好/夜深了。
- `toISOPlus8(input=Date.now())` → 带 `+08:00` 的 ISO；`formatNumber(n)` 千分位；`truncate(str,max,suffix)`；`toDate(input)` → Date|null。

`@/utils/status.js`：`CATEGORIES = ['全部','讲座','文艺','体育','志愿','科技','赛事','社团']`、`ACTIVITY_CATEGORIES`、`CATEGORY_META`（每个分类 `{emoji,color,soft}`，可直接用于筛选 / 分类徽标内联样式）、`ACTIVITY_STATUS_META`、`REG_STATUS_META`、`OCCUPYING_REG_STATUSES`、`APPROVED_REG_STATUSES`、`getActivityStatusMeta`、`getRegistrationStatusMeta`、`statusLabel`、`isOccupyingStatus`。
`@/utils/activityRules.js`：纯函数 `getRemaining(activity, registrations=[], now=Date.now())`、`computeStats(activity, registrations=[])`、`computeOverview(activities, registrations=[])`、`durationText(start,end)`（可用于详情 / 报名页自检）。

## 10. 全局 CSS 与视觉规范（`src/styles/global.css`）

- 设计令牌（定义在 `page` 上，可在任意组件用 `var(--c-*)`）：`--c-primary:#2F6BFF`、`--c-primary-dark:#1F4FD8`、`--c-primary-light:#5B8CFF`、`--c-primary-soft:#EAF1FF`、`--c-accent:#0FA99A`、`--c-accent-soft:#E3F8F5`、`--c-warm:#F97316`、`--c-warm-soft:#FFF1E5`、`--c-success:#16A34A`、`--c-success-soft:#E8F7EE`、`--c-warning:#D97706`、`--c-warning-soft:#FFF6E5`、`--c-danger:#E11D48`、`--c-danger-soft:#FFE8EE`、`--c-info:#0284C7`、`--c-info-soft:#E3F4FF`、`--c-violet:#7C5CFC`、`--c-violet-soft:#F0ECFF`、`--c-text:#1F2937`、`--c-text-strong:#0F172A`、`--c-text-sub:#5B6472`、`--c-text-weak:#8A94A6`、`--c-bg:#F5F7FB`、`--c-card:#FFFFFF`、`--c-line:#E6EAF2`、`--c-line-strong:#DCE2EA`、`--c-screen:#0F172A`；`--radius-sm/md/lg/xl/pill`（8/14/20/26/999px）；`--shadow-xs/sm/card/float/primary`；`--app-width:460px`、`--page-pad:20px`、`--nav-space:116px`。
- 常用类：`.page`（根容器，max-width 460，左右 20px padding，底部 116px 留白）、`.page--no-nav`（底部 36px+safe）、`.card`（白卡圆角 20 阴影描边）、`.card-pad`、`.card-pressed`（配合 hover-class）、`.btn` 系列（`btn-primary / btn-accent / btn-warm / btn-soft / btn-white / btn-ghost / btn-danger / btn-danger-soft / btn-success-soft`；尺寸 `btn-xs / btn-sm / btn-lg / btn-block`；按压用 `hover-class="btn-pressed"` 或自带 `:active`）、`.chip` / `.chip-active` / `.chip-soft`、`.tag`、`.divider`、`.pressable`、`.tap-pressed`（通用按压反馈，可作 hover-class）、`.fade-in / .fade-up / .fade-only / .pop-in`（入场动效，可加 inline animation-delay 做列表错峰）、`.clamp-1/2/3`、`.ellipsis`、`.num`（tabular-nums）、`.flex/.flex-col/.items-center/.justify-between/.justify-center/.flex-1/.w-full/.text-center`、文字颜色/字号工具（`.text-sub/.text-weak/.text-primary/.text-danger/.text-success/.text-12/.text-13/.text-14/.font-bold/.font-800`）、间距工具（`.mt-4/8/12/16/20/24`、`.mb-8/12/16/20`）。
- 表单通用类：`.form-item`、`.form-label`（内 `.req` 红色星号）、`.form-input`（高 48 圆角 14，聚焦蓝边）、`.form-textarea`、`.form-hint`、`.form-error`；placeholder 可用 `placeholder-class="input-placeholder"`（颜色 #A3ADBD）。
- 状态色调：给任意元素加 `.tone-primary|success|warning|danger|info|muted|violet|accent|warm` 即得到 `--tone / --tone-soft / --tone-strong` 变量；StatusBadge、ProgressBar 与自定义徽标可直接使用。
- 封面图案：`.cover-pattern` + `.pattern-dots|glow|rings|waves|grid|diagonal`；也可用于卡片缩略图（如我的页报名卡片）。所有视觉纯 CSS / emoji，无外部图片。
- 页面建议结构：`<view class="page"><AppHeader ... /> ...内容... <BottomNav active="hall" /></view>`；需要自己的顶部大图 / 渐变头时可直接写 section（参考 `pages/my/my.vue` 的 `.my-hero`），但页面左右 padding 与底部留白保持一致。用 `hover-class` 做按压态在小程序更稳；不要用 `filter: blur` 过重动画；所有交互元素可点区域建议 ≥ 40px。

## 11. 已知事项 / 演示边界

- 无后端、无真实鉴权与支付；所有数据保存在本机 `uni.setStorageSync`，不同设备 / 浏览器不同步，清除缓存或“重置演示数据”即回到种子状态。
- 微信小程序端使用 `touristappid`，供微信开发者工具测试导入；正式发布需换成真实 AppID 并在公众平台配置业务域名等。
- 种子活动时间相对 `initSeed(now)` 的当天动态生成（+N 天），因此“报名中 / 名额紧张 / 已截止但未开始 / 已结束”等状态在生成时恒成立，但演示跨天或本地数据放久后状态会自然变化；可随时在“我的 → 重置演示数据”刷新。
- H5 使用 hash 路由 + 相对资源路径，可直接静态托管；若部署在 GitHub Pages 子路径下无需额外改 base。H5 与小程序构建均已通过；功能页替换占位后请重新运行两个构建做回归。
- 修改 `src/data/seed.js` 时自检数值（如 org_001 8 个活动、pending 5、歌手 78/80 等）需同步更新 `scripts/store.selftest.mjs` 并运行 `npm run test:store`。
