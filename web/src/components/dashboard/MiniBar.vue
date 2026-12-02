<script setup lang="ts">
/**
 * 进度型迷你条：用于地区/代理类型分布等可视化
 */
withDefaults(
  defineProps<{
    label: string;
    value: number;
    max: number;
    color?: string;
    suffix?: string;
  }>(),
  {
    color: 'var(--sk-primary)',
    suffix: '',
  }
);
</script>

<template>
  <div class="sk-bar">
    <div class="sk-bar__head">
      <span class="sk-bar__label">{{ label }}</span>
      <span class="sk-bar__value sk-mono">{{ value }}{{ suffix }}</span>
    </div>
    <div class="sk-bar__track">
      <div
        class="sk-bar__fill"
        :style="{
          width: `${max > 0 ? Math.min((value / max) * 100, 100) : 0}%`,
          background: `linear-gradient(90deg, ${color}33, ${color})`,
          boxShadow: `0 0 10px ${color}66`,
        }"
      />
    </div>
  </div>
</template>

<style scoped>
.sk-bar {
  margin-bottom: 12px;
}

.sk-bar__head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 5px;
}

.sk-bar__label {
  font-size: 12.5px;
  color: var(--sk-text-regular);
}

.sk-bar__value {
  font-size: 12px;
  color: var(--sk-text-secondary);
}

.sk-bar__track {
  height: 7px;
  border-radius: 999px;
  background: rgba(100, 130, 175, 0.14);
  overflow: hidden;
}

.sk-bar__fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.6s cubic-bezier(0.22, 1, 0.36, 1);
}
</style>
