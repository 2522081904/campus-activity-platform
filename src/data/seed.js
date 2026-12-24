/**
 * 拾光校园 · 演示种子数据（确定性、相对当前时间动态生成）
 * 调用 initSeed(now = Date.now()) 得到全新的 { activities, registrations, favorites }。
 * 时间全部以 +08:00 的 ISO 字符串保存，显示时由 utils/format.js 格式化。
 */
import { DEMO_USERS } from './users.js';

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;
const MIN = 60 * 1000;
const pad2 = (n) => String(n).padStart(2, '0');
const pad4 = (n, len = 4) => String(n).padStart(len, '0');

/** 时间戳 -> 带 +08:00 的 ISO 字符串 */
function iso8(ts) {
  const d = new Date(ts + 8 * HOUR);
  return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate()) + 'T' + pad2(d.getUTCHours()) + ':' + pad2(d.getUTCMinutes()) + ':' + pad2(d.getUTCSeconds()) + '+08:00';
}

const SURNAMES = ['陈', '林', '沈', '江', '温', '宋', '周', '陆', '方', '韩', '何', '白', '程', '杜', '叶', '苏', '秦', '唐', '许', '顾', '夏', '乔', '赵', '钱', '孙', '李', '王', '张', '吴', '郑', '冯', '蒋', '高', '罗', '谢', '梁'];
const GIVEN = ['星遥', '予安', '以宁', '清和', '知夏', '思齐', '知有', '若溪', '知微', '以沫', '知意', '知秋', '一诺', '思源', '嘉禾', '梓涵', '清欢', '小满', '晨曦', '欣然', '思远', '明轩', '诗雨', '景行', '云舒', '可欣', '子墨', '安然', '亦辰', '书瑶', '念之', '沐阳', '锦程', '初晴', '予诺', '松'];
const COLLEGES = ['人工智能与计算机学院', '经济管理学院', '外国语学院', '人文与艺术学院', '机械工程学院', '土木工程学院', '新能源与材料学院'];
const CLASSES = ['软件工程2402', '计算机科学与技术2401', '数据科学与大数据技术2302', '会计学2403', '英语2401', '汉语言文学2301', '视觉传达设计2402', '机械设计制造2401', '土木工程2402', '新能源材料2401', '网络工程2302', '信息管理与信息系统2401'];
const REMARKS = ['想认识更多志同道合的朋友～', '第一次参加，期待体验！', '和室友一起报名，希望能同行。', '愿意配合现场安排，按时参加。', '对活动内容很感兴趣，希望能入选。'];

