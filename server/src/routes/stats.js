import { Router } from 'express';
import { authRequired, requireRole } from '../auth.js';
import * as statsService from '../services/statsService.js';
import { getQuery } from '../utils/http.js';

const router = Router();

// GET /api/stats/overview 与 /api/organizer/overview：组织者 / 管理员工作台概览（字段同前端 computeOverview）
function overviewHandler(req, res) {
  res.ok(statsService.overview(req.user, getQuery(req)));
}

router.get('/stats/overview', authRequired, requireRole(['organizer', 'admin'], '仅活动组织者或管理员可以查看数据统计'), overviewHandler);
router.get('/organizer/overview', authRequired, requireRole(['organizer', 'admin'], '仅活动组织者或管理员可以查看数据统计'), overviewHandler);

export default router;
