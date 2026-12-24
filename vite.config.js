import { defineConfig } from 'vite';
import uniPlugin from '@dcloudio/vite-plugin-uni';
import { fileURLToPath, URL } from 'node:url';

// 兼容 CommonJS 插件在原生 ESM 下的默认导出形态（package.json 使用 type: module 以便 Node 直接运行自检脚本）
const uni = typeof uniPlugin === 'function' ? uniPlugin : uniPlugin.default;

export default defineConfig({
  plugins: [uni()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
});
