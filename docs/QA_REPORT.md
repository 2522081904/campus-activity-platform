# 拾光校园 · 独立 QA 验收报告

- 测试角色：独立 QA（只测试与报告，不修改应用源码、package.json、dist 内手改代码；仅执行构建生成 dist，并写 .qa 与 docs/screenshots）
- 项目目录：D:/Users/xt/Documents/deepseek-harness/default-workspace/campus-activity-platform
- 最终验收时间：2026-12-24 09:37–09:41（Asia/Shanghai）；最终证据取自 09:37 重建后的不可变 H5 拷贝 .qa/artifacts/served-h5，09:40 完整 E2E 复跑
- 浏览器：本机 Microsoft Edge 159 / Playwright-core 1.66.1 / headless；未下载浏览器、未使用外网或 CDN
- 被测版本说明：另一协作者在 09:30–09:33 对 audit.vue / my.vue / hall.vue / checkin.vue / review.vue / index.html 有并行修复。首轮中间构建曾见的“审核入口默认选错活动”“favicon 404”“我的页文案”已在最新源码中修复；以下最终结论全部基于修复后的重新构建与重跑，不把旧构建问题计为遗留缺陷。

## 1. 验收结论（最终构建）

| 验证域 | 通过 / 总数 | 失败 | 退出码 / 诊断 |
|---|---:|---:|---|
| npm run test:store | 63 / 63 | 0 | exit 0，stderr 空 |
| npm run build:h5 | 1 / 1 | 0 | exit 0，DONE Build complete，stderr 空 |
| npm run build:mp-weixin | 1 / 1 | 0 | exit 0，DONE Build complete，stderr 空 |
| H5 E2E（A 登录 2 + B 学生 14 + C 组织者 19 + D 管理员/闭环 8 + E 质量 4） | 47 / 47 | 0 | console.error 0 / pageerror 0 / requestfailed 0 |
| 交付截图存在性、PNG 可解码、尺寸读取、去重哈希 | 14 / 14 | 0 | 14 张 SHA-256 前缀均不同 |

**最终自动断言统计：PASS 47，FAIL 0；单测 PASS 63，FAIL 0；构建 PASS 2，FAIL 0。**
**必须修复的阻断项（P0/P1）：无。** 另有 1 项非阻断 UX 观察（P2，见第 6 节）。旧构建的问题已随并行修复消失；未发现新的白屏、数据不一致、横向溢出或控制台异常。

## 2. 构建与单测证据

执行方式：在工作目录用 D:/node.js/node.exe 调用 D:/node.js/node_modules/npm/bin/npm-cli.js，cwd=项目根目录，按约定设置 APPDATA / LOCALAPPDATA / USERPROFILE / HOME 与系统 PATH。

| 命令 | 退出码 | 产物目录 | 文件数 | 总字节 | 约 KiB | 日志 |
|---|---:|---|---:|---:|---:|---|
| npm run test:store | 0 | — | — | — | — | .qa/artifacts/test-store.log |
| npm run build:h5 | 0 | dist/build/h5 | 44 | 833985 | 814.44 | .qa/artifacts/build-h5.log |
| npm run build:mp-weixin | 0 | dist/build/mp-weixin | 87 | 659721 | 644.26 | .qa/artifacts/build-mp-weixin.log |

- store：全部通过 63 项自检用例。覆盖种子 14 活动/7 分类、名额与状态机、三角色权限、报名/取消、活动草稿/提交/审核/驳回/发布/下线/删除、批量审核部分成功、签到/撤销、统计概览、重置、存储恢复。测试时间约 0.4s。
- H5：编译器 5.39（vue3），真实 review.vue 已编译进产物（pages-admin-review-review*.js 与 review*.css 均存在）；index.html 保留内联 SVG favicon；无构建警告/错误。H5 约 9.1s。
- 微信小程序：同一源码编译通过，生成 app.json / app.js / app.wxss、全部页面 js/wxml/wxss/json 及组件、vendor 等 87 个文件；约 7.8s。仅做编译产物验证，未在微信开发者工具真机/模拟器运行（见限制）。
- 汇总：.qa/artifacts/build-summary.json。测试目录 cwd 与项目目录独立解析；测试用静态服务指向 .qa/artifacts/served-h5，避免并行构建替换 hash 资源造成假 404。

