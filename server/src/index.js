import { app } from './app.js';
import { getPort, getHost, getJwtSecret } from './config.js';
import { closeDatabase, DB_FILE_PATH } from './db.js';

const port = getPort();
const host = getHost();
getJwtSecret(); // 未配置 JWT_SECRET 时在这里给出一次开发警告

const server = app.listen(port, host, () => {
  console.log('[server] 拾光校园 API 已启动：http://' + host + ':' + port);
  console.log('[server] 健康检查：http://' + host + ':' + port + '/api/health');
  console.log('[server] SQLite 数据文件：' + DB_FILE_PATH);
});

server.on('error', (err) => {
  console.error('[server] 启动失败：' + (err && err.message ? err.message : err));
  process.exit(1);
});

let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log('[server] 收到 ' + signal + '，正在关闭…');
  server.close(() => {
    closeDatabase();
    process.exit(0);
  });
  // 兜底：强制退出，避免长连接阻塞关闭
  setTimeout(() => {
    try { closeDatabase(); } catch (err) { /* ignore */ }
    process.exit(0);
  }, 3000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
// 进程级兜底：记录未处理异常，不让单个异常直接掀翻服务进程（正常请求错误已由 Express 错误中间件处理）
process.on('unhandledRejection', (reason) => {
  console.error('[server] Unhandled rejection：', reason);
});
process.on('uncaughtException', (err) => {
  console.error('[server] Uncaught exception：', err);
});
