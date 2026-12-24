/**
 * 拾光校园 · 演示账号与角色元信息
 * DEMO_USERS 会被 store 深拷贝后写入 currentUser，页面不要直接修改这里。
 */
export const DEMO_USERS = {
  student: {
    id: 'stu_001',
    name: '林知夏',
    role: 'student',
    avatarText: '夏',
    subtitle: '人工智能与计算机学院 · 软件工程2402',
    college: '人工智能与计算机学院',
    major: '软件工程',
    className: '软件工程2402',
    studentId: '2026010218',
    phone: '13800138000',
  },
  organizer: {
    id: 'org_001',
    name: '顾言',
    role: 'organizer',
    avatarText: '顾',
    subtitle: '星火社团 · 活动运营负责人',
    college: '星火社团',
    organization: '星火社团 · 校园文化活动中心',
    title: '活动运营负责人',
    phone: '13912345678',
  },
  admin: {
    id: 'admin_001',
    name: '周老师',
    role: 'admin',
    avatarText: '周',
    subtitle: '人工智能与计算机学院 · 院系管理员',
    college: '人工智能与计算机学院',
    title: '院系管理员',
    phone: '13700001234',
  },
};

/** 各角色登录后的默认首页 */
export const ROLE_HOME = {
  student: '/pages/hall/hall',
  organizer: '/pages/organizer/workbench/workbench',
  admin: '/pages/admin/review/review',
};

/** 角色展示元信息（登录页 / 我的页 / 权限提示共用） */
export const ROLE_META = {
  student: { label: '学生', emoji: '🎓', home: ROLE_HOME.student, tone: 'primary' },
  organizer: { label: '组织者', emoji: '🎪', home: ROLE_HOME.organizer, tone: 'accent' },
  admin: { label: '院系管理员', emoji: '🛡️', home: ROLE_HOME.admin, tone: 'violet' },
};