## 3. 端到端通过项（最终构建，47/47 PASS）

### A 登录页（A1–A2，2/2）
- 标题“拾光校园｜登录”，品牌“拾光校园 / SHIGUANG CAMPUS / 校园活动服务平台”、主标题“把每一场校园活动，装进你的口袋”、三角色卡（林知夏/学生、顾言/组织者、周老师/院系管理员）及游客入口“先随便逛逛 / 以游客身份进入大厅”全部渲染；.role-card=3，.guest-btn=1。
- 移动 390×844 与桌面 1440×900 均正常。桌面可见 app-shell 宽 460px、x=490，水平居中；移动无横向溢出。

### B 学生端（B1–B14，14/14）
- 点击学生入口免密进入大厅；初始 published 总数为 9（符合“约 8+”），列表首屏 6 张，点“加载更多活动”后 9 张并出现“已展示全部 9 个活动”。
- 搜索“摄影”由列表变为唯一结果“冬日光影 · 校园摄影展”；清空恢复；搜索不存在关键词出现“没有找到相关活动/重置筛选”。分类“志愿”为 1 条；“全部”重置列表（分页回首批 6 条，可再次加载全部，符合分页设计）。
- 新收藏 AI 前沿讲座：点亮后 is-active 且本地 favorites 增加 act_ai_lecture；再次点击取消并移出；第三次新增。原收藏 3 个，最终我的收藏 4 个（摄影展/歌手决赛/读书会/AI 讲座），列表与 header 数均同步。
- 点开“星火杯 · 校园歌手大赛决赛”→#/pages/activity/detail?id=act_singer_final；标题、时间 12月31日 周四 18:30–21:00、地点 星光剧场、主办方、报名进度“已报名 78 / 80 人”、剩余 2、“名额紧张”、活动介绍/亮点/须知均出现；底部主按钮“立即报名”。
- 报名表单只读姓名/学号默认 林知夏 / 2026010218；可编辑默认 人工智能与计算机学院 / 软件工程2402 / 13800138000；出现“本活动报名需经组织者审核”提示。填写的可编辑输入共 3 个，与页面实现一致。
- 负向校验：清空班级后提交被拦截，错误“请填写专业班级”，未产生成功页/记录；恢复班级但未勾选协议提交被拦截，显示“请先阅读并同意…”，未成功。填写班级=软件工程2403、备注=期待现场演出，愿做气氛组！，勾选协议后状态正确。
- 提交后约 0.36s 生成报名并出现成功页，标题“报名已提交，等待组织者审核”，状态徽标待审核，显示报名人 林知夏 · 2026010218、联系电话与活动信息。本地存储（uni H5：{type:'data', data:{...}}）新增 registration：activityId=act_singer_final，userId=stu_001，status=pending，majorClass=软件工程2403，remark 与页面输入一致，checkinCode 为 6 位数字（最终轮 regId=reg_1798076357015）。
- 点“查看我的报名”到“我的”：报名卡由 4 增至 5，第一条为新报名，状态待审核，提示等待组织者审核；头部/标题显示共 5 条记录。
- 刷新页面后仍停留“我的”、currentUser=student 林知夏、新增报名 pending、备注/班级及 4 个收藏均保留。
- 底部导航“我的收藏”正确路由，4 张收藏卡全部展示。
- 截图：login.png、hall.png、detail.png、signup.png（成功页）、favorites.png、my-student.png；另有 .qa/screens/signup-form.png 记录表单填写态。

