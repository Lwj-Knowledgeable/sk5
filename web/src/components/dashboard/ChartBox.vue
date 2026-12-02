<script setup lang="ts">
/**
 * 图表容器：封装 ECharts 画布 + 加载/空态
 */
import { ref } from 'vue';
import { Loading } from '@element-plus/icons-vue';
import { useChart } from '@/composables/useChart';

const props = withDefaults(
  defineProps<{
    option: () => any;
    height?: string;
    loading?: boolean;
    empty?: boolean;
    emptyText?: string;
  }>(),
  {
    height: '280px',
    loading: false,
    empty: false,
    emptyText: '暂无数据',
  }
);

const el = ref<HTMLElement | null>(null);
useChart(el, () => props.option());
</script>

<template>
  <div class="sk-chart" :style="{ height }">
    <div ref="el" class="sk-chart__canvas" />
    <div v-if="loading" class="sk-chart__mask">
      <el-icon class="is-loading"><Loading /></el-icon>
    </div>
    <div v-else-if="empty" class="sk-chart__mask sk-chart__mask--empty">
      <el-empty :description="emptyText" :image-size="70" />
    </div>
  </div>
</template>

<style scoped>
.sk-chart {
  position: relative;
  width: 100%;
}

.sk-chart__canvas {
  width: 100%;
  height: 100%;
}

.sk-chart__mask {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(245, 247, 252, 0.75);
  border-radius: var(--sk-radius-sm);
  color: var(--sk-primary);
  font-size: 20px;
}

.sk-chart__mask--empty {
  background: transparent;
}
</style>
