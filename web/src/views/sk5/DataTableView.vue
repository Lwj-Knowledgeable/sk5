<script setup lang="ts">
/**
 * SK5 线路仪表盘：指标卡 + 分布图表 + 线路表格
 */
import { computed, ref, watch } from 'vue';
import {
  Connection,
  Download,
  FolderOpened,
  Location,
  Odometer,
  Refresh,
  Timer,
  Upload,
} from '@element-plus/icons-vue';
import PanelCard from '@/components/dashboard/PanelCard.vue';
import StatCard from '@/components/dashboard/StatCard.vue';
import ChartBox from '@/components/dashboard/ChartBox.vue';
import MiniBar from '@/components/dashboard/MiniBar.vue';
import Sk5Table from './components/Sk5Table.vue';
import { useSk5Data } from './composables/useSk5Data';
import { baseAxisLine, baseSplitLine, baseTextColor, tooltipStyle } from '@/composables/useChart';
import { delayLevel } from '@/utils/format';

const sk5 = useSk5Data();

const items = computed(() => sk5.dataStore.items);

// ---------- 指标 ----------
const totalCount = computed(() => items.value.length);
const onlineCount = computed(() => items.value.filter((i: any) => i.delay > 0).length);
const avgDelay = computed(() => {
  const valid = items.value.filter((i: any) => i.delay > 0);
  if (!valid.length) return 0;
  return Math.round(valid.reduce((s: number, i: any) => s + Number(i.delay || 0), 0) / valid.length);
});
const localCount = computed(() => items.value.filter((i: any) => i.api === true).length);
const proxyCount = computed(() => items.value.filter((i: any) => i.api === false).length);
const healthyRate = computed(() =>
  totalCount.value ? Math.round((onlineCount.value / totalCount.value) * 100) : 0
);

