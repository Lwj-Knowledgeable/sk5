import { onBeforeUnmount, onMounted, shallowRef, watchEffect, type Ref } from 'vue';
import * as echarts from 'echarts/core';
import { BarChart, LineChart, PieChart, RadarChart } from 'echarts/charts';
import {
  DatasetComponent,
  GridComponent,
  LegendComponent,
  TitleComponent,
  TooltipComponent,
  VisualMapComponent,
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

echarts.use([
  BarChart,
  LineChart,
  PieChart,
  RadarChart,
  DatasetComponent,
  GridComponent,
  LegendComponent,
  TitleComponent,
  TooltipComponent,
  VisualMapComponent,
  CanvasRenderer,
]);

/** 明亮主题通用配置 */
const baseTextColor = '#64748b';
const baseAxisLine = 'rgba(100,130,175,0.22)';
const baseSplitLine = 'rgba(100,130,175,0.12)';

const tooltipStyle = {
  backgroundColor: 'rgba(255,255,255,0.98)',
  borderColor: 'rgba(100,130,175,0.22)',
  borderWidth: 1,
  textStyle: { color: '#1f2d3d', fontSize: 12 },
  extraCssText:
    'border-radius:10px;box-shadow:0 12px 32px -12px rgba(51,65,85,.28);backdrop-filter:blur(8px);',
};

/**
 * ECharts 通用封装
 *
 * @param container 图表挂载的 DOM 容器
 * @param optionFactory 返回 ECharts 配置的工厂函数
 *
 * 说明：内部使用 watchEffect 自动收集配置函数中访问到的响应式依赖，
 *      数据变化时会自动重绘，无需手动调用 render。
 */
export function useChart(
  container: Ref<HTMLElement | null>,
  optionFactory: () => echarts.EChartsCoreOption
) {
  const chart = shallowRef<echarts.ECharts | null>(null);

  const resize = () => {
    chart.value?.resize();
  };

  const render = () => {
    if (!container.value) return;
    if (!chart.value) {
      chart.value = echarts.init(container.value, undefined, { renderer: 'canvas' });
    }
    chart.value.setOption(optionFactory(), true);
  };

  // 数据变化 -> 自动重绘（依赖由 optionFactory 内部访问收集）
  watchEffect(() => {
    if (!chart.value) return;
    chart.value.setOption(optionFactory(), true);
  });

  onMounted(() => {
    // 等一帧，确保容器已有尺寸
    requestAnimationFrame(() => {
      render();
      window.addEventListener('resize', resize);
    });
  });

  onBeforeUnmount(() => {
    window.removeEventListener('resize', resize);
    chart.value?.dispose();
    chart.value = null;
  });

  return { chart, render, resize };
}

export { baseTextColor, baseAxisLine, baseSplitLine, tooltipStyle };