### C 组织者端（C1–C18 + C10b，19/19）
- C1 学生在“我的”点“退出 / 切换演示账号”，确认 uni-modal 标题退出登录；退出后 currentUser=null，回到登录页（登录为首页，hash 归一为 #/，role-card 可见）。数据与收藏保留。
- C2 组织者顾言进入工作台：累计报名 291 人次（有效 276 人）；待审核报名 6 条；平均签到率 23%，已签到 44 人；我的活动 8 个，已发布 3 个；待办“有 6 条报名待审核”。与 store 从 localStorage 重算的 291/6 一致；8 张活动管理卡。
- C3 点击“待审核报名”KPI（is-tappable）进入 #/pages/organizer/audit/audit，最终版自动激活“星火杯 · 校园歌手大赛决赛 86”，无需手工选活动即可看到新增的林知夏。该入口一致性在最新版 PASS（旧快照曾默认选中已下线、无 pending 的暖冬夜跑；最终不计缺陷）。
- C4 星火杯审核显示“待审核 6 条”（种子 5 + 新报名 1）；列表 6 张 pending 卡，林知夏唯一且展示：软件工程2403、2026010218、人工智能与计算机学院、13800138000、报名留言；统计 tabs：待审核 6 / 已通过 73 / 已签到 0 / 已驳回 2 / 已取消 5 / 全部 86。
- C5 点林知夏“通过审核”：store 状态 approved、checkedIn=false、reviewedBy=org_001、reviewedAt 已写；待审核卡从 6→5；tabs：待审核 5 / 已通过 74 / 已签到 0 / 已驳回 2 / 已取消 5 / 全部 86；卡片从 pending 列表移除。
- C6 点宋以宁“驳回”：弹层显示驳回报名申请；空原因点确认出现“请填写驳回原因”，状态仍 pending；填写“报名信息不完整，请补充后重新报名”后确认，记录 rejected、reviewReason 精确一致；tabs：待审核 4 / 已通过 74 / 已签到 0 / 已驳回 3 / 已取消 5 / 全部 86。
- C7 回工作台：待审核报名 KPI=4，待办“有 4 条报名待审核”，与两次审核一致。
- C8 底部导航“发布”正确进入 editor；发布身份顾言，8 个主题（星海蓝/暮光紫/极光青/落日橙/樱粉霞/森野绿/墨夜黑/棉花糖）；标题/副标题/分类/标签/三项日期时间默认已排（开始 5 天后 19:00、结束 21:00、截止 4 天后 18:00）、地点/容量/审核开关/详情字段/保存草稿/提交审核齐全。空表单点保存草稿被拦截，错误“请填写活动标题（至少 2 个字）”“请填写活动地点”，活动数仍 14。
- C9 活动标题=QA 冬夜读书会、副标题=把冬夜读成一束光、地点=图书馆 · 一楼报告厅；主题由星海蓝切为暮光紫，第二项 .is-active，预览标题/地点实时更新；错误清空。
- C10 保存草稿：约 0.78s 返回工作台，新卡出现（草稿、暮光紫封面、日期12月29日周二19:00–21:00、图书馆地点、0/60），活动总数 14→15，存储 status=draft、organizerId=org_001，最终轮 id=act_1798076388018。
- C10b 新草稿卡点“提交审核”→确认弹窗“提交审核？”→status=pending_review，卡片变待审核并提示审核期间不可修改/删除；可供管理员审核。
- C11 数据看板：4 张 KPI 卡、汇总 hero、单场分析、三条转化漏斗进度、9 行活动对比全部渲染；全文无 NaN/Infinity/undefined。与 store 重算一致：累计有效报名 275（有效状态 pending/approved/checked_in），活动总数 9，累计签到 44，平均签到率 23%，漏斗报名占用率 53% / 审核通过率 100% / 签到率 0%。KPI：累计报名 291、待审核报名 4、已签到 44、已发布 3。
- C12 回工作台→星火杯卡点“签到核验”→#/pages/organizer/checkin/checkin?id=act_singer_final，正确显示星火杯标题/时间/地点。
- C13 签到页初始：已签到 0 / 应到（已通过）74 / 签到率 0%；名单 tabs 待签到 74 / 已签到 0 / 全部 86；无非法数字。
- C14 输入错误码 000000 点核验签到→“签到码不正确，请核对后重试”；报名状态仍 approved，无成功卡。
- C15 填林知夏正确 6 位码并核验：出现“签到成功 / 林知夏 已顺利入场 / 学号 2026010218 · 软件工程2403 / 核销时间 12月24日 09:30”；store status=checked_in、checkedIn=true、checkedInAt=2026-12-24T09:30:28+08:00、checkedInBy=org_001。统计实时 已签到 1 / 应到 74 / 签到率 1%；tabs 待签到 73 / 已签到 1 / 全部 86。
- C16 切“已签到”名单后仅林知夏卡，状态已签到，含“撤销签到”按钮。
- C17 点“撤销签到”弹确认（撤销后恢复已通过/待签到），确认后 store status=approved、checkedIn=false、checkedInAt 清除；统计回 0 / 74 / 0%，tabs 待签到 74 / 已签到 0；切回待签到可见林知夏恢复“待签到 / 核销签到”。
- C18 “我的”组织者视图：顾言/组织者、统计 9 我的活动 / 4 待审核报名 / 23% 平均签到率；快捷入口组织者工作台、发布活动、报名审核（4 条待审核）、数据统计、现场签到；退出入口可用。截图 my-organizer.png。
- 截图：workbench.png、audit.png、editor.png、stats.png、checkin.png、my-organizer.png；参考 .qa/screens/audit-after.png、workbench-after-editor.png、checkin-after-undo.png。

