<script setup lang="ts">
/**
 * 侧边导航栏
 */
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  Cellphone,
  Connection,
  Document,
  Link,
  Promotion,
  Share,
} from '@element-plus/icons-vue';

const route = useRoute();
const router = useRouter();

interface NavItem {
  name: string;
  path: string;
  title: string;
  icon: any;
  group: string;
}

const iconMap: Record<string, any> = {
  Connection,
  Link,
  Cellphone,
  Share,
  Document,
  Promotion,
};

const groups = ['代理', '无线', '网络', '系统'];

const navItems = computed<NavItem[]>(() => {
  const routerRoutes = router.getRoutes();
  return routerRoutes
    .filter((r) => r.meta?.title && !r.meta?.hidden)
    .map((r) => ({
      name: String(r.name),
      path: r.path,
      title: String(r.meta!.title),
      icon: iconMap[String(r.meta!.icon)] || Connection,
      group: String(r.meta!.group || '其他'),
    }));
});

const groupedItems = computed(() =>
  groups
    .map((g) => ({
      group: g,
      items: navItems.value.filter((i) => i.group === g),
    }))
    .filter((g) => g.items.length > 0)
);

const isActive = (path: string) => route.path === path;
</script>

<template>
  <aside class="sk-sidebar">
    <div class="sk-sidebar__brand">
      <div class="sk-sidebar__logo">
        <span></span>
      </div>
      <div class="sk-sidebar__brand-text">
        <div class="sk-sidebar__name">SK5 网关</div>
        <div class="sk-sidebar__slogan">Smart Proxy Gateway</div>
      </div>
    </div>

    <nav class="sk-sidebar__nav">
      <template v-for="g in groupedItems" :key="g.group">
        <div class="sk-sidebar__group">{{ g.group }}</div>
        <router-link
          v-for="item in g.items"
          :key="item.path"
          :to="item.path"
          class="sk-sidebar__item"
          :class="{ 'is-active': isActive(item.path) }"
        >
          <el-icon class="sk-sidebar__icon"><component :is="item.icon" /></el-icon>
          <span class="sk-sidebar__label">{{ item.title }}</span>
          <span v-if="isActive(item.path)" class="sk-sidebar__bar" />
        </router-link>
      </template>
    </nav>

    <div class="sk-sidebar__footer">
      <div class="sk-sidebar__footer-row">
        <span class="sk-sidebar__footer-label">版本</span>
        <span class="sk-sidebar__footer-value sk-mono">v2.0.0</span>
      </div>
      <div class="sk-sidebar__footer-row">
        <span class="sk-sidebar__footer-label">状态</span>
        <span class="sk-sidebar__footer-value sk-online">运行中</span>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.sk-sidebar {
  width: var(--sk-sidebar-w);
  flex-shrink: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  border-right: 1px solid var(--sk-border);
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(16px);
  transition: width 0.25s ease;
}

.sk-sidebar__brand {
  height: var(--sk-header-h);
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 0 18px;
  border-bottom: 1px solid var(--sk-border);
}

.sk-sidebar__logo {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: var(--sk-gradient-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 6px 18px -6px rgba(14, 165, 233, 0.45);
  flex-shrink: 0;
}

.sk-sidebar__logo span {
  width: 14px;
  height: 14px;
  border-radius: 4px;
  border: 2px solid rgba(255, 255, 255, 0.9);
}

.sk-sidebar__name {
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.6px;
  color: var(--sk-text);
  white-space: nowrap;
}

.sk-sidebar__slogan {
  font-size: 10px;
  color: var(--sk-text-muted);
  letter-spacing: 0.8px;
  white-space: nowrap;
}

.sk-sidebar__nav {
  flex: 1;
  overflow-y: auto;
  padding: 14px 12px;
}

.sk-sidebar__group {
  font-size: 11px;
  letter-spacing: 1.4px;
  color: var(--sk-text-muted);
  text-transform: uppercase;
  padding: 12px 10px 7px;
}

.sk-sidebar__item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 11px;
  height: 42px;
  padding: 0 12px;
  margin-bottom: 3px;
  border-radius: 10px;
  color: var(--sk-text-secondary);
  text-decoration: none;
  font-size: 14px;
  transition: all 0.2s ease;
  overflow: hidden;
}

.sk-sidebar__item:hover {
  background: var(--sk-bg-hover);
  color: var(--sk-text);
}

.sk-sidebar__item.is-active {
  background: var(--sk-primary-soft);
  color: var(--sk-primary);
  font-weight: 600;
}

.sk-sidebar__icon {
  font-size: 17px;
  flex-shrink: 0;
}

.sk-sidebar__label {
  white-space: nowrap;
}

.sk-sidebar__bar {
  position: absolute;
  right: 0;
  top: 20%;
  height: 60%;
  width: 3px;
  border-radius: 3px 0 0 3px;
  background: var(--sk-gradient-primary);
}

.sk-sidebar__footer {
  border-top: 1px solid var(--sk-border);
  padding: 12px 18px;
}

.sk-sidebar__footer-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  line-height: 1.9;
}

.sk-sidebar__footer-label {
  color: var(--sk-text-muted);
}

.sk-sidebar__footer-value {
  color: var(--sk-text-secondary);
}

.sk-online {
  color: var(--sk-success);
}
</style>
