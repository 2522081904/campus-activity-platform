import bcrypt from 'bcryptjs';
import { DEMO_ACCOUNTS } from '../config.js';
import { get } from '../db.js';
import { rowToUser } from '../mappers.js';
import { signToken } from '../auth.js';
import { AppError } from '../utils/errors.js';
import { str } from '../utils/format.js';

const DEMO_ROLES = ['student', 'organizer', 'admin'];

/**
 * 登录：
 *  - 带 account（或只带 password）→ 真实 bcrypt 校验；账号不存在 / 密码错误 / 角色不符统一 401 "账号或密码不正确"
 *  - 只带 role → 演示一键登录（不要求密码），按 DEMO_ACCOUNTS 查找对应演示账号
 */
export function login(body = {}) {
  const role = str(body.role);
  const account = str(body.account);
  const passwordRaw = body.password === undefined || body.password === null ? '' : String(body.password);
  const wantsPasswordLogin = account !== '' || passwordRaw !== '';
  if (wantsPasswordLogin) {
    const row = get('SELECT * FROM users WHERE account = ?', account);
    let matched = false;
    if (row) {
      try {
        matched = bcrypt.compareSync(passwordRaw, row.password_hash);
      } catch (err) {
        matched = false;
      }
    }
    if (!row || !matched || (role && role !== row.role)) throw new AppError(401, '账号或密码不正确');
    const user = rowToUser(row);
    return { token: signToken(user), user };
  }
  if (!role) throw new AppError(400, '请提供账号密码，或选择演示角色');
  if (!DEMO_ROLES.includes(role)) throw new AppError(400, '未知的演示角色');
  const row = get('SELECT * FROM users WHERE account = ?', DEMO_ACCOUNTS[role]);
  if (!row) throw new AppError(401, '演示账号不存在，请重置演示数据或重新初始化数据库');
  const user = rowToUser(row);
  return { token: signToken(user), user };
}