### D 管理员与跨角色闭环（D1–D8，8/8）
- D1 管理员周老师登录到 #/pages/admin/review/review（初始真实审核台，非占位）。此时待审核 2 项：种子 act_career_talk“从校园到职场：产品经理成长分享会”与新提交“QA 冬夜读书会”。2 张 .review-card，各含驳回/通过；tabs 待审核 2 / 已处理 12 / 全部活动 15；顶部 hero、统计 2×2（待审核/已通过待发布/已驳回/已发布）、活动时间地点容量/审核方式/截止、查看详情均渲染，无 NaN/undefined。
- D2 对 QA 新活动点“驳回”：打开“驳回活动申请”底部模态。空原因点确认→错误“请填写驳回原因后再提交（必填）”，状态仍 pending_review。填“活动方案尚不完整，请补充时间安排后重新提交。”点确认，出现 uni-modal“确认驳回申请”→确认后活动 rejected、rejectReason 精确一致，卡片从待审核移除；顶部“待审核 1 项”，剩余 1 张。
- D3 对种子产品经理分享会点“通过”→uni-modal“通过审核”→确认通过后 act_career_talk status=approved，管理员处“全部审核完毕”，tabs 待审核 0 / 已处理 14 / 全部活动 15；出现“暂无待审核活动”空状态。
- D4 底部导航“我的”到管理员视图：周老师/院系管理员，统计全部活动 15 / 待审核活动 0 / 已发布活动 9；院系审核台、活动审核中心、退出入口正常。截图 my-admin.png。
- D5 回组织者工作台，管理员结果已同步：产品经理分享会为“待发布 / 审核已通过！立即上架… / 立即上架”，QA 新活动为“已驳回 / 驳回原因：活动方案尚不完整，请补充时间安排后重新提交。/ 继续编辑 / 重新提交”。store 与 UI 一致。
- D6 点产品经理卡“立即上架”→确认弹窗“立即上架活动？”（内容提示上架后学生可见开放报名）→确认后 act_career_talk status=published；卡片变“已发布”，按钮变为报名审核/数据/签到核验/查看详情/下架；工作台概览“我的活动 9 个，已发布 4 个”（3→4）。
- D7 切回学生林知夏进大厅：列表已发布总数 9→10；搜索“产品经理”命中唯一“从校园到职场：产品经理成长分享会”，卡片状态“报名中 / 已报名 0/80”，说明admin通过→组织者上架→学生可见闭环成立；store status=published。
- D8 搜索被驳回的“QA 冬夜读书会”在大厅无结果（.act-item=0），显示“没有找到相关活动”空态；store 中该活动仍 rejected。驳回→不对外可见闭环成立。
- 截图：review.png、my-admin.png；参考 review-after-reject.png、review-after-approve.png、workbench-after-publish.png、hall-final-search-empty.png。

