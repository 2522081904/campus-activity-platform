// 直接复用前端种子与演示账号定义，保证后端演示数据与前端 initSeed / DEMO_USERS 完全一致（同 ID、14 个活动、报名与收藏）。
// 前端这些模块是纯 ESM、无 uni / 浏览器依赖，Node 可以直接加载。
export { initSeed, default } from '../../src/data/seed.js';
export { DEMO_USERS } from '../../src/data/users.js';
