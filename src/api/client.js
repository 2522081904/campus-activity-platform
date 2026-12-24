/**
 * 拾光校园 · 后端 API 客户端（跨端：H5 / 微信小程序均使用 uni.request）
 * 统一响应 { code: 0, msg: 'success', data: ... } -> resolve(data)
 * 网络失败 / 超时 / 非 2xx / 业务码非 0 -> reject(Error { message, status?, code?, isNetwork? })
 */
const env = (typeof import.meta !== 'undefined' && import.meta.env) ? import.meta.env : {};

export const API_BASE = String(env.VITE_API_BASE || 'http://127.0.0.1:3000/api').replace(/\/+$/, '');
export const API_TIMEOUT = Math.max(500, Number(env.VITE_API_TIMEOUT) || 5000);
export const PROBE_TIMEOUT = Math.max(300, Number(env.VITE_API_PROBE_TIMEOUT) || 1200);
export const TOKEN_KEY = 'shiguang-campus-token';

export function getToken() {
  try {
    if (typeof uni === 'undefined' || !uni || typeof uni.getStorageSync !== 'function') return '';
    const raw = uni.getStorageSync(TOKEN_KEY);
    return raw ? String(raw) : '';
  } catch (err) {
    return '';
  }
}

export function setToken(token) {
  try {
    if (typeof uni === 'undefined' || !uni || typeof uni.setStorageSync !== 'function') return;
    if (token) uni.setStorageSync(TOKEN_KEY, String(token));
  } catch (err) {
    // 存储不可用时忽略：仅影响持久登录，不影响当前会话
  }
}

export function clearToken() {
  try {
    if (typeof uni === 'undefined' || !uni) return;
    if (typeof uni.removeStorageSync === 'function') uni.removeStorageSync(TOKEN_KEY);
    else if (typeof uni.setStorageSync === 'function') uni.setStorageSync(TOKEN_KEY, '');
  } catch (err) {
    // ignore
  }
}

function makeError(message, extra) {
  const err = new Error(message || '请求失败，请稍后重试');
  if (extra && typeof extra === 'object') {
    Object.keys(extra).forEach((key) => { err[key] = extra[key]; });
  }
  return err;
}

/**
 * 底层请求。path 为相对 API_BASE 的路径，如 '/bootstrap'。
 * @param {'GET'|'POST'|'PUT'|'DELETE'} method
 * @param {string} path
 * @param {any} data
 * @param {{timeout?:number}} options
 */
export function request(method, path, data, options = {}) {
  return new Promise((resolve, reject) => {
    const m = String(method || 'GET').toUpperCase();
    const token = getToken();
    const header = { 'Content-Type': 'application/json' };
    if (token) header.Authorization = 'Bearer ' + token;
    if (typeof uni === 'undefined' || !uni || typeof uni.request !== 'function') {
      reject(makeError('当前环境不支持网络请求', { isNetwork: true }));
      return;
    }
    const timeout = Number(options.timeout) > 0 ? Number(options.timeout) : (m === 'GET' ? API_TIMEOUT : API_TIMEOUT);
    const hasBody = m === 'POST' || m === 'PUT';
    try {
      uni.request({
        url: API_BASE + path,
        method: m,
        data: hasBody ? (data === undefined ? {} : data) : undefined,
        header,
        timeout,
        success(res) {
          const status = res && typeof res.statusCode === 'number' ? res.statusCode : 0;
          const body = res ? res.data : null;
          if (status >= 200 && status < 300) {
            if (body && typeof body === 'object' && typeof body.code !== 'undefined') {
              if (Number(body.code) === 0) { resolve(body.data); return; }
              reject(makeError(body.msg || '请求失败，请稍后重试', { status, code: body.code }));
              return;
            }
            resolve(body);
            return;
          }
          const msg = (body && typeof body === 'object' && body.msg) ? body.msg : ('请求失败（' + (status || '网络异常') + '）');
          reject(makeError(msg, { status, code: body && typeof body === 'object' ? body.code : undefined, isNetwork: status === 0 }));
        },
        fail(err) {
          const raw = err && err.errMsg ? String(err.errMsg) : '';
          const isTimeout = /timeout|超时/i.test(raw);
          reject(makeError(isTimeout ? '请求超时，请稍后重试' : '无法连接服务器，请检查网络或稍后重试', { isNetwork: true, cause: err }));
        },
      });
    } catch (err) {
      reject(makeError((err && err.message) || '无法连接服务器，请稍后重试', { isNetwork: true, cause: err }));
    }
  });
}

export const api = {
  request,
  get(path, options) { return request('GET', path, undefined, options); },
  post(path, data, options) { return request('POST', path, data === undefined ? {} : data, options); },
  put(path, data, options) { return request('PUT', path, data === undefined ? {} : data, options); },
  del(path, options) { return request('DELETE', path, undefined, options); },
};

export default api;
