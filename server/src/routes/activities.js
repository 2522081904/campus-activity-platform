import { Router } from 'express';
import { optionalAuth, authRequired, requireRole } from '../auth.js';
import * as activityService from '../services/activityService.js';
import * as registrationService from '../services/registrationService.js';
import * as statsService from '../services/statsService.js';
import { getBody, getQuery } from '../utils/http.js';

const router = Router();
const ORG_OR_ADMIN = ['organizer', 'admin'];

// GET /api/activities: 列表与筛选（默认 published）
router.get('/', optionalAuth, (req, res) => {
  res.ok(activityService.listActivities(req.user, getQuery(req)));
});

// POST /api/activities: 新建活动（草稿 / submit=true 直接提交审核）
router.post('/', authRequired, requireRole(ORG_OR_ADMIN, '仅活动组织者或管理员可以保存活动'), (req, res) => {
  res.ok(activityService.createActivity(req.user, getBody(req)));
});

// GET /api/activities/:id: 详情（published 公开；其他状态仅 owner / admin），成功读取公开活动 views+1
router.get('/:id', optionalAuth, (req, res) => {
  res.ok(activityService.getActivityForViewer(req.params.id, req.user));
});

// PUT /api/activities/:id: 编辑（仅 owner/admin 且仅 draft / rejected；submit 决定 draft 或 pending_review）
router.put('/:id', authRequired, requireRole(ORG_OR_ADMIN, '仅活动组织者或管理员可以保存活动'), (req, res) => {
  res.ok(activityService.updateActivity(req.user, req.params.id, getBody(req)));
});

// DELETE /api/activities/:id: 删除并级联清理报名 / 收藏，返回 {deleted,id,warning?,validCount,removedRegistrations}
router.delete('/:id', authRequired, requireRole(ORG_OR_ADMIN, '仅活动组织者或管理员可以删除活动'), (req, res) => {
  res.ok(activityService.deleteActivity(req.user, req.params.id));
});

// POST /api/activities/:id/submit: draft / rejected → pending_review
router.post('/:id/submit', authRequired, requireRole(ORG_OR_ADMIN, '仅活动组织者或管理员可以提交活动'), (req, res) => {
  res.ok(activityService.submitActivity(req.user, req.params.id));
});

// POST /api/activities/:id/review: 仅管理员审核；approve → approved；reject 必填 reason → rejected
router.post('/:id/review', authRequired, requireRole(['admin'], '仅管理员可以审核活动'), (req, res) => {
  res.ok(activityService.reviewActivity(req.user, req.params.id, getBody(req)));
});

// POST /api/activities/:id/publish: 仅 approved → published
router.post('/:id/publish', authRequired, requireRole(ORG_OR_ADMIN, '仅活动组织者或管理员可以发布活动'), (req, res) => {
  res.ok(activityService.publishActivity(req.user, req.params.id));
});

// POST /api/activities/:id/offline: 仅 published → offline；返回 {activity, warning?, validCount}
router.post('/:id/offline', authRequired, requireRole(ORG_OR_ADMIN, '仅活动组织者或管理员可以下线活动'), (req, res) => {
  res.ok(activityService.offlineActivity(req.user, req.params.id));
});

// POST /api/activities/:id/favorite: 仅学生；幂等切换收藏，返回 {favorited, activityId}
router.post('/:id/favorite', authRequired, requireRole(['student'], '仅学生账号可以收藏活动'), (req, res) => {
  res.ok(activityService.toggleFavorite(req.user, req.params.id));
});

// GET /api/activities/:id/stats: 活动 owner / admin；字段同前端 statsForActivity
router.get('/:id/stats', authRequired, requireRole(ORG_OR_ADMIN, '仅活动组织者或管理员可以查看数据统计'), (req, res) => {
  res.ok(statsService.statsForActivity(req.user, req.params.id));
});

// POST /api/activities/:id/register: 仅学生报名（事务内校验名额并插入）
router.post('/:id/register', authRequired, requireRole(['student'], '仅学生账号可以报名活动'), (req, res) => {
  res.ok(registrationService.registerForActivity(req.user, req.params.id, getBody(req)));
});

export default router;
