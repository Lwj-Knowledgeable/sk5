<script setup lang="ts">
/**
 * 指标卡片
 */
withDefaults(
  defineProps<{
    label: string;
    value: string | number;
    unit?: string;
    icon?: any;
    accent?: string;
    trend?: string;
    trendType?: 'up' | 'down' | 'flat';
    progress?: number;
  }>(),
  {
    unit: '',
    icon: undefined,
    accent: 'var(--sk-primary)',
    trend: '',
    trendType: 'flat',
    progress: undefined,
  }
);
</script>

<template>
  <div class="sk-stat sk-card" :style="{ '--sk-accent': accent }">
    <div class="sk-stat__glow" />
    <div class="sk-stat__head">
      <span class="sk-stat__label">{{ label }}</span>
      <el-icon v-if="icon" class="sk-stat__icon"><component :is="icon" /></el-icon>
    </div>
    <div class="sk-stat__value-row">
      <span class="sk-stat__value sk-mono">{{ value }}</span>
      <span v-if="unit" class="sk-stat__unit">{{ unit }}</span>
      <span
        v-if="trend"
        class="sk-stat__trend"
        :class="`is-${trendType}`"
      >
        {{ trend }}
      </span>
    </div>
    <div v-if="progress !== undefined" class="sk-stat__progress">
      <el-progress
        :percentage="Math.min(Math.max(progress, 0), 100)"
        :show-text="false"
        :stroke-width="6"
        :color="accent"
      />
    </div>
  </div>
</template>

<style scoped>
.sk-stat {
  position: relative;
  padding: 16px 18px;
  overflow: hidden;
}

.sk-stat__glow {
  position: absolute;
  top: -40px;
  right: -30px;
  width: 130px;
  height: 130px;
  border-radius: 50%;
  background: var(--sk-accent);
  opacity: 0.1;
  filter: blur(26px);
  pointer-events: none;
}

.sk-stat__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.sk-stat__label {
  font-size: 12.5px;
  color: var(--sk-text-secondary);
  letter-spacing: 0.4px;
}

.sk-stat__icon {
  font-size: 17px;
  color: var(--sk-accent);
  opacity: 0.85;
}

.sk-stat__value-row {
  display: flex;
  align-items: baseline;
  gap: 6px;
}

.sk-stat__value {
  font-size: 24px;
  font-weight: 700;
  color: var(--sk-text);
  line-height: 1.2;
  letter-spacing: 0.4px;
}

.sk-stat__unit {
  font-size: 12px;
  color: var(--sk-text-muted);
}

.sk-stat__trend {
  margin-left: auto;
  font-size: 11.5px;
  padding: 2px 7px;
  border-radius: 6px;
}

.sk-stat__trend.is-up {
  color: #047857;
  background: rgba(16, 185, 129, 0.12);
}

.sk-stat__trend.is-down {
  color: #b91c1c;
  background: rgba(239, 68, 68, 0.12);
}

.sk-stat__trend.is-flat {
  color: var(--sk-text-muted);
  background: rgba(100, 130, 175, 0.1);
}

.sk-stat__progress {
  margin-top: 12px;
}
</style>
