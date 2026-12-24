import { Router } from 'express';
import { login } from '../services/userService.js';
import { authRequired } from '../auth.js';
import { getBody } from '../utils/http.js';

const router = Router();

// POST /api/auth/login：{ role } 演示一键登录，或 { account, password, role? } 真实 bcrypt 验证
router.post('/login', (req, res) => {
  res.ok(login(getBody(req)));
});

// GET /api/auth/me：当前登录用户（不含 password_hash）
router.get('/me', authRequired, (req, res) => {
  res.ok(req.user);
});

// POST /api/auth/logout：无状态 JWT，仅返回成功；前端负责丢弃 token
router.post('/logout', authRequired, (req, res) => {
  res.ok(null);
});

export default router;
