# 后端接入联调 QA 报告

- 验证时间：2026-12-24 11:00（Asia/Shanghai）
- 环境：Windows / Node v26.13.0 / Edge 159 headless / 390×844
- 后端：http://127.0.0.1:3000/api（Express 4 + node:sqlite，数据文件 server/data/campus.sqlite）
- 前端：http://127.0.0.1:4178（dist/build/h5 最新构建）
- 结论：**全栈接入核心流程全部通过（9/9 检查点）**，真实后端模式下 UI 操作已确认写入 SQLite；上游 47/47 纯前端回归继续适用于离线回退模式。

## 已验证项

| # | 检查点 | 结果 | 证据 |
|---|---|---|---|
| 1 | 后端自动化测试 | PASS | 28/28，0 失败 |
| 2 | 前端 Store 本地回退自检 | PASS | 63/63 |
| 3 | H5 / 微信小程序双端构建 | PASS | npm run build:h5、build:mp-weixin 均成功 |
| 4 | 自动探测 + 学生真实登录 | PASS | 打开页面依次请求 GET /api/health、GET /api/bootstrap；点击学生登录触发 POST /api/auth/login 200 及 GET /api/bootstrap；大厅显示 6 张首屏活动卡；localStorage 存在 shiguang-campus-token（172 字符，不记录明文）；该页 console/pageerror 为 0 |
| 5 | 学生 UI 报名写入后端 | PASS | 打开“星火杯 · 校园歌手大赛决赛”详情，主按钮“立即报名”→ 报名页勾选协议并提交 → 成功页“报名已提交，等待组织者审核”；随后用学生 JWT 请求后端 bootstrap，查到林知夏在 act_singer_final 新增 1 条 status=pending 记录、majorClass=软件工程2402、6 位签到码；页面 console/pageerror 为 0 |
| 6 | 组织者工作台/审核入口与后端同步 | PASS | 以顾言登录后工作台显示累计报名 291、待审核报名 6 条、平均签到率 23%；点击待审核 KPI 进入审核页，默认激活“星火杯 · 校园歌手大赛决赛 86”，可见刚报名的林知夏卡片 1 张 |
| 7 | 组织者通过报名写回 SQLite | PASS | 点击林知夏卡片的“通过审核”后，以组织者 JWT 查询后端 bootstrap：记录 status 变为 approved，reviewedBy=org_001，reviewedAt 已写入；页面 console/pageerror 为 0 |
| 8 | 管理员驳回活动写回 SQLite | PASS | 管理员周老师进入审核中心，对种子待审核活动“从校园到职场：产品经理成长分享会”点击驳回并填写原因；以管理员 JWT 查询后端：status=rejected、rejectReason 与填写内容完全一致；页面 console/pageerror 为 0 |
| 9 | 脱离后端时的本地回退 | PASS | 新上下文拦截全部 /api/** 请求后打开预览，登录页仍显示 3 张角色卡；学生登录后大厅仍显示 6 张活动卡，无 pageerror，证明 GitHub Pages 静态演示可用 |

## 实现核对

- 前端 API 客户端：src/api/client.js，uni.request 跨端封装，默认 API_BASE=http://127.0.0.1:3000/api，JWT 存于 shiguang-campus-token。
- 数据模式：src/store/app.js 的 dataMode 为 local 或 api；init 先本地水合，再通过 /api/health 自动探测；成功切换 API 模式并请求 /api/bootstrap；每次写操作调用 REST 接口后重新水合。
- 后端分层：server/src/routes → services → db.js（同步 node:sqlite、事务名额校验、外键/审计日志）；鉴权 JWT + bcryptjs 哈希，角色与归属校验。
- 测试结束已调用 POST /api/demo/reset 恢复默认种子库，不保留验收时新增的报名/审核改动。

## 已知边界与未验证项

- 运行时默认数据库是 SQLite 文件库；server/sql/schema.mysql.sql 提供 MySQL 8 DDL，但本机 MySQL 5.7 服务停止，未在真实 MySQL 上执行或联调；切换 MySQL 需另改数据访问层。
- 微信小程序端仅验证编译产物；本轮自动化在 Edge 桌面 H5 完成，未在微信开发者工具/真机运行。
- 用户端登录页“一键角色进入”调用后端演示登录端点；生产应关闭并使用真实账号密码（演示统一密码 Campus@2026，JWT 默认 secret 仅限开发）。
- 离线回退模式仍是本地种子/本地存储，不与真实后端同步；在线 GitHub Pages 属静态预览，默认走回退模式。
- 未实现 Redis、真实文件/封面上传、微信登录/订阅消息、真实摄像头扫码；签到采用 6 位签到码核验。
- 逐页 47 项视觉/端到端回归见 docs/QA_REPORT.md（纯前端回退模式）；本报告专注真实后端接入关键链路。