// ---------- 代理类型分布 ----------
const typeDist = computed(() => {
  const map = new Map<string, number>();
  items.value.forEach((i: any) => {
    const key = i.proxyType || 'unknown';
    map.set(key, (map.get(key) || 0) + 1);
  });
  return [...map.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
});

const typePieOption = () => ({
  tooltip: { ...tooltipStyle, trigger: 'item', formatter: '{b}: {c} 条 ({d}%)' },
  legend: {
    bottom: 0,
    textStyle: { color: baseTextColor, fontSize: 11 },
    itemWidth: 8,
    itemHeight: 8,
    icon: 'circle',
  },
  series: [
    {
      type: 'pie',
      radius: ['48%', '72%'],
      center: ['50%', '44%'],
      avoidLabelOverlap: true,
      itemStyle: { borderColor: '#ffffff', borderWidth: 2, borderRadius: 4 },
      label: { show: false },
      emphasis: {
        label: { show: true, color: '#1f2d3d', fontSize: 13, formatter: '{b}\n{c} 条' },
      },
      data: typeDist.value.map((t, idx) => ({
        ...t,
        itemStyle: {
          color: ['#0ea5e9', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444'][idx % 5],
        },
      })),
    },
  ],
});

// ---------- 延迟分布 ----------
const delayBuckets = computed(() => {
  const buckets = [
    { label: '0 (不可用)', min: 0, max: 0, color: '#ef4444' },
    { label: '0-100ms', min: 1, max: 100, color: '#10b981' },
    { label: '100-300ms', min: 101, max: 300, color: '#f59e0b' },
    { label: '>300ms', min: 301, max: Infinity, color: '#ef4444' },
  ];
  return buckets.map((b) => ({
    ...b,
    count: items.value.filter((i: any) => {
      const d = Number(i.delay) || 0;
      return d >= b.min && d <= b.max;
    }).length,
  }));
});

const delayBarOption = () => ({
  grid: { left: 8, right: 16, top: 16, bottom: 4, containLabel: true },
  tooltip: { ...tooltipStyle, trigger: 'axis', axisPointer: { type: 'shadow' } },
  xAxis: {
    type: 'category',
    data: delayBuckets.value.map((b) => b.label),
    axisLine: { lineStyle: { color: baseAxisLine } },
    axisTick: { show: false },
    axisLabel: { color: baseTextColor, fontSize: 11 },
  },
  yAxis: {
    type: 'value',
    splitLine: { lineStyle: { color: baseSplitLine } },
    axisLabel: { color: baseTextColor, fontSize: 11 },
  },
  series: [
    {
      type: 'bar',
      barWidth: '46%',
      data: delayBuckets.value.map((b) => ({
        value: b.count,
        itemStyle: {
          color: b.color,
          borderRadius: [6, 6, 0, 0],
        },
      })),
    },
  ],
});

// ---------- 地区 Top ----------
const areaDist = computed(() => {
  const map = new Map<string, number>();
  items.value.forEach((i: any) => {
    const key = (i.area || '未知').trim() || '未知';
    map.set(key, (map.get(key) || 0) + 1);
  });
  return [...map.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);
});

const areaBarOption = () => ({
  grid: { left: 8, right: 30, top: 10, bottom: 4, containLabel: true },
  tooltip: { ...tooltipStyle, trigger: 'axis', axisPointer: { type: 'shadow' } },
  xAxis: {
    type: 'value',
    splitLine: { lineStyle: { color: baseSplitLine } },
    axisLabel: { color: baseTextColor, fontSize: 11 },
  },
  yAxis: {
    type: 'category',
    data: areaDist.value.map((a) => a.name).reverse(),
    axisLine: { lineStyle: { color: baseAxisLine } },
    axisTick: { show: false },
    axisLabel: { color: baseTextColor, fontSize: 11 },
  },
  series: [
    {
      type: 'bar',
      barWidth: '52%',
      data: areaDist.value
        .map((a) => a.value)
        .reverse(),
      itemStyle: {
        borderRadius: [0, 6, 6, 0],
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 1,
          y2: 0,
          colorStops: [
            { offset: 0, color: 'rgba(14,165,233,0.32)' },
            { offset: 1, color: '#0ea5e9' },
          ],
        },
      },
    },
  ],
});

// ---------- 流量实时曲线 ----------
const trafficHistory = ref<{ time: string; up: number; down: number }[]>([]);
const maxPoints = 40;

watch(
  () => [sk5.trafficData_up.value, sk5.trafficData_down.value],
  () => {
    const up = Number(sk5.trafficData_up.value) || 0;
    const down = Number(sk5.trafficData_down.value) || 0;
    trafficHistory.value.push({
      time: new Date().toLocaleTimeString('zh-CN', { hour12: false }),
      up,
      down,
    });
    if (trafficHistory.value.length > maxPoints) {
      trafficHistory.value.splice(0, trafficHistory.value.length - maxPoints);
    }
  }
);

const trafficOption = () => ({
  grid: { left: 8, right: 16, top: 26, bottom: 4, containLabel: true },
  tooltip: { ...tooltipStyle, trigger: 'axis' },
  legend: {
    top: 0,
    right: 0,
    textStyle: { color: baseTextColor, fontSize: 11 },
    itemWidth: 10,
    itemHeight: 6,
  },
  xAxis: {
    type: 'category',
    data: trafficHistory.value.map((p) => p.time),
    axisLine: { lineStyle: { color: baseAxisLine } },
    axisTick: { show: false },
    axisLabel: { color: baseTextColor, fontSize: 10 },
  },
  yAxis: {
    type: 'value',
    splitLine: { lineStyle: { color: baseSplitLine } },
    axisLabel: {
      color: baseTextColor,
      fontSize: 10,
      formatter: (v: number) => sk5.formatSize(v),
    },
  },
  series: [
    {
      name: '上传',
      type: 'line',
      smooth: true,
      showSymbol: false,
      data: trafficHistory.value.map((p) => p.up),
      lineStyle: { width: 2, color: '#10b981' },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(16,185,129,0.32)' },
            { offset: 1, color: 'rgba(16,185,129,0)' },
          ],
        },
      },
    },
    {
      name: '下载',
      type: 'line',
      smooth: true,
      showSymbol: false,
      data: trafficHistory.value.map((p) => p.down),
      lineStyle: { width: 2, color: '#0ea5e9' },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(14,165,233,0.32)' },
            { offset: 1, color: 'rgba(14,165,233,0)' },
          ],
        },
      },
    },
  ],
});
</script>

<script lang="ts">
export default { name: 'Sk5Dashboard' };
</script>

