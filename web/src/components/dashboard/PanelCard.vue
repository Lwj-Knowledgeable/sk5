<script setup lang="ts">
/**
 * 面板容器：统一标题 / 操作区 / 内容区
 */
withDefaults(
  defineProps<{
    title?: string;
    subtitle?: string;
    padding?: string;
    bodyClass?: string;
  }>(),
  {
    title: '',
    subtitle: '',
    padding: '16px 18px',
    bodyClass: '',
  }
);
</script>

<template>
  <section class="sk-panel sk-card">
    <header v-if="title" class="sk-panel__head">
      <div class="sk-panel__head-left">
        <span class="sk-title">{{ title }}</span>
        <span v-if="subtitle" class="sk-subtitle">{{ subtitle }}</span>
      </div>
      <div class="sk-panel__head-right">
        <slot name="actions" />
      </div>
    </header>
    <div class="sk-panel__body" :class="bodyClass" :style="{ padding }">
      <slot />
    </div>
  </section>
</template>

<style scoped>
.sk-panel {
  display: flex;
  flex-direction: column;
}

.sk-panel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 18px;
  border-bottom: 1px solid var(--sk-border);
}

.sk-panel__head-left {
  display: flex;
  align-items: baseline;
  gap: 10px;
  min-width: 0;
}

.sk-panel__head-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.sk-panel__body {
  flex: 1;
  min-height: 0;
}
</style>
