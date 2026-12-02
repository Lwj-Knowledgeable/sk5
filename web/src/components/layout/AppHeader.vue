<script setup lang="ts">
/**
 * 顶部导航栏
 */
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { Connection, Fold, Expand, Sunny } from '@element-plus/icons-vue';

const route = useRoute();

const currentTitle = computed(() => (route.meta.title as string) || '控制台');
const currentGroup = computed(() => (route.meta.group as string) || '控制台');

defineEmits<{ (e: 'toggle-collapse'): void }>();
</script>

<template>
  <header class="sk-header">
    <div class="sk-header__left">
      <el-icon class="sk-header__collapse" @click="$emit('toggle-collapse')">
        <component :is="route.meta.fullscreen ? Expand : Fold" />
      </el-icon>
      <div class="sk-header__crumb">
        <span class="sk-header__group">{{ currentGroup }}</span>
        <span class="sk-header__sep">/</span>
        <span class="sk-header__title sk-gradient-text">{{ currentTitle }}</span>
      </div>
    </div>

    <div class="sk-header__right">
      <div class="sk-header__stat">
        <el-icon><Connection /></el-icon>
        <span>网关服务</span>
        <span class="sk-header__dot" />
        <span class="sk-header__online">在线</span>
      </div>
      <el-tooltip content="深色主题" placement="bottom">
        <el-icon class="sk-header__icon"><Sunny /></el-icon>
      </el-tooltip>
    </div>
  </header>
</template>

<style scoped>
.sk-header {
  height: var(--sk-header-h);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  border-bottom: 1px solid var(--sk-border);
  background: rgba(255, 255, 255, 0.82);
  backdrop-filter: blur(16px);
  position: sticky;
  top: 0;
  z-index: 20;
}

.sk-header__left {
  display: flex;
  align-items: center;
  gap: 14px;
}

.sk-header__collapse {
  font-size: 18px;
  color: var(--sk-text-secondary);
  cursor: pointer;
  transition: color 0.2s ease, transform 0.2s ease;
}

.sk-header__collapse:hover {
  color: var(--sk-primary);
  transform: scale(1.1);
}

.sk-header__crumb {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.sk-header__group {
  font-size: 13px;
  color: var(--sk-text-muted);
}

.sk-header__sep {
  color: var(--sk-text-muted);
}

.sk-header__title {
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0.5px;
}

.sk-header__right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.sk-header__stat {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  color: var(--sk-text-secondary);
  padding: 5px 12px;
  border-radius: 999px;
  border: 1px solid var(--sk-border);
  background: var(--sk-bg-subtle);
}

.sk-header__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--sk-success);
  box-shadow: 0 0 8px var(--sk-success);
  animation: sk-pulse 2s infinite;
}

.sk-header__online {
  color: var(--sk-success);
  font-weight: 600;
}

.sk-header__icon {
  font-size: 17px;
  color: var(--sk-text-secondary);
  cursor: pointer;
}

.sk-header__icon:hover {
  color: var(--sk-warning);
}

@keyframes sk-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.35;
  }
}
</style>