### E 质量与跨视口（E1–E4，4/4）
- E1 错误处理：访问 #/pages/activity/detail?id=act_not_exist 无白屏，渲染友好缺省“活动不存在或已下架 / 返回活动大厅”；满额活动 act_reading_night 的报名直链被拦截，显示“名额已满”及说明按钮。报名已结束的状态机拦截由 store 自检覆盖；林知夏对唯一已结束种子民谣音乐会已有 checked_in 记录，故端到端未用她验证 ended signup 拦截，见限制。
- E2 游客入口：登录页点“先随便逛逛”→#/pages/hall/hall，currentUser=null，活动卡 6 张，BottomNav 项 0，顶部显示“登录”入口及“登录后收藏与报名”提示；无报错。游客搜索“民谣”在最新版为 2 条（搜索已覆盖描述/亮点等字段，属增强后的预期，不再断言唯一），打开已结束“「冬日回声」校园民谣音乐会”详情见第 6 节 P2 观察。
- E3 跨视口 14 个真实页面状态（login、hall、detail、signup、my-student、favorites、workbench、audit、editor、stats、checkin、my-organizer、review、my-admin）各有 mobile 390×844 与 desktop 1440×900 两套布局测量，共 28 条记录：
  - mobile：全部 documentElement.scrollWidth=390，最大横向溢出 0px（要求 <= innerWidth+2）。
  - desktop：全部 scrollWidth=1440，app-shell 宽集合 [460]px；每个页面 x=490、水平居中；不存在底部导航横跨 1440 全屏。
  - 底部导航：学生/组织者页面桌面宽 432px、x=504（居中，小于 460）；移动宽 362px、x=14。管理员页桌面宽 224px、x=608；移动宽 224px、x=83，均居中。固定在视口底部的测量 y=824（desktop）/768（mobile）。
- E4 最终构建全流程浏览器诊断：console.error=0，pageerror=0，requestfailed=0；最终 e2e-progress.json diags=[]。最终版内联 SVG favicon 生效，无 /favicon.ico 请求失败；动态 chunk 全部加载成功。
- 截图证据：checkin.png 为最终签到成功后状态；.qa/screens/guest-ended-detail.png 为游客已结束活动详情参考；其余桌面参考见第 5 节。

## 4. 失败项 / 缺陷清单（最终构建）

最终构建完整复跑：无 FAIL、无 ERROR、无 P0、无 P1。历史中间快照出现过的审核入口默认选中与 favicon 404 已在最新源码中修复并于 09:37 后最终构建复测 PASS，因此不列为遗留缺陷；建议保留当前回归基线。

## 5. 交付截图校验

目录：campus-activity-platform/docs/screenshots。全部为本次最终构建真实页面 Playwright 截屏（PNG，fullPage，animations=disabled），非占位；14 张均存在、可读 PNG 头、哈希互不相同。另保留/更新 foundation 相关 my-student.png、my-organizer.png、my-admin.png。