<template>
  <div class="sk-page">
    <!-- ============ 指标卡片 ============ -->
    <div class="sk-stats-grid">
      <StatCard
        label="线路总数"
        :value="totalCount"
        unit="条"
        :icon="Connection"
        accent="var(--sk-primary)"
        :trend="`在线 ${onlineCount}`"
        trend-type="up"
      />
      <StatCard
        label="健康率"
        :value="healthyRate"
        unit="%"
        :icon="Odometer"
        accent="var(--sk-success)"
        :progress="healthyRate"
      />
      <StatCard
        label="平均延迟"
        :value="avgDelay"
        unit="ms"
        :icon="Timer"
        accent="var(--sk-warning)"
        :trend="avgDelay === 0 ? '无有效数据' : delayLevel(avgDelay)"
        :trend-type="avgDelay < 100 ? 'up' : 'down'"
      />
      <StatCard
        label="实时上行"
        :value="sk5.formatSize(sk5.trafficData_up.value)"
        :icon="Upload"
        accent="var(--sk-success)"
      />
      <StatCard
        label="实时下行"
        :value="sk5.formatSize(sk5.trafficData_down.value)"
        :icon="Download"
        accent="var(--sk-info)"
      />
      <StatCard
        label="出口 IP"
        :value="sk5.proxy_ip.value || '-'"
        :icon="Location"
        accent="var(--sk-purple)"
        :trend="sk5.proxy_location.value || '检测中'"
        trend-type="flat"
      />
    </div>

    <!-- ============ 图表区 ============ -->
    <div class="sk-charts-grid">
      <PanelCard title="实时流量" subtitle="WebSocket 实时采样">
        <ChartBox :option="trafficOption" height="230px" :empty="trafficHistory.length === 0" empty-text="等待流量数据…" />
      </PanelCard>

      <PanelCard title="代理类型分布">
        <ChartBox :option="typePieOption" height="230px" :empty="totalCount === 0" />
      </PanelCard>

      <PanelCard title="延迟分布" subtitle="按区间统计线路数量">
        <ChartBox :option="delayBarOption" height="230px" :empty="totalCount === 0" />
      </PanelCard>

      <PanelCard title="地区 TOP6" subtitle="线路分布排行">
        <ChartBox :option="areaBarOption" height="230px" :empty="areaDist.length === 0" />
      </PanelCard>
    </div>

    <!-- ============ 线路表格 ============ -->
    <PanelCard title="线路明细" :subtitle="`共 ${totalCount} 条线路 · 本地 ${localCount} · 代理 ${proxyCount}`">
      <template #actions>
        <el-button size="small" type="primary" plain @click="sk5.openDialog()">选中编辑</el-button>
        <el-button size="small" type="primary" plain :loading="sk5.delayLoading.value" @click="sk5.delayClick()">
          延迟检测
        </el-button>
        <el-button size="small" type="primary" plain :loading="sk5.locationLoading.value" @click="sk5.locationClick()">
          地区检测
        </el-button>
        <el-button
          size="small"
          :type="sk5.hmpbbtn.value ? 'danger' : 'primary'"
          plain
          :loading="sk5.hmpbloading.value"
          @click="sk5.hmpbClick()"
        >
          {{ sk5.hmpbtext.value }}
        </el-button>
        <el-button size="small" type="primary" plain @click="sk5.openLocalSwitchDialog()">切换本地</el-button>
        <el-button size="small" type="primary" plain @click="sk5.openProxySwitchDialog()">切换代理</el-button>
        <el-button size="small" type="primary" plain :loading="sk5.macLoading.value" @click="sk5.changeMac()">
          修改MAC
        </el-button>
        <el-button size="small" type="success" plain @click="sk5.copyData()">复制数据</el-button>
        <el-button size="small" type="warning" plain @click="sk5.clearSelectedProxyData()">清除代理数据</el-button>
        <el-button
          size="small"
          :type="sk5.apiEnabled.value ? 'success' : 'info'"
          plain
          @click="sk5.apiEnabled.value = !sk5.apiEnabled.value"
        >
          API开关 {{ sk5.apiEnabled.value ? '已开' : '已关' }}
        </el-button>
      </template>

      <div class="sk-toolbar">
        <el-button
          size="small"
          :type="sk5.untnNetExists.value ? 'success' : 'danger'"
          plain
          :loading="sk5.untnNetLoading.value"
          @click="sk5.checkUntnNet()"
        >
          <span class="sk-dot" :class="sk5.untnNetExists.value ? 'is-ok' : 'is-bad'" />
          {{ sk5.untnNetExists.value ? '已授权' : '未授权' }}
        </el-button>

        <div class="sk-toolbar__metrics">
          <div class="sk-mini-metric">
            <span class="sk-mini-metric__label">上传</span>
            <span class="sk-mini-metric__value sk-mono">{{ sk5.formatSize(sk5.trafficData_up.value) }}/s</span>
          </div>
          <div class="sk-mini-metric">
            <span class="sk-mini-metric__label">下载</span>
            <span class="sk-mini-metric__value sk-mono">{{ sk5.formatSize(sk5.trafficData_down.value) }}/s</span>
          </div>
          <div class="sk-mini-metric">
            <span class="sk-mini-metric__label">总上传</span>
            <span class="sk-mini-metric__value sk-mono">{{ sk5.formatSize(sk5.total_up.value) }}</span>
          </div>
          <div class="sk-mini-metric">
            <span class="sk-mini-metric__label">总下载</span>
            <span class="sk-mini-metric__value sk-mono">{{ sk5.formatSize(sk5.total_down.value) }}</span>
          </div>
        </div>

        <div class="sk-toolbar__right">
          <el-button v-if="sk5.showImport.value" plain size="small" circle @click="sk5.handleRestoreClick()">
            <el-icon><FolderOpened /></el-icon>
          </el-button>
          <el-button
            v-if="sk5.showImport.value"
            size="small"
            type="primary"
            plain
            :disabled="!sk5.resetbutton.value"
            @click="sk5.resetyamlfile()"
          >
            恢复配置
          </el-button>
          <el-button size="small" type="primary" plain @click="sk5.dataStore.fetchData()">
            <el-icon><Refresh /></el-icon>
          </el-button>
        </div>
      </div>

      <input ref="fileInput" type="file" accept=".yaml" style="display: none" @change="sk5.handleFileChange($event)" />

      <Sk5Table
        :data="sk5.paginatedData.value"
        :editing-mode="sk5.editingMode.value"
        :api-enabled="sk5.apiEnabled.value"
        :selected-rows="sk5.selectedRows.value"
        :api-proxies="sk5.apiProxies.value"
        @selection-change="sk5.handleSelectionChange"
        @api-switch="sk5.onApiSwitchChange"
      />

      <div class="sk-pagination">
        <el-pagination
          background
          layout="sizes, prev, pager, next, total"
          :total="sk5.dataStore.items.length"
          :page-size="sk5.pageSize.value"
          :current-page="sk5.currentPage.value"
          :page-sizes="sk5.pageSizes"
          @size-change="sk5.handleSizeChange"
          @current-change="sk5.handleCurrentChange"
        />
      </div>
    </PanelCard>

    <!-- ============ 选中编辑弹窗 ============ -->
    <el-dialog v-model="sk5.dialogVisible.value" title="选中编辑" width="52%" top="6vh" :before-close="sk5.handleClose">
      <div class="sk-dialog-body">
        <div class="sk-id-picker">
          <el-input
            v-model="sk5.manualInputIds.value"
            placeholder="请输入ID，多个ID用逗号分隔，1-5 表示添加 id 为 1 到 5 的路线"
            class="sk-id-picker__input"
            @keyup.enter="sk5.addManualIds('add')"
          />
          <el-button type="primary" plain @click="sk5.addManualIds('add')">添加</el-button>
          <el-button type="primary" plain @click="sk5.addManualIds('delete')">清除</el-button>
        </div>

        <div class="sk-chips">
          <span class="sk-chips__label">已选 ID：</span>
          <el-tag v-for="item in sk5.selectedRows.value" :key="item" size="small" type="info" effect="dark">
            {{ item }}
          </el-tag>
          <span v-if="!sk5.selectedRows.value.length" class="sk-dim">未选择</span>
        </div>

        <div class="sk-dialog-stats">
          <div>当前选中 <strong>{{ sk5.selectedRows.value.length }}</strong> 项</div>
          <div>当前输入 <strong>{{ sk5.inputLines.value }}</strong> 行</div>
        </div>

        <el-divider />

        <div class="sk-format-tips">
          <el-text type="info" size="small">sk5/http 代理格式：1.1.1.1|端口|账号|密码</el-text>
          <el-text type="info" size="small">ss 代理格式：1.1.1.1|端口|加密方式|密码</el-text>
          <el-text type="info" size="small">vmess 代理格式：1.1.1.1|端口|uuid|alterId|加密方式</el-text>
        </div>

        <el-form :model="{ userInput: sk5.userInput.value }">
          <el-form-item label="输入内容">
            <el-input
              v-model="sk5.userInput.value"
              type="textarea"
              :autosize="{ minRows: 4, maxRows: 12 }"
              placeholder="请输入代理信息，每行一个代理"
              @input="sk5.handleInputChange()"
            />
          </el-form-item>
        </el-form>
      </div>

      <template #footer>
        <el-button plain @click="sk5.dialogVisible.value = false">取消</el-button>
        <el-button plain type="primary" @click="sk5.submitDialog()">提交</el-button>
      </template>
    </el-dialog>

    <!-- ============ 切换本地/代理弹窗 ============ -->
    <el-dialog
      v-model="sk5.dialogVisible1.value"
      :title="sk5.dialogMode.value === 'local' ? '选择要切换本地的ID' : '选择要切换代理的ID'"
      width="58%"
    >
      <div class="sk-dialog-body">
        <el-checkbox v-model="sk5.checkAll.value" :indeterminate="sk5.isIndeterminate.value" @change="sk5.handleCheckAllChange">
          全选
        </el-checkbox>

        <div class="sk-id-picker">
          <el-input
            v-model="sk5.manualInputIds.value"
            placeholder="请输入ID，多个ID用逗号分隔"
            class="sk-id-picker__input"
            @keyup.enter="sk5.addManualIds('edit')"
          />
          <el-button type="primary" plain @click="sk5.addManualIds('edit')">添加</el-button>
          <el-button type="primary" plain @click="sk5.addManualIds('delete')">清除</el-button>
        </div>

        <el-checkbox-group v-model="sk5.selectedIds.value" class="sk-checkbox-grid" @change="sk5.handleCheckedChange">
          <el-checkbox v-for="id in sk5.LocalProxyListIds.value" :key="id" :label="id" :value="id">
            {{ id }}
          </el-checkbox>
        </el-checkbox-group>
      </div>

      <template #footer>
        <el-button plain @click="sk5.dialogVisible1.value = false">取消</el-button>
        <el-button plain type="primary" @click="sk5.submitLocalSwitch()">提交</el-button>
      </template>
    </el-dialog>

    <!-- ============ 密码弹窗 ============ -->
    <el-dialog v-model="sk5.passwordDialogVisible.value" title="请输入密码" width="320px" :close-on-click-modal="false">
      <el-input v-model="sk5.restorePassword.value" type="password" placeholder="请输入密码" @keyup.enter="sk5.confirmRestorePassword()" />
      <template #footer>
        <el-button plain @click="sk5.passwordDialogVisible.value = false">取消</el-button>
        <el-button plain type="primary" @click="sk5.confirmRestorePassword()">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.sk-page {
  display: flex;
  flex-direction: column;
  gap: var(--sk-gap);
}

