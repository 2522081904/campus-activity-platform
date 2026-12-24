import express from 'express';
import cors from 'cors';
import { getCorsOrigins } from './config.js';
import './db.js'; // 导入即完成建表 / 首次种子导入
import authRouter from './routes/auth.js';
import systemRouter from './routes/system.js';
import activitiesRouter from './routes/activities.js';
import registrationsRouter from './routes/registrations.js';
import statsRouter from './routes/stats.js';
import { AppError } from './utils/errors.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');

  // CORS：CORS_ORIGIN 未设置或为 * 时允许任意来源（演示默认）；可配置逗号分隔白名单（如 http://127.0.0.1:4178,http://localhost:5173）
  const origins = getCorsOrigins();
  app.use(origins === '*' ? cors() : cors({ origin: origins }));

  app.use(express.json({ limit: '1mb' }));

  // 统一成功响应：{code:0,msg:'success',data}
  app.use((req, res, next) => {
    res.ok = (data, msg = 'success') => res.status(200).json({ code: 0, msg, data: data === undefined ? null : data });
    next();
  });

  // 轻量请求日志（NODE_ENV=test 或 REQUEST_LOG=off 时关闭）
  if (process.env.NODE_ENV !== 'test' && process.env.REQUEST_LOG !== 'off' && process.env.REQUEST_LOG !== 'false') {
    app.use((req, res, next) => {
      const started = Date.now();
      res.on('finish', () => console.log('[api] ' + req.method + ' ' + req.originalUrl + ' -> ' + res.statusCode + ' (' + (Date.now() - started) + 'ms)'));
      next();
    });
  }

  app.get('/', (req, res) => {
    res.ok({ name: '拾光校园 · 校园活动服务平台 REST API', version: '1.0.0', health: '/api/health', docs: 'server/README.md' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api', systemRouter);
  app.use('/api/activities', activitiesRouter);
  app.use('/api/registrations', registrationsRouter);
  app.use('/api', statsRouter);

  // 未知 /api 路由统一 JSON 404
  app.use('/api', (req, res, next) => next(new AppError(404, '接口不存在')));

  // 统一错误处理：业务错误 / JSON 解析错误 / 体积超限 / SQLite 约束冲突 / 未知异常
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err instanceof AppError) {
      return res.status(err.status).json({ code: err.status, msg: err.message, data: null });
    }
    if (err && err.type === 'entity.parse.failed') {
      return res.status(400).json({ code: 400, msg: '请求体不是合法的 JSON', data: null });
    }
    if (err && err.type === 'entity.too.large') {
      return res.status(413).json({ code: 413, msg: '请求体过大（上限 1MB）', data: null });
    }
    const message = err && err.message ? String(err.message) : '';
    if (err && (err.code === 'ERR_SQLITE_ERROR' || /UNIQUE constraint failed|FOREIGN KEY constraint failed|CHECK constraint failed/.test(message))) {
      console.error('[api] SQLite 约束错误：', message);
      return res.status(409).json({ code: 409, msg: '数据状态冲突，请刷新后重试', data: null });
    }
    console.error('[api] 未处理异常：', err);
    return res.status(500).json({ code: 500, msg: '服务器内部错误，请稍后重试', data: null });
  });

  return app;
}

export const app = createApp();
export default app;
