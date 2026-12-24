import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const SERVER_ROOT = path.resolve(__dirname, '..');

// Node >= 20.12 内置 process.loadEnvFile，无需 dotenv；已存在的环境变量优先，不会被 .env 覆盖。
try {
  const envPath = process.env.ENV_FILE ? path.resolve(process.env.ENV_FILE) : path.join(SERVER_ROOT, '.env');
  if (fs.existsSync(envPath)) process.loadEnvFile(envPath);
} catch (err) {
  console.warn('[config] 读取 .env 失败，将仅使用进程环境变量：' + (err && err.message ? err.message : err));
}

export const DEMO_PASSWORD = 'Campus@2026';
// 演示登录 /api/auth/login {role} 与密码登录共用的演示账号
export const DEMO_ACCOUNTS = {
  student: '2026010218',
  organizer: 'guyan',
  admin: 'zhoulaoshi'
};

export function getPort() {
  const raw = (process.env.PORT || '').trim();
  if (!raw) return 3000;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= 65535 ? n : 3000;
}

export function getHost() {
  return (process.env.HOST || '127.0.0.1').trim() || '127.0.0.1';
}

export function getDbFile() {
  const raw = (process.env.DB_FILE || '').trim();
  if (!raw) return path.join(SERVER_ROOT, 'data', 'campus.sqlite');
  if (raw === ':memory:') return ':memory:';
  return path.resolve(raw);
}

// 仅用于本地开发的兜底密钥；生产必须通过 JWT_SECRET 覆盖
export const DEV_JWT_SECRET = 'shiguang-campus-dev-only-secret-change-in-production';
let warnedDefaultSecret = false;
export function getJwtSecret() {
  const s = (process.env.JWT_SECRET || '').trim();
  if (s) return s;
  if (!warnedDefaultSecret) {
    warnedDefaultSecret = true;
    console.warn('[auth] 未设置 JWT_SECRET：正在使用仅限本地开发的默认密钥，生产环境请务必配置高强度 JWT_SECRET。');
  }
  return DEV_JWT_SECRET;
}

export function getJwtExpiresIn() {
  return (process.env.JWT_EXPIRES_IN || '2h').trim() || '2h';
}

export function getCorsOrigins() {
  const raw = (process.env.CORS_ORIGIN || '').trim();
  if (!raw || raw === '*') return '*';
  return raw.split(',').map((s) => s.trim()).filter(Boolean);
}
