/**
 * 拾光校园 · 状态与分类元信息（纯常量 / 纯函数）
 */

export const CATEGORIES = ['全部', '讲座', '文艺', '体育', '志愿', '科技', '赛事', '社团'];
export const ACTIVITY_CATEGORIES = CATEGORIES.filter((c) => c !== '全部');

/** 分类 emoji 与主题色（大厅筛选、卡片、编辑页可复用） */
export const CATEGORY_META = {
  全部: { emoji: '✨', color: '#2F6BFF', soft: '#EAF1FF' },
  讲座: { emoji: '🎤', color: '#2F6BFF', soft: '#EAF1FF' },
  文艺: { emoji: '🎨', color: '#D9538F', soft: '#FFEDF4' },
  体育: { emoji: '🏃', color: '#EA7317', soft: '#FFF1E5' },
  志愿: { emoji: '🌱', color: '#0FA99A', soft: '#E3F8F5' },
  科技: { emoji: '💻', color: '#4F6BED', soft: '#EBEEFF' },
  赛事: { emoji: '🏆', color: '#D99A0B', soft: '#FFF7DF' },
  社团: { emoji: '🎪', color: '#8B5CF6', soft: '#F1ECFF' },
};

/** 活动状态（后台流转）：draft -> pending_review -> approved -> published -> offline，或 rejected */
export const ACTIVITY_STATUS_META = {
  draft: { label: '草稿', tone: 'muted', emoji: '📝', desc: '尚未提交，仅自己可见' },
  pending_review: { label: '待审核', tone: 'warning', emoji: '⏳', desc: '已提交，等待管理员审核' },
  approved: { label: '待发布', tone: 'info', emoji: '🎉', desc: '审核已通过，等待组织者上架' },
  rejected: { label: '已驳回', tone: 'danger', emoji: '❗', desc: '未通过审核，可修改后重新提交' },
  published: { label: '已发布', tone: 'success', emoji: '📢', desc: '已上架，学生可见并可报名' },
  offline: { label: '已下线', tone: 'muted', emoji: '📦', desc: '已下架，不再对学生展示' },
};

/** 报名状态：pending/approved/checked_in 为有效占用名额；rejected/cancelled 释放名额 */
export const REG_STATUS_META = {
  pending: { label: '待审核', tone: 'warning', emoji: '⏳' },
  approved: { label: '已通过', tone: 'success', emoji: '✅' },
  rejected: { label: '已驳回', tone: 'danger', emoji: '🙁' },
  cancelled: { label: '已取消', tone: 'muted', emoji: '🚪' },
  checked_in: { label: '已签到', tone: 'primary', emoji: '📍' },
};

/** 计入已占名额的报名状态 */
export const OCCUPYING_REG_STATUSES = ['pending', 'approved', 'checked_in'];
/** 已通过（含已签到）的报名状态，用于签到率分母 */
export const APPROVED_REG_STATUSES = ['approved', 'checked_in'];

export function getActivityStatusMeta(status) {
  return ACTIVITY_STATUS_META[status] || { label: String(status || '未知'), tone: 'muted', emoji: '❔', desc: '' };
}

export function getRegistrationStatusMeta(status) {
  return REG_STATUS_META[status] || { label: String(status || '未知'), tone: 'muted', emoji: '❔' };
}

/** 通用取状态文案：statusLabel(status, 'activity' | 'registration') */
export function statusLabel(status, type = 'registration') {
  return type === 'activity' ? getActivityStatusMeta(status).label : getRegistrationStatusMeta(status).label;
}

/** 是否为有效占用名额的报名 */
export function isOccupyingStatus(status) {
  return OCCUPYING_REG_STATUSES.includes(status);
}