| 文件（docs/screenshots/） | 视口 / 像素 | 字节 | 页面状态 | 结果 |
|---|---|---:|---|---|
| login.png | 390×923 | 210427 | 登录页三角色卡+游客 | PASS |
| hall.png | 390×2940 | 522413 | 学生林知夏大厅，已加载更多 | PASS |
| detail.png | 390×2079 | 258641 | 星火杯歌手决赛详情，78/80、立即报名 | PASS |
| signup.png | 390×1103 | 137880 | 报名已提交等待组织者审核成功页 | PASS |
| favorites.png | 390×1901 | 302866 | 我的收藏4张（含新增AI讲座） | PASS |
| my-student.png | 390×2011 | 209975 | 林知夏我的，5条报名含新pending | PASS |
| workbench.png | 390×4083 | 431699 | 顾言工作台，待审核报名6条 | PASS |
| editor.png | 390×2742 | 242761 | 新活动填写完成、主题切到暮光紫 | PASS |
| audit.png | 390×2424 | 211993 | 星火杯待审核列表，含林知夏及留言 | PASS |
| stats.png | 390×2421 | 274238 | 数据看板，数值/进度条/对比正常 | PASS |
| checkin.png | 390×1358 | 239490 | 签到成功卡+已签到名单林知夏 | PASS |
| review.png | 390×1643 | 233774 | 管理员待审核2项（种子+新建QA） | PASS |
| my-organizer.png | 390×1169 | 129468 | 顾言我的、快捷入口/统计 | PASS |
| my-admin.png | 390×977 | 123685 | 周老师我的、院系审核台/统计 | PASS |

- 存在性校验 14/14，PNG 解码宽高读取 14/14，SHA-256 去重 14/14。字节数为实际文件大小；宽高取自 PNG IHDR。
- 桌面参考（.qa/screens/desktop-*.png，均 1440×900）：desktop-login.png、desktop-hall.png、desktop-favorites.png、desktop-workbench.png、desktop-audit.png、desktop-editor.png、desktop-stats.png、desktop-checkin.png、desktop-my-organizer.png、desktop-review.png、desktop-my-admin.png。移动参考还包括 signup-form.png、audit-after.png、review-after-reject.png、review-after-approve.png、workbench-after-editor.png、workbench-after-publish.png、hall-final-search-empty.png、guest-hall.png、guest-ended-detail.png、checkin-after-undo.png。.qa/screens 内另有开发探针阶段旧文件（explore-*/probe-*），不属于交付引用。

## 6. 次要问题与建议（非阻断）

### P2-01 游客查看“已结束”活动时，详情底部仍显示可用主按钮“登录后报名”
- 严重度：P2（UX/文案一致性建议，不影响数据，不阻断报名/审核主流程）。
- 复现步骤：登录页退出/清空登录态→以游客“先随便逛逛”进大厅→搜索“民谣”（最终版命中 2 条，选择已结束的「冬日回声」校园民谣音乐会）→打开详情，卡片徽标“已结束”，页面底部操作栏显示“登录后报名”且可点击；点击跳转到登录页（/#/，3 张角色卡）。参考 .qa/screens/guest-ended-detail.png。
- 实际：详情主按钮“登录后报名”（.bar-main，无 is-disabled）；store currentUser=null。期望：对已结束活动显示不可点击的“活动已结束”，或至少明确提示已结束而非引导报名。
- 代码定位：src/pages/activity/detail.vue:444，primary computed 在判断活动是否结束/截止前先执行 if (!user.value) return { text: '登录后报名', enabled: true, action: 'login' };；后续按 info.isEnded 等的禁用分支只对已登录学生执行。主按钮渲染与点击在 detail.vue:526 附近 handlePrimary。
- 建议：将已结束/已截止的禁用状态判断置于游客 CTA 之前，或对游客 ended 状态改文案并禁用。该问题不是自动断言 FAIL（最终 E2 记录实际行为并确认可回登录），建议有余量再优化。

### 过程观察（不列为缺陷）
- 审核选择：旧快照曾见“待审核报名KPI→审核页默认落在暖冬荧光夜跑”，最终源码 audit.vue chooseDefault 已优先按 pending 数量/最新时间选活动，最终复测自动选中星火杯并见林知夏。
- favicon：旧快照首次加载有 /favicon.ico 404 console.error；最终 root index.html 内联 SVG 图标已进构建产物，最终 E4 诊断三项均 0。
- 签到页初始一次性渲染 74 条已通过待签到记录，移动整页高度约 9393–9507px，属全量名单正常滚动长度，不是横向溢出或布局异常；筛选到“已签到”一条或空状态时页面高度回到 1358–1390px，撤销后统计/名单回退正常。
- 大厅最终版搜索“民谣”返回 2 条，是 filtered 扩大检索 title/subtitle/location/organizer/tag/category/description/highlights/targetAudience 的结果；同名活动仍唯一可定位，不属于重复渲染错误。

