<script>
import { useAppStore } from '@/store/app.js';

export default {
  onLaunch() {
    try {
      const store = useAppStore();
      store.init();
    } catch (err) {
      // 初始化失败不应阻塞页面渲染
      console.error('[拾光校园] store init failed:', err);
    }
  },
  onShow() {},
  onHide() {},
};
</script>

<style>
@import './styles/global.css';
</style>