.sk-stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: var(--sk-gap);
}

.sk-charts-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
  gap: var(--sk-gap);
}

.sk-toolbar {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
  padding: 10px 0 14px;
}

.sk-toolbar__metrics {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.sk-mini-metric {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border-radius: 9px;
  border: 1px solid var(--sk-border);
  background: var(--sk-bg-subtle);
}

.sk-mini-metric__label {
  font-size: 11.5px;
  color: var(--sk-text-muted);
}

.sk-mini-metric__value {
  font-size: 13px;
  color: var(--sk-text);
  font-weight: 600;
}

.sk-toolbar__right {
  margin-left: auto;
  display: flex;
  gap: 8px;
}

.sk-dot {
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  margin-right: 6px;
}

.sk-dot.is-ok {
  background: var(--sk-success);
  box-shadow: 0 0 8px var(--sk-success);
}

.sk-dot.is-bad {
  background: var(--sk-danger);
  box-shadow: 0 0 8px var(--sk-danger);
}

.sk-pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}

.sk-dialog-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.sk-id-picker {
  display: flex;
  gap: 8px;
  align-items: center;
}

.sk-id-picker__input {
  flex: 1;
}

.sk-chips {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  min-height: 30px;
  padding: 8px 12px;
  border-radius: var(--sk-radius-sm);
  background: var(--sk-bg-subtle);
  border: 1px solid var(--sk-border);
}

.sk-chips__label {
  font-size: 12.5px;
  color: var(--sk-text-secondary);
}

.sk-dialog-stats {
  display: flex;
  gap: 32px;
  font-size: 13px;
  color: var(--sk-text-secondary);
}

.sk-dialog-stats strong {
  font-size: 17px;
  color: var(--sk-primary);
}

.sk-format-tips {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.sk-checkbox-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(72px, 1fr));
  gap: 4px;
  max-height: 260px;
  overflow-y: auto;
  padding: 12px;
  border-radius: var(--sk-radius-sm);
  border: 1px solid var(--sk-border);
  background: var(--sk-bg-subtle);
}

.sk-dim {
  color: var(--sk-text-muted);
  font-size: 12.5px;
}
</style>
