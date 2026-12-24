// 直接复用前端的名额 / 统计纯函数与状态常量，保证后端统计口径与页面一致。
export { getRemaining, computeStats, computeOverview, durationText } from '../../../src/utils/activityRules.js';
export { ACTIVITY_CATEGORIES, OCCUPYING_REG_STATUSES, isOccupyingStatus, getActivityStatusMeta, getRegistrationStatusMeta } from '../../../src/utils/status.js';