## 7. 测试覆盖限制与未测边界

1. 仅执行真实浏览器 headless Edge（Chromium）自动化；未测 Firefox/Safari、真实移动设备、触屏手势、微信开发者工具/真机小程序运行。微信小程序仅验证生产构建成功及产物数量/大小。
2. 仅测纯前端本机演示版：无后端、真实鉴权、网络延迟/断开、支付、并发多端同步或跨设备同步；本地存储容量/损坏/版本迁移未做破坏性注入测试。
3. 主链路用顾言名下“星火杯 · 校园歌手大赛决赛”验证审核→签到→撤销（需审核、名额紧张、published），未逐一报名全部 14 个种子；其余状态机边界（草稿/驳回/满额/截止/下线/删除权限、批量审核部分失败、已签到不可取消等）由 store 自检覆盖，不等同于全部页面 UI 覆盖。
4. 编辑器新建链路实际验证了主题切换、日期默认排期、必填校验、保存草稿、提交审核；未在 UI 中逐项修改 picker 日期/时间验证非法时间先后、容量 0/负数、报名审核开关 off、活动标签上限等所有表单边界；日期排列/字段合法性主要由 store 自检覆盖。未测试所有下架/删除二次确认 UI。
5. 管理员实际验证了驳回必填原因（空原因拦截）与确认、通过确认、待审核清空、组织者同步与上架闭环；未在 UI 中批量审核活动（该功能不存在）、未逐一点击编辑重提驳回后的新活动（仅验证工作台可见已驳回与可编辑/重新提交按钮）。
6. 学生端实际验证了需审核活动报名→pending；无需审核自动通过报名、已取消历史/已有报名重复提交、免费名额≥等由 store 自检覆盖；林知夏对民谣音乐会已有 checked_in，因此未用其验证 ended 报名拦截，仅满额 raw signup 被 UI 阻断；游客已结束详情观察见 P2-01。
7. 桌面参考以 1440×900 Chromium 视口测量与截屏；视觉检查依赖真实 DOM 文案、盒模型测量、PNG 非空唯一性，不覆盖主观像素级设计验收、不同 DPI/缩放或浏览器字体差异。
8. 测试期间另一协作者并行改动源码/重建；最终质量结论只对应 09:37 本报告重建快照 .qa/artifacts/served-h5 及对应 dist。若交付后源码再变，应重新跑 .qa/e2e.mjs 与构建。

## 8. 复现与产物索引

- 静态服务脚本：.qa/serve.mjs（仅绑定 127.0.0.1:4180；测试结束已终止本次启动的进程）
- E2E：.qa/e2e.mjs（工作目录执行 D:/node.js/node.exe .qa/e2e.mjs；需先用 serve.mjs 在 4180 提供快照或 dist/build/h5）
- 原始执行日志：.qa/artifacts/e2e-run.log；结构化结果/状态/截图/布局：.qa/artifacts/e2e-progress.json
- 构建日志：.qa/artifacts/build-h5.log、build-mp-weixin.log、test-store.log；汇总 .qa/artifacts/build-summary.json
- 构建产物：campus-activity-platform/dist/build/h5（44 文件，833985 字节）、dist/build/mp-weixin（87 文件，659721 字节）
- 交付截图：campus-activity-platform/docs/screenshots/*.png；参考截图与探针：.qa/screens、.qa/probe*.mjs
- 清理：本次启动的 headless Edge 均由脚本 finally 中 browser.close() 关闭；静态服务 PID 记录于 .qa/artifacts/serve.pid，验证完成后关闭。未修改应用 src、package.json 或锁文件。
