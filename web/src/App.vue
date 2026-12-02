<script setup lang="ts">
/**
 * 应用外壳：侧边栏 + 顶部栏 + 内容区
 */
import { onMounted, onUnmounted, ref } from 'vue';
import AppSidebar from '@/components/layout/AppSidebar.vue';
import AppHeader from '@/components/layout/AppHeader.vue';
import { useSocketioStore } from '@/store/socketioStore';

const socketio = useSocketioStore();
const collapsed = ref(false);

onMounted(() => {
  socketio.connect();
});

onUnmounted(() => {
  socketio.disconnect();
});
</script>

<template>
  <div class="sk-app">
    <div class="sk-app__sidebar" :class="{ 'is-collapsed': collapsed }">
      <AppSidebar />
    </div>

    <div class="sk-app__main">
      <AppHeader @toggle-collapse="collapsed = !collapsed" />
      <main class="sk-app__content">
        <router-view v-slot="{ Component }">
          <transition name="sk-fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </main>
    </div>
  </div>
</template>

<style scoped>
.sk-app {
  display: flex;
  height: 100vh;
  overflow: hidden;
}

.sk-app__sidebar {
  flex-shrink: 0;
  transition: width 0.25s ease;
}

.sk-app__sidebar.is-collapsed {
  width: 0;
  overflow: hidden;
}

.sk-app__main {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.sk-app__content {
  flex: 1;
  overflow-y: auto;
  padding: var(--sk-gap);
}

.sk-fade-enter-active,
.sk-fade-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.sk-fade-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.sk-fade-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
</style>