export function initSeed(now = Date.now()) {
  // 以 +08:00 的“今天零点”为基准，保证每天生成的日期都落在相对的 +N 天上
  const dayStart = Math.floor((now + 8 * HOUR) / DAY) * DAY - 8 * HOUR;
  const at = (dayOffset, h = 0, m = 0) => dayStart + dayOffset * DAY + h * HOUR + m * MIN;
  const isoAt = (dayOffset, h = 0, m = 0) => iso8(at(dayOffset, h, m));
  const ago = (hours) => iso8(now - hours * HOUR);
  const later = (hours) => iso8(now + hours * HOUR);

  const ORG = {
    org_001: { name: '顾言', display: '星火社团 · 校园文化活动中心' },
    org_002: { name: '陈予安', display: '青禾读书会' },
    org_003: { name: '苏晚晴', display: '校学生会文艺部' },
    org_004: { name: '陆知行', display: '创新创业学院' },
    org_005: { name: '许嘉木', display: '青年志愿者协会' },
    org_006: { name: '许嘉木', display: '校体育运动委员会' },
  };
  const orgDisplay = (id) => ORG[id].display;

  const activities = [
    {
      id: 'act_ai_lecture',
      title: 'AI 前沿讲座：当大模型走进校园',
      subtitle: '从一句提示词到智能体，和算法工程师一起看懂大模型的现在与未来',
      category: '讲座',
      tag: '热门讲座',
      cover: { gradient: 'linear-gradient(135deg, #142B6F 0%, #2F6BFF 52%, #5BA8FF 100%)', accent: '#BBD8FF', emoji: '🤖', kicker: 'AI TALKS · 前沿讲座', pattern: 'dots' },
      startTime: isoAt(4, 19, 0),
      endTime: isoAt(4, 20, 30),
      registrationDeadline: isoAt(3, 18, 0),
      location: '砺志楼 · 学术报告厅',
      organizer: orgDisplay('org_001'),
      organizerId: 'org_001',
      capacity: 120,
      auditRequired: false,
      status: 'published',
      description: [
        '大模型正在重新定义我们学习和创造的方式。本次讲座邀请一线算法工程师回到校园，用最通俗的语言拆解大模型背后的核心原理：它如何理解一句话，又如何一步步学会推理与创作。',
        '从课堂笔记整理、编程辅助到科研灵感碰撞，主讲人将结合真实案例，演示 AI 工具在大学生日常学习中的高效用法，并现场回应“我们该具备哪些能力才不会被替代”的困惑。',
        '无论你是第一次接触人工智能，还是已经在做相关项目，都能在这里带走一份属于自己的 AI 学习路线图。',
      ],
      highlights: ['一线算法工程师亲临校园，30 分钟讲透大模型核心原理', '现场演示 5 个学生党必备的 AI 学习工作流', '圆桌互动：AI 时代，大学生最值得培养的三种能力'],
      notices: ['请提前 15 分钟凭报名成功页面入场，讲座开始后请从后门安静入场。', '现场座位有限，报名后如无法参加请提前取消，把名额留给同学。', '讲座结束后设有 20 分钟自由交流环节，欢迎带着问题来。'],
      contact: '星火社团 顾言 13912345678',
      targetAudience: '全体在校学生（零基础友好）',
      createdAt: ago(240),
      updatedAt: ago(30),
      views: 1286,
    },
    {
      id: 'act_photography_exhibit',
      title: '冬日光影 · 校园摄影展',
      subtitle: '把冬天装进取景框：128 幅学生作品，记录校园里被忽略的温柔瞬间',
      category: '文艺',
      tag: '冬日限定',
      cover: { gradient: 'linear-gradient(135deg, #3B2F63 0%, #8E5EA2 48%, #F0A27B 100%)', accent: '#FFE3CC', emoji: '📷', kicker: 'WINTER LIGHT · 摄影展', pattern: 'glow' },
      startTime: isoAt(5, 10, 0),
      endTime: isoAt(12, 20, 0),
      registrationDeadline: isoAt(4, 18, 0),
      location: '艺术楼 · 一层光影展厅',
      organizer: orgDisplay('org_003'),
      organizerId: 'org_003',
      capacity: 60,
      auditRequired: false,
      status: 'published',
      description: [
        '一场关于冬天的观察练习。历经两个月的征集，我们从 600 余幅来稿中选出 128 幅作品，分为「雪落无声」「窗里有光」「归途」「校园的猫」四个章节。',
        '展览不只关于摄影技巧，更关于我们如何看见：清晨六点的操场薄雾、图书馆窗边的暖光、食堂门口呵出的白气……这些微小的瞬间，构成了属于我们的冬日记忆。',
        '现场设有留言墙与明信片盖章点，也欢迎带上你的相机，在「一日取景框」互动区留下你眼中的冬天。',
      ],
      highlights: ['128 幅学生原创摄影作品，四大冬日主题章节', '现场免费领取限定明信片，参与“一日取景框”互动', '周末两场摄影师导览，听作者讲述照片背后的故事'],
      notices: ['展览免费开放，预约成功后可于展期内任意一天参观。', '展厅内请勿触摸作品，拍照时请关闭闪光灯。', '请爱护展品与现场布置，文明观展。'],
      contact: '校学生会文艺部 苏晚晴',
      targetAudience: '全校师生及摄影爱好者',
      createdAt: ago(190),
      updatedAt: ago(22),
      views: 734,
    },
    {
      id: 'act_singer_final',
      title: '星火杯 · 校园歌手大赛决赛',
      subtitle: '十二强集结，这个冬夜用歌声点燃青春！',
      category: '文艺',
      tag: '一票难求',
      cover: { gradient: 'linear-gradient(135deg, #3A0F35 0%, #C2255C 42%, #FF9F43 100%)', accent: '#FFE1B8', emoji: '🎤', kicker: 'SHIGUANG FINALS · 巅峰之夜', pattern: 'rings' },
      startTime: isoAt(7, 18, 30),
      endTime: isoAt(7, 21, 0),
      registrationDeadline: isoAt(5, 20, 0),
      location: '大学生活动中心 · 星光剧场',
      organizer: orgDisplay('org_001'),
      organizerId: 'org_001',
      capacity: 80,
      auditRequired: true,
      status: 'published',
      description: [
        '历时一个月的海选与复赛，十二位唱将终于站上决赛舞台。流行、民谣、摇滚、音乐剧……他们带着各自的故事，准备用歌声点亮这个冬夜。',
        '决赛分为「自选金曲」「指定主题」「冠军加冕」三大轮次，专业评审与 30 位大众评审共同投票，现场还将揭晓“最佳舞台表现奖”与“最具人气歌手”。',
        '这不仅是一场比赛，更是一场属于全体同学的冬日音乐派对。带上你的掌声和荧光棒，来星光剧场见证冠军的诞生！',
      ],
      highlights: ['从 60 多位海选选手中脱颖而出的 12 强同台竞演', '三大轮次：自选金曲、指定主题、冠军加冕夜', '现场大众评审团，你的一票决定“最佳舞台表现奖”'],
      notices: ['报名需经组织者审核，通过后凭电子报名凭证入场；座位先到先得，请听从工作人员引导就座。', '演出期间请将手机调至静音，尊重每一位选手的演出。', '本场不设退票，报名前请确认时间；因故无法到场请提前取消报名。'],
      contact: '星火社团 顾言 13912345678',
      targetAudience: '全校师生',
      createdAt: ago(200),
      updatedAt: ago(12),
      views: 2136,
    },
    {
      id: 'act_folk_concert',
      title: '「冬日回声」校园民谣音乐会',
      subtitle: '五支校园乐队，一个围炉般的冬夜，把故事唱给彼此听',
      category: '文艺',
      tag: '精彩回顾',
      cover: { gradient: 'linear-gradient(135deg, #1F2A44 0%, #3D5A80 46%, #D9A066 100%)', accent: '#FFE8C7', emoji: '🎸', kicker: 'WINTER ECHO · 民谣音乐会', pattern: 'waves' },
      startTime: isoAt(-6, 19, 0),
      endTime: isoAt(-6, 20, 30),
      registrationDeadline: isoAt(-7, 20, 0),
      location: '大学生活动中心 · 小剧场',
      organizer: orgDisplay('org_001'),
      organizerId: 'org_001',
      capacity: 50,
      auditRequired: false,
      status: 'published',
      description: [
        '如果冬天有声音，大概是木吉他的和弦，和轻轻跟唱的合唱。五支校园乐队用一晚的时间，唱了关于故乡、成长、遗憾与期待的歌。',
        '从《南方姑娘》到原创曲目《晚自习后的风》，每一首歌背后都有一段属于校园的故事。观众们举着手机星光，把小小的剧场变成了一片温暖的银河。',
        '感谢每一位到场的你，让这个冬夜有了回声。活动回顾照片与歌单已在星火社团公众号发布，敬请留意。',
      ],
      highlights: ['五支校园乐队轮番登台，两小时不插电式温暖现场', '原创曲目《晚自习后的风》首次公开演出', '到场观众均可领取限定歌词书签与热可可'],
      notices: ['活动已结束，感谢每一位到场同学的支持与配合。', '如有物品遗失，请联系星火社团工作人员认领。', '欢迎关注后续「星火音乐季」系列活动。'],
      contact: '星火社团 顾言 13912345678',
      targetAudience: '全校师生',
      createdAt: ago(336),
      updatedAt: ago(144),
      views: 1680,
    },
    {
      id: 'act_orienteering',
      title: '校园定向越野挑战赛',
      subtitle: '一张地图，十个打卡点，和队友一起重新发现熟悉的校园',
      category: '体育',
      tag: '团队协作',
      cover: { gradient: 'linear-gradient(135deg, #0B3D3A 0%, #0F8F82 48%, #7BD389 100%)', accent: '#D8FFE2', emoji: '🧭', kicker: 'CAMPUS ORIENTEERING · 定向越野', pattern: 'grid' },
      startTime: isoAt(8, 9, 0),
      endTime: isoAt(8, 12, 0),
      registrationDeadline: isoAt(6, 18, 0),
      location: '东区运动场 · 起点草坪',
      organizer: orgDisplay('org_006'),
      organizerId: 'org_006',
      capacity: 100,
      auditRequired: false,
      status: 'published',
      description: [
        '你有多久没有好好逛过我们的校园了？这一次，把熟悉的林荫道、老图书馆的钟楼、湖边的长廊变成一张藏宝图，在奔跑与思考中重新认识它。',
        '比赛设置个人组与四人团队组两条路线，全程约 3 公里，分布 10 个趣味打卡点。每个点位都有小任务——也许是解开一道谜题，也许是和队友完成一次合影。',
        '不拼绝对速度，拼的是观察力、方向感和默契。完赛即可获得纪念奖牌，成绩优异的队伍还有机会赢取运动好礼。',
      ],
      highlights: ['专业制图团队设计 10 个趣味打卡点，覆盖校园隐藏地标', '个人组 / 四人团队组两条路线，零基础也能轻松完赛', '完赛即可领取纪念奖牌与冬日热饮券'],
      notices: ['请穿着适合运动的服装与运动鞋，提前 20 分钟到场检录。', '参赛者需确认自身身体状况适合中等强度运动，如有不适请及时联系现场医护点。', '团队组请由队长统一报名，并在备注中填写队员姓名。'],
      contact: '校体育运动委员会 许嘉木',
      targetAudience: '全体在校学生，身体健康、热爱运动',
      createdAt: ago(150),
      updatedAt: ago(25),
      views: 902,
    },
    {
      id: 'act_volunteer_teach',
      title: '周末微光支教志愿者招募',
      subtitle: '用一个周末，做一次孩子眼里的“大朋友”',
      category: '志愿',
      tag: '志愿时长',
      cover: { gradient: 'linear-gradient(135deg, #134E4A 0%, #0FA99A 45%, #A7E8C8 100%)', accent: '#E0FFF2', emoji: '🌱', kicker: 'A LITTLE LIGHT · 微光支教', pattern: 'glow' },
      startTime: isoAt(9, 8, 0),
      endTime: isoAt(9, 17, 0),
      registrationDeadline: isoAt(6, 18, 0),
      location: '南岸社区 · 微光支教点（东门集合出发）',
      organizer: orgDisplay('org_005'),
      organizerId: 'org_005',
      capacity: 24,
      auditRequired: true,
      status: 'published',
      description: [
        '在南岸社区，有一群周末缺少陪伴的孩子。他们喜欢听故事，喜欢问“为什么天空是蓝色的”，也喜欢拉着大哥哥大姐姐的手做游戏。这个周末，我们想邀请你成为他们的“微光老师”。',
        '本次支教设置绘本阅读、趣味科学、美术手工、音乐律动四大课程方向，你可以根据自己的特长选择。没有教学经验也没关系——我们会提供完整教案和行前培训，还有有经验的领队全程带队。',
        '你带去的不只是一节课，更是一段被认真倾听的时光。而他们回赠你的，可能是这个冬天最清澈的笑容。',
      ],
      highlights: ['四大课程方向任选：绘本阅读 / 趣味科学 / 美术手工 / 音乐律动', '提供行前培训与完整教案，无教学经验也能自信站上讲台', '计入志愿服务时长，并颁发志愿服务证明'],
      notices: ['报名需经组织者审核，审核通过后方视为报名成功，请留意通知。', '志愿者需年满 18 周岁，能够完整参加行前培训与当天活动。', '请如实填写特长与可授课方向，方便我们为你匹配班级。'],
      contact: '青年志愿者协会 许嘉木',
      targetAudience: '有耐心、有爱心的全体在校学生',
      createdAt: ago(168),
      updatedAt: ago(8),
      views: 976,
    },
    {
      id: 'act_open_hackathon',
      title: '开源黑客松 48h',
      subtitle: '把脑海里的点子，写成这个冬天最酷的代码',
      category: '科技',
      tag: '组队参赛',
      cover: { gradient: 'linear-gradient(135deg, #0B1220 0%, #163B6B 50%, #00B8D9 100%)', accent: '#9FF3FF', emoji: '💻', kicker: 'OPEN SOURCE · 48H HACKATHON', pattern: 'grid' },
      startTime: isoAt(12, 9, 0),
      endTime: isoAt(14, 9, 0),
      registrationDeadline: isoAt(10, 22, 0),
      location: '创新创业学院 · 创客空间 3F',
      organizer: orgDisplay('org_004'),
      organizerId: 'org_004',
      capacity: 60,
      auditRequired: true,
      status: 'published',
      description: [
        '48 小时，一个点子，一群并肩作战的伙伴。开源黑客松邀请你在两天两夜的时间里，从 0 到 1 完成一个开源小项目——可以是一个校园效率工具、一个公益信息平台，也可以是一个有趣的开源硬件装置。',
        '现场将开放多个技术工作坊：前端交互、后端架构、AI 应用、产品设计，还有往届获奖学长学姐担任导师巡场。你可以个人报名，组委会会帮你找到互补的队友；也欢迎整队参加。',
        '我们相信，开源不只是代码的共享，更是好奇心的彼此点亮。代码不必完美，但想法值得被看见。',
      ],
      highlights: ['48 小时极限开发，从 0 到 1 完成一个开源小项目', '导师巡场 + 技术工作坊，前端、后端、设计都能找到搭子', '丰厚奖品与创新创业学分，优秀项目推荐参加省级赛事'],
      notices: ['报名需经审核，请在备注中填写你的技术方向（前端 / 后端 / 设计 / 产品）及可参与时间。', '可个人报名，组委会将协助组队；也可备注已有队友姓名。', '请自带笔记本电脑与充电设备，现场提供电源、网络与夜宵。'],
      contact: '创新创业学院 陆知行',
      targetAudience: '全体在校学生，鼓励跨专业组队',
      createdAt: ago(140),
      updatedAt: ago(18),
      views: 1532,
    },
  ];
  activities.push(
    {
      id: 'act_challenge_cup',
      title: '“挑战杯”校内选拔赛 · 冬季路演',
      subtitle: '二十支团队同台路演，看青年创意如何照进现实',
      category: '赛事',
      tag: '院级选拔',
      cover: { gradient: 'linear-gradient(135deg, #2B1B4D 0%, #5B3FD6 48%, #F0A6FF 100%)', accent: '#F4E1FF', emoji: '🏆', kicker: 'CHALLENGE CUP · 项目路演', pattern: 'rings' },
      startTime: isoAt(3, 14, 0),
      endTime: isoAt(3, 17, 30),
      // 报名刚截止、活动尚未开始：用于演示“报名已截止”状态
      registrationDeadline: iso8(now - 2 * HOUR),
      location: '明德楼 · 一楼路演厅',
      organizer: orgDisplay('org_004'),
      organizerId: 'org_004',
      capacity: 50,
      auditRequired: true,
      status: 'published',
      description: [
        '“挑战杯”校内选拔赛进入路演阶段！经过初评，共有二十支团队入围冬季路演，项目覆盖人工智能、绿色低碳、文化创意、智慧校园等赛道。',
        '每支团队有 6 分钟展示与 4 分钟答辩时间，由业界投资人、技术专家与校内导师组成的评审团现场打分，最终选拔出代表学校参加上一级赛事的优秀项目。',
        '欢迎对创新创业感兴趣的同学到场观摩，看看身边的同学正在如何用专业所学回应真实世界的问题。',
      ],
      highlights: ['20 支入围团队现场路演，覆盖人工智能、绿色低碳、文化创意等赛道', '业界投资人、技术专家现场点评，给予一对一优化建议', '设置观众投票通道，评选“最具人气项目奖”'],
      notices: ['观众报名需经审核，审核通过后凭通知入场。', '请提前 15 分钟入场，路演期间请保持安静并将手机调至静音。', '现场座位有限，请确认时间后报名。'],
      contact: '创新创业学院 陆知行',
      targetAudience: '全校师生（观摩学习）',
      createdAt: ago(288),
      updatedAt: ago(4),
      views: 1108,
    },
    {
      id: 'act_reading_night',
      title: '青禾读书会 · 十二月共读夜',
      subtitle: '围坐一桌，聊聊《我与地坛》里那些关于生命与冬天的句子',
      category: '社团',
      tag: '免费共读',
      cover: { gradient: 'linear-gradient(135deg, #3E2A1E 0%, #8B5E3C 48%, #E8B97A 100%)', accent: '#FFE9C9', emoji: '📖', kicker: 'READING NIGHT · 十二月共读', pattern: 'waves' },
      startTime: isoAt(10, 19, 0),
      endTime: isoAt(10, 21, 0),
      registrationDeadline: isoAt(9, 18, 0),
      location: '图书馆 · 一楼共读空间',
      organizer: orgDisplay('org_002'),
      organizerId: 'org_002',
      capacity: 30,
      auditRequired: false,
      status: 'published',
      description: [
        '十二月的夜晚，最适合围坐在一起读一点慢文字。本期共读我们选择史铁生的《我与地坛》精选篇章，关于生命、母亲、四季与一个人如何与命运和解。',
        '不需要提前读完，也不需要准备精彩的发言。领读人将带大家逐段品读，随后是自由的“一句话分享”——你可以读一段打动你的文字，也可以只是安静地听。',
        '现场准备了热红茶与小点心，还有手写的冬日书签。带上一颗愿意慢下来的心就好。',
      ],
      highlights: ['领读人带读《我与地坛》精选篇章，无需提前读完', '“一句话分享”破冰环节，社恐也能轻松加入', '现场提供热红茶与小点心，可自带水杯'],
      notices: ['名额仅 30 席，报名成功后请准时到场，避免占用公共资源。', '现场提供共读文本，无需自行购买书籍。', '共读空间内请保持安静，交流环节请尊重不同观点。'],
      contact: '青禾读书会 陈予安',
      targetAudience: '喜欢阅读与分享的全体学生',
      createdAt: ago(120),
      updatedAt: ago(26),
      views: 1180,
    },
    {
      id: 'act_career_talk',
      title: '从校园到职场：产品经理成长分享会',
      subtitle: '大厂产品经理亲授：如何把“我觉得”变成一款真正被需要的产品',
      category: '讲座',
      tag: '生涯规划',
      cover: { gradient: 'linear-gradient(135deg, #1E1B4B 0%, #4F46E5 48%, #22D3EE 100%)', accent: '#CFFAFE', emoji: '💡', kicker: 'CAREER TALK · 生涯分享', pattern: 'dots' },
      startTime: isoAt(13, 19, 0),
      endTime: isoAt(13, 20, 30),
      registrationDeadline: isoAt(12, 18, 0),
      location: '砺志楼 · 第二报告厅',
      organizer: orgDisplay('org_001'),
      organizerId: 'org_001',
      capacity: 80,
      auditRequired: false,
      status: 'pending_review',
      description: [
        '产品经理到底在做什么？是画原型、写文档，还是在用户、设计与研发之间找到那个微妙的平衡点？本次分享会邀请拥有多年一线经验的产品经理，聊聊从校园到职场的真实成长路径。',
        '分享将围绕“如何发现真问题”“如何做出让人愿意用的产品”“文科生 / 理工科生如何进入产品岗”三个话题展开，并设置现场模拟面试与简历诊断环节。',
        '无论你是正在考虑职业方向的大一新生，还是准备求职的毕业班同学，都欢迎带着你的好奇与困惑来。',
      ],
      highlights: ['一线产品经理拆解真实项目从 0 到 1 的完整过程', '现场模拟面试 + 简历一对一诊断名额', '开放 10 个内推交流名额，助力寒假实习投递'],
      notices: ['请提前 10 分钟入场，活动期间请将手机调至静音。', '简历诊断环节需提前在报名备注中说明，名额有限先到先得。', '如无法参加请提前取消报名，方便后续同学参与。'],
      contact: '星火社团 顾言 13912345678',
      targetAudience: '对产品、运营、互联网行业感兴趣的同学',
      createdAt: ago(26),
      updatedAt: ago(3),
      views: 0,
    },
    {
      id: 'act_night_run',
      title: '暖冬荧光夜跑',
      subtitle: '戴上荧光手环，用 3 公里点亮冬夜的操场',
      category: '体育',
      tag: '冬日燃脂',
      cover: { gradient: 'linear-gradient(135deg, #1A0B3B 0%, #7B2FF7 46%, #FF5DA2 100%)', accent: '#FFD1F0', emoji: '🏃', kicker: 'GLOW RUN · 暖冬荧光夜跑', pattern: 'rings' },
      startTime: isoAt(8, 19, 0),
      endTime: isoAt(8, 20, 30),
      registrationDeadline: isoAt(7, 12, 0),
      location: '西区田径场',
      organizer: orgDisplay('org_001'),
      organizerId: 'org_001',
      capacity: 120,
      auditRequired: false,
      status: 'offline',
      description: [
        '冬天的被窝很暖，但夜晚的操场也很美。暖冬荧光夜跑邀请你戴上荧光手环，和一百位同学一起，用轻快的 3 公里点亮冬夜的跑道。',
        '活动不计时、不排名，可以跑，也可以慢慢走。沿途设置三个荧光打卡装置和暖饮补给站，还有专业体育老师带大家做开跑前热身。',
        '放下手机半小时，去吹吹风吧。我们会为每一位完成夜跑的同学准备一枚暖冬纪念徽章。',
      ],
      highlights: ['3 公里不计时荧光夜跑，完成即可领取暖冬纪念徽章', '沿途设置三个荧光打卡装置与补给站', '开跑前有专业热身操，夜跑更安全'],
      notices: ['请穿着运动鞋与亮色衣物，现场领取荧光装备。', '夜跑期间请量力而行，身体不适立即停止并联系沿途志愿者。', '活动如遇极端天气将顺延，请留意通知。'],
      contact: '星火社团 顾言 13912345678',
      targetAudience: '全体在校学生',
      createdAt: ago(130),
      updatedAt: ago(10),
      views: 845,
    },
    {
      id: 'act_renew_plan',
      title: '冬日旧物新生计划',
      subtitle: '让闲置的旧书、旧衣和旧物，在另一个人的冬天里重新发光',
      category: '志愿',
      tag: '绿色校园',
      cover: { gradient: 'linear-gradient(135deg, #1F4D2E 0%, #3F9D5A 45%, #F2C94C 100%)', accent: '#FFF6CC', emoji: '♻️', kicker: 'GREEN CAMPUS · 旧物循环', pattern: 'glow' },
      startTime: isoAt(9, 10, 0),
      endTime: isoAt(9, 16, 0),
      registrationDeadline: isoAt(8, 18, 0),
      location: '学生公寓 3 号楼 · 架空层',
      organizer: orgDisplay('org_001'),
      organizerId: 'org_001',
      capacity: 60,
      auditRequired: false,
      status: 'approved',
      description: [
        '每学期末，宿舍里总会整理出一些“舍不得扔又用不上”的东西：读过的书、小了一点的外套、多出来的帆布袋……这个冬天，让它们去往更需要的人手里。',
        '现场分为旧书漂流、旧衣回收、旧物改造三大分区。带上闲置物品即可换取“新生盲盒”与多肉小盆栽；旧物改造区还提供布贴、颜料与工具，可以把旧帆布包改造成独一无二的手作。',
        '所有回收物资经志愿者整理消毒后，将全部用于社区公益捐赠。你的一次断舍离，也许正是别人冬天里的一份暖意。',
      ],
      highlights: ['旧书漂流、旧衣回收、旧物改造三大分区，总有一款适合你', '带上闲置物品即可换取“新生盲盒”与多肉小盆栽', '回收物资经整理后全部用于公益捐赠'],
      notices: ['请保证捐赠物品干净完好，书籍无严重缺页，衣物已清洗。', '现场提供旧物改造工具与材料，请在志愿者指导下使用。', '活动所得将全部用于社区公益，欢迎监督。'],
      contact: '星火社团 顾言 13912345678',
      targetAudience: '全体在校学生',
      createdAt: ago(52),
      updatedAt: ago(5),
      views: 0,
    },
    {
      id: 'act_debate_invite',
      title: '校园辩论邀请赛 · 冬季赛',
      subtitle: '以辩会友，以论明理：十二支院系队伍的思想交锋',
      category: '赛事',
      tag: '院系邀请赛',
      cover: { gradient: 'linear-gradient(135deg, #1F2937 0%, #4B5563 45%, #D4A017 100%)', accent: '#FFE9B0', emoji: '🎙️', kicker: 'DEBATE · 冬季辩论邀请赛', pattern: 'diagonal' },
      startTime: isoAt(14, 14, 0),
      endTime: isoAt(14, 18, 0),
      registrationDeadline: isoAt(12, 20, 0),
      location: '人文楼 · 模拟法庭',
      organizer: orgDisplay('org_001'),
      organizerId: 'org_001',
      capacity: 64,
      auditRequired: true,
      status: 'rejected',
      rejectReason: '活动方案中的场地与决赛时间存在冲突，请调整后重新提交。',
      description: [
        '语言是思想的外衣，辩论是思考的体操。校园辩论邀请赛·冬季赛拟邀请十二支院系队伍，围绕“人工智能时代，我们更需要通才还是专才”“短视频让我们离真实更近还是更远”等辩题展开交锋。',
        '赛程分为小组赛与淘汰赛两个阶段，决赛将开放观众席并设置现场提问环节。组委会还将邀请校辩论队历届学长学姐担任评委与赛前导师。',
        '无论你是想站上赛场，还是想安静地欣赏一场思维的碰撞，都期待在冬季赛与你相遇。',
      ],
      highlights: ['十二支院系队伍、十余场思辨对决', '淘汰赛阶段开放观众席与现场提问', '校辩论队历届队员担任评委并进行赛前指导'],
      notices: ['本次赛事观众报名需经审核，通过后凭通知入场。', '请提前 20 分钟到场，比赛期间请保持安静。', '如赛程调整，将通过短信与站内通知告知。'],
      contact: '星火社团 顾言 13912345678',
      targetAudience: '全校辩论爱好者',
      createdAt: ago(60),
      updatedAt: ago(6),
      views: 0,
    },
    {
      id: 'act_winter_market',
      title: '拾光市集 · 冬日游园会',
      subtitle: '把社团的奇思妙想，摆进同一个冬天',
      category: '社团',
      tag: '摊位招募中',
      cover: { gradient: 'linear-gradient(135deg, #4A1D2E 0%, #D1495B 48%, #FFB24B 100%)', accent: '#FFF0D0', emoji: '🎪', kicker: 'CAMPUS MARKET · 拾光市集', pattern: 'diagonal' },
      startTime: isoAt(16, 14, 0),
      endTime: isoAt(16, 21, 0),
      registrationDeadline: isoAt(14, 18, 0),
      location: '青春广场',
      organizer: orgDisplay('org_001'),
      organizerId: 'org_001',
      capacity: 300,
      auditRequired: false,
      status: 'draft',
      description: [
        '（草稿）把社团的奇思妙想摆进同一个冬天：手作摊位、音乐角、即兴戏剧、热红酒与烤棉花糖……拾光市集正在筹备中，活动详情与摊位名单持续更新。',
        '这是一场由学生社团共同发起的冬日游园会，也是本学期星火社团的收官活动。',
      ],
      highlights: ['二十个学生社团联合摆摊，集章打卡兑换限定周边', '整点音乐角与即兴戏剧快闪'],
      notices: ['活动尚在筹备中，具体安排以正式发布为准。', '欢迎各社团报名参与摆摊，请联系星火社团顾言。'],
      contact: '星火社团 顾言 13912345678',
      targetAudience: '全校师生',
      createdAt: ago(9),
      updatedAt: ago(2),
      views: 0,
    },
  );

  // 按稳定顺序返回（工作台 / 大厅可再自行排序）
  const order = ['act_ai_lecture', 'act_photography_exhibit', 'act_singer_final', 'act_folk_concert', 'act_orienteering', 'act_volunteer_teach', 'act_open_hackathon', 'act_challenge_cup', 'act_reading_night', 'act_career_talk', 'act_night_run', 'act_renew_plan', 'act_debate_invite', 'act_winter_market'];
  const byId = {};
  activities.forEach((a) => { byId[a.id] = a; });
  const orderedActivities = order.map((id) => byId[id]).filter(Boolean);

  // ---------------------------------------------------------------------------
  // 报名记录（确定性生成）
  // ---------------------------------------------------------------------------
  const registrations = [];
  let regSeq = 0;

  const peerName = (n) => SURNAMES[n % SURNAMES.length] + GIVEN[Math.floor(n / SURNAMES.length) % GIVEN.length];
  const peerUserId = (n) => 'stu_p' + pad4(n, 3);
  const peerStudentId = (n) => '202601' + pad4(1000 + ((n * 137 + 13) % 9000), 4);
  const peerPhone = (n) => '139' + String(10000000 + ((n * 7919 + 3571) % 90000000)).padStart(8, '0');
  const makeCode = (seed) => String(100000 + (Math.abs(seed) % 900000));
  const nextRegId = () => 'reg_seed_' + pad4(++regSeq, 4);

  function setReviewFields(reg, status, n, activityId) {
    if (status === 'approved') {
      if (activityId === 'act_open_hackathon' || activityId === 'act_challenge_cup') {
        reg.reviewedAt = ago(18 + (n % 5));
        reg.reviewedBy = 'org_004';
      } else {
        reg.reviewedAt = reg.createdAt;
      }
    }
    if (status === 'rejected') {
      reg.reviewReason = '报名信息不完整，请补全后重新报名。';
      reg.reviewedAt = ago(16 + (n % 4));
      reg.reviewedBy = activityId === 'act_open_hackathon' || activityId === 'act_challenge_cup' ? 'org_004' : (byId[activityId]?.organizerId || 'org_001');
    }
  }

  /** 生成一条“其他同学”的报名 */
  function peerReg(activityId, n, status, extra = {}) {
    const id = nextRegId();
    const reg = {
      id,
      activityId,
      userId: peerUserId(n),
      name: peerName(n),
      studentId: peerStudentId(n),
      college: COLLEGES[n % COLLEGES.length],
      majorClass: CLASSES[n % CLASSES.length],
      phone: peerPhone(n),
      remark: n % 4 === 0 ? REMARKS[n % REMARKS.length] : '',
      status,
      checkedIn: status === 'checked_in',
      createdAt: extra.createdAt || ago(40 + n * 1.5),
      checkinCode: makeCode(100000 + n * 7919 + regSeq * 37),
    };
    if (status === 'checked_in') {
      reg.checkedInAt = extra.checkedInAt || isoAt(-6, 19, 35);
      reg.checkedInBy = extra.checkedInBy || 'org_001';
    }
    if (status === 'cancelled') {
      reg.cancelledAt = extra.cancelledAt || ago(30 + (n % 7));
    }
    setReviewFields(reg, status, n, activityId);
    registrations.push(reg);
    return reg;
  }

  /** 生成演示学生“林知夏”的报名（userId = stu_001） */
  function studentReg(activityId, status, extra = {}) {
    const u = DEMO_USERS.student;
    const id = nextRegId();
    const reg = {
      id,
      activityId,
      userId: u.id,
      name: u.name,
      studentId: u.studentId,
      college: u.college,
      majorClass: u.className,
      phone: u.phone,
      remark: extra.remark || '',
      status,
      checkedIn: status === 'checked_in',
      createdAt: extra.createdAt || ago(28),
      checkinCode: makeCode(extra.codeSeed || 528413),
    };
    if (status === 'checked_in') {
      reg.checkedInAt = extra.checkedInAt || isoAt(-6, 19, 32);
      reg.checkedInBy = 'org_001';
    }
    if (status === 'cancelled') {
      reg.cancelledAt = extra.cancelledAt || ago(22);
    }
    setReviewFields(reg, status, extra.n || 0, activityId);
    registrations.push(reg);
    return reg;
  }

  // 1) AI 前沿讲座：已通过 86 / 120（含林知夏），报名开放，正常状态
  for (let n = 0; n < 85; n += 1) peerReg('act_ai_lecture', n, 'approved');
  studentReg('act_ai_lecture', 'approved', { codeSeed: 528413, createdAt: ago(26) });

  // 2) 冬日光影摄影展：已通过 38 / 60
  for (let n = 0; n < 38; n += 1) peerReg('act_photography_exhibit', n, 'approved');

  // 3) 星火杯歌手大赛决赛：需审核；已通过 73 + 待审核 5 = 78 / 80 名额紧张；有少量已取消 / 已驳回记录
  for (let n = 0; n < 73; n += 1) peerReg('act_singer_final', n, 'approved');
  for (let n = 73; n < 78; n += 1) peerReg('act_singer_final', n, 'pending', { createdAt: ago(18 + (n % 8)), remark: n % 2 === 0 ? '和室友一起抢票，希望能到现场为选手加油！' : '校合唱团成员，想来学习舞台表现力。' });
  for (let n = 78; n < 83; n += 1) peerReg('act_singer_final', n, 'cancelled', { createdAt: ago(70 + n), cancelledAt: ago(30 + (n - 78)) });
  for (let n = 83; n < 85; n += 1) peerReg('act_singer_final', n, 'rejected', { createdAt: ago(70 + n) });

  // 4) 「冬日回声」民谣音乐会：已结束；已签到 44（含林知夏），已通过未签到 3，取消 4，驳回 1
  for (let n = 0; n < 43; n += 1) peerReg('act_folk_concert', n, 'checked_in', { createdAt: ago(240 + n), checkedInAt: at(-6, 19, 8) + ((n % 25) * MIN), checkedInBy: 'org_001' });
  for (let n = 43; n < 46; n += 1) peerReg('act_folk_concert', n, 'approved', { createdAt: ago(240 + n) });
  for (let n = 46; n < 50; n += 1) peerReg('act_folk_concert', n, 'cancelled', { createdAt: ago(240 + n), cancelledAt: ago(190 + (n - 46)) });
  peerReg('act_folk_concert', 50, 'rejected', { createdAt: ago(290) });
  studentReg('act_folk_concert', 'checked_in', { codeSeed: 316925, createdAt: ago(264), checkedInAt: iso8(at(-6, 19, 29)) });

  // 5) 校园定向越野：已通过 63 / 100；林知夏曾报名后取消（不占名额）
  for (let n = 0; n < 63; n += 1) peerReg('act_orienteering', n, 'approved');
  studentReg('act_orienteering', 'cancelled', { codeSeed: 704218, createdAt: ago(50), cancelledAt: ago(21) });

  // 6) 周末微光支教：需审核，已通过 18 + 待审核 3（含林知夏）= 21 / 24 名额紧张
  for (let n = 0; n < 18; n += 1) peerReg('act_volunteer_teach', n, 'approved');
  peerReg('act_volunteer_teach', 18, 'pending', { createdAt: ago(16), remark: '擅长绘画与手工，可以负责美术手工课。' });
  peerReg('act_volunteer_teach', 19, 'pending', { createdAt: ago(12), remark: '英语专业，希望带孩子们读英文绘本。' });
  studentReg('act_volunteer_teach', 'pending', { codeSeed: 629507, createdAt: ago(10), remark: '有耐心，曾参与社区义教，希望教孩子们画画和科学小实验。' });

  // 7) 开源黑客松 48h：需审核，已通过 47 + 待审核 8 = 55 / 60 名额紧张
  for (let n = 0; n < 47; n += 1) peerReg('act_open_hackathon', n, 'approved');
  for (let n = 47; n < 55; n += 1) peerReg('act_open_hackathon', n, 'pending', { createdAt: ago(14 + (n % 6)) });
  for (let n = 55; n < 57; n += 1) peerReg('act_open_hackathon', n, 'cancelled', { createdAt: ago(60 + n), cancelledAt: ago(20 + (n - 55)) });
  peerReg('act_open_hackathon', 57, 'rejected', { createdAt: ago(62) });

  // 8) 挑战杯路演：报名已截止但未开始；已通过 34 + 待审核 7 = 41 / 50
  for (let n = 0; n < 34; n += 1) peerReg('act_challenge_cup', n, 'approved', { createdAt: ago(84 + (n % 20)) });
  for (let n = 34; n < 41; n += 1) peerReg('act_challenge_cup', n, 'pending', { createdAt: ago(30 + (n % 10)) });
  for (let n = 41; n < 43; n += 1) peerReg('act_challenge_cup', n, 'cancelled', { createdAt: ago(80 + n), cancelledAt: ago(25) });

  // 9) 青禾读书会：已满 30 / 30（auditRequired=false，均为已通过记录）
  for (let n = 0; n < 30; n += 1) peerReg('act_reading_night', n, 'approved');

  // 10) 暖冬荧光夜跑（已下线）：历史上已有 64 条已通过报名 + 3 条取消，用于提示“已报名活动下线”
  for (let n = 0; n < 64; n += 1) peerReg('act_night_run', n, 'approved');
  for (let n = 64; n < 67; n += 1) peerReg('act_night_run', n, 'cancelled', { createdAt: ago(90 + n), cancelledAt: ago(40) });

  // 按活动顺序 + 创建时间排列，保证每次初始化顺序稳定
  const actOrder = {};
  orderedActivities.forEach((a, i) => { actOrder[a.id] = i; });
  registrations.sort((a, b) => {
    const d = (actOrder[a.activityId] ?? 99) - (actOrder[b.activityId] ?? 99);
    if (d !== 0) return d;
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime() || a.id.localeCompare(b.id);
  });

  // 学生收藏：仅 stu_001 使用；切换为组织者 / 管理员时不展示
  const favorites = ['act_photography_exhibit', 'act_singer_final', 'act_reading_night'];

  return {
    activities: orderedActivities,
    registrations,
    favorites,
    meta: { generatedAt: iso8(now), seedVersion: 1 },
  };
}

export default initSeed;
