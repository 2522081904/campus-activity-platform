import { Router } from 'express';
import { authRequired, requireRole } from '../auth.js';
import * as registrationService from '../services/registrationService.js';
import { getBody, getQuery } from '../utils/http.js';

const router = Router();
const ORG_OR_ADMIN = ['organizer', 'admin'];

// GET /api/registrations/my: 仅学生，自己全部报名（createdAt 倒序）
router.get('/my', authRequired, requireRole(['student'], '仅学生账号可以查看自己的报名'), (req, res) => {
  res.ok(registrationService.myRegistrations(req.user));
});

// GET /api/registrations?activityId=&status=&keyword=: 组织者自己名下 / 管理员全部
router.get('/', authRequired, requireRole(ORG_OR_ADMIN, '仅活动组织者或管理员可以查看报名'), (req, res) => {
  res.ok(registrationService.listRegistrations(req.user, getQuery(req)));
});

// POST /api/registrations/batch-review: 批量审核，部分成功保留，返回 {ok,successCount,failed,results,message}
router.post('/batch-review', authRequired, requireRole(ORG_OR_ADMIN, '仅活动组织者或管理员可以审核报名'), (req, res) => {
  res.ok(registrationService.batchReviewRegistrations(req.user, getBody(req)));
});

// POST /api/registrations/:id/cancel: 仅学生本人，报名截止前且未签到，pending / approved → cancelled
router.post('/:id/cancel', authRequired, requireRole(['student'], '仅学生账号可以取消报名'), (req, res) => {
  res.ok(registrationService.cancelRegistration(req.user, req.params.id));
});

// POST /api/registrations/:id/review: 对应活动 owner / admin；仅 pending → approved / rejected
router.post('/:id/review', authRequired, requireRole(ORG_OR_ADMIN, '仅活动组织者或管理员可以审核报名'), (req, res) => {
  const result = registrationService.reviewRegistration(req.user, req.params.id, getBody(req));
  res.ok(result.registration);
});

// POST /api/registrations/:id/checkin: 对应活动 owner / admin；仅 approved → checked_in；可选 code 校验
router.post('/:id/checkin', authRequired, requireRole(ORG_OR_ADMIN, '仅活动组织者或管理员可以办理签到'), (req, res) => {
  res.ok(registrationService.checkInRegistration(req.user, req.params.id, getBody(req)));
});

// POST /api/registrations/:id/cancel-checkin: 对应活动 owner / admin；仅 checked_in → approved
router.post('/:id/cancel-checkin', authRequired, requireRole(ORG_OR_ADMIN, '仅活动组织者或管理员可以撤销签到'), (req, res) => {
  res.ok(registrationService.cancelCheckInRegistration(req.user, req.params.id));
});

export default router;
