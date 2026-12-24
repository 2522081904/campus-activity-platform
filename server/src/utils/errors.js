// 统一的业务错误类型；由 app.js 的错误处理中间件转成 {code, msg, data:null}
export class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'AppError';
    this.status = status;
  }
}

export const badRequest = (message) => new AppError(400, message);
export const unauthorized = (message = '请先登录') => new AppError(401, message);
export const forbidden = (message = '无权执行该操作') => new AppError(403, message);
export const notFound = (message = '资源不存在') => new AppError(404, message);
export const conflict = (message = '当前状态不可执行该操作') => new AppError(409, message);
