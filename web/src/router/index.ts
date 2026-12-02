import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import { useAuthStore } from '@/store/authStore';

/**
 * 路由表
 * meta.title 用于侧边栏与面包屑展示
 */
const routes: Array<RouteRecordRaw> = [
  { path: '/', redirect: '/data' },
  {
    path: '/data',
    name: 'DataTable',
    component: () => import('@/views/sk5/DataTableView.vue'),
    meta: { title: 'SK5 线路', icon: 'Connection', group: '代理' },
  },
  {
    path: '/l2tp',
    name: 'L2tpTag',
    component: () => import('@/views/l2tp/L2tpView.vue'),
    meta: { title: 'L2TP 线路', icon: 'Link', group: '代理' },
  },
  {
    path: '/ap',
    name: 'ApTag',
    component: () => import('@/views/ap/ApView.vue'),
    meta: { title: 'AP 管理', icon: 'Cellphone', group: '无线' },
  },
  {
    path: '/wifi/:aid',
    name: 'WifiTag',
    component: () => import('@/views/ap/WifiView.vue'),
    props: true,
    meta: { title: 'SSID 配置', hidden: true },
  },
  {
    path: '/apManage/:aid',
    name: 'ApManage',
    component: () => import('@/views/ap/ApManageView.vue'),
    props: true,
    meta: { title: '射频配置', hidden: true },
  },
  {
    path: '/balance',
    name: 'BalanceTag',
    component: () => import('@/views/balance/BalanceView.vue'),
    meta: { title: '负载均衡', icon: 'Share', group: '网络' },
  },
  {
    path: '/scripts',
    name: 'ScriptsTag',
    component: () => import('@/views/scripts/ScriptsView.vue'),
    meta: { title: '系统脚本', icon: 'Document', group: '系统' },
  },
  {
    path: '/api',
    name: 'ApiTag',
    component: () => import('@/views/api/ApiView.vue'),
    meta: { title: 'API 代理', icon: 'Promotion', group: '系统' },
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

// 路由守卫：在访问路由时自动认证
router.beforeEach(async (to, _from, next) => {
  const authStore = useAuthStore();

  console.log('路由守卫检查 - 目标路由:', to.path);
  console.log('当前认证状态:', {
    token: !!authStore.token,
    isAuthenticated: authStore.isAuthenticated,
    isAuthenticating: authStore.isAuthenticating,
  });

  // 如果还没有 token 或未认证，执行认证
  if (!authStore.token || !authStore.isAuthenticated) {
    console.log('检测到未认证，开始自动认证...');

    try {
      const authenticated = await authStore.authenticate();

      if (authenticated) {
        console.log('自动认证成功，继续访问路由');
        next();
      } else {
        console.error('自动认证失败，阻止路由跳转');
        // 认证失败时，跳转到首页而不是阻止跳转
        console.log('认证失败，跳转到首页');
        next('/');
      }
    } catch (error) {
      console.error('认证过程出错:', error);
      next('/');
    }
  } else {
    // 已有 token，直接通过
    console.log('已有认证信息，继续访问路由');
    next();
  }
});

export default router;
