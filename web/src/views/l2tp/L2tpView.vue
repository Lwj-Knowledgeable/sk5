<script setup lang="ts">
/**
 * L2TP 线路管理
 */
import { computed, onMounted, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Refresh, Upload } from '@element-plus/icons-vue';
import PanelCard from '@/components/dashboard/PanelCard.vue';
import StatCard from '@/components/dashboard/StatCard.vue';
import ChartBox from '@/components/dashboard/ChartBox.vue';
import { L2TPStore } from '@/store/l2tpStore';
import { useSocketioStore } from '@/store/socketioStore';
import { formatBps } from '@/utils/format';
import { baseAxisLine, baseSplitLine, baseTextColor, tooltipStyle } from '@/composables/useChart';

const l2tpStore = L2TPStore();
const socketioStore = useSocketioStore();

const l2tpTrafficList = computed(() => socketioStore.l2tpTrafficList);
const l2tp_data = computed(() => l2tpStore.l2tpItems);

const page = ref(1);
const pageSize = ref(20);
const pageSizes = [10, 20, 50, 100];

const paginatedData = computed(() => {
  const start = (page.value - 1) * pageSize.value;
  const end = start + pageSize.value;
  return l2tp_data.value.slice(start, end);
});

const handleSizeChange = (val: number) => {
  pageSize.value = val;
  page.value = 1;
};
const handleCurrentChange = (val: number) => {
  page.value = val;
};

// ---------- 统计 ----------
const totalCount = computed(() => l2tp_data.value.length);
const runningCount = computed(() => l2tp_data.value.filter((i: any) => i.running).length);
const enabledCount = computed(() => l2tp_data.value.filter((i: any) => i.status).length);
const totalRx = computed(() =>
  l2tp_data.value.reduce((s: number, i: any) => s + Number(i.rx || 0), 0)
);
const totalTx = computed(() =>
  l2tp_data.value.reduce((s: number, i: any) => s + Number(i.tx || 0), 0)
);

const trafficMap = computed(() => {
  const m = new Map<string, any>();
  for (const item of l2tpTrafficList.value || []) {
    m.set(String(item.name ?? item.interface ?? ''), item);
  }
  return m;
});

// ---------- 流量图表 ----------
const trafficOption = () => {
  const rows = l2tp_data.value.map((i: any) => ({
    name: i.name,
    rx: Number(trafficMap.value.get(i.name)?.rx || 0),
    tx: Number(trafficMap.value.get(i.name)?.tx || 0),
  }));
  return {
    grid: { left: 8, right: 16, top: 28, bottom: 4, containLabel: true },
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
      data: rows.map((r) => r.name),
      axisLine: { lineStyle: { color: baseAxisLine } },
      axisTick: { show: false },
      axisLabel: { color: baseTextColor, fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: baseSplitLine } },
      axisLabel: { color: baseTextColor, fontSize: 10, formatter: (v: number) => formatBps(v) },
    },
    series: [
      {
        name: '上行',
        type: 'bar',
        barMaxWidth: 22,
        data: rows.map((r) => r.rx),
        itemStyle: { color: '#0ea5e9', borderRadius: [4, 4, 0, 0] },
      },
      {
        name: '下行',
        type: 'bar',
        barMaxWidth: 22,
        data: rows.map((r) => r.tx),
        itemStyle: { color: '#8b5cf6', borderRadius: [4, 4, 0, 0] },
      },
    ],
  };
};

// ---------- 选择编辑 ----------
const selectedRows = ref<any[]>([]);
const userInput = ref('');
const inputLines = ref(0);
const dialogVisible = ref(false);
const inputTableRef = ref<any>(null);
const manualInputIds = ref('');

const handleEdit = () => {
  dialogVisible.value = true;
};

const handleSelectionChange = (rows: any[]) => {
  selectedRows.value = [...rows];
};

const addL2TPIds = (type: string) => {
  if (type == 'delete') {
    selectedRows.value = [];
    inputTableRef.value?.clearSelection();
    return;
  }
  if (type == 'edit') {
    const regex = /(^([1-9]\d{0,}[，,-])+[1-9]\d{0,}$)|^[1-9]\d{0,}$/;
    if (!regex.test(manualInputIds.value)) {
      ElMessage.error('输入的格式不正确,请输入正确格式');
      return;
    }
    let ids: string[] = [];
    manualInputIds.value.split(/[,，]/).forEach((item) => {
      const piece = item.trim();
      if (piece.includes('-')) {
        const [start, end] = piece.split('-');
        if (parseInt(start) > parseInt(end)) {
          for (let i = parseInt(start); i >= parseInt(end); i--) ids.push(i.toString());
        } else {
          for (let i = parseInt(start); i <= parseInt(end); i++) ids.push(i.toString());
        }
      } else {
        ids.push(piece);
      }
    });
    const inputdata = l2tp_data.value.filter((item: any) => ids.includes(item.id.toString()));
    selectedRows.value = [...new Set([...selectedRows.value, ...inputdata])];
    selectedRows.value.forEach((item: any) => {
      inputTableRef.value?.toggleRowSelection(item, true);
    });
  }
  manualInputIds.value = '';
};

const handleInputChange = () => {
  inputLines.value = userInput.value.split('\n').length;
};

const isValidIPv4 = (ip: string) => {
  const regex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
  return regex.test(ip);
};

const addL2TPData = async () => {
  const inputdata = userInput.value.split('\n');
  if (inputdata.length !== selectedRows.value.length) {
    ElMessage.error('输入的代理信息与选中的路线数量不一致,请输入相同数目代理');
    return;
  }
  const data: any[] = [];
  for (const item of inputdata) {
    const splitdata = item.split('|');
    if (splitdata.length !== 4) {
      ElMessage.error('输入的代理信息格式不正确,请输入正确格式');
      return;
    }
    if (!isValidIPv4(splitdata[0])) {
      ElMessage.error('输入的IP地址格式不正确,请输入正确格式');
      return;
    }
    const [connect_to, user, password, date] = splitdata;
    data.push({ connect_to, user, password, date });
  }
  selectedRows.value.forEach((item, index) => {
    const dataItem = data[index];
    if (dataItem) {
      dataItem.name = item.name;
      dataItem.status = item.status;
      dataItem.id = item.id;
    }
  });

  ElMessageBox.confirm('确定添加吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      const result = await l2tpStore.setL2TP(data);
      if (result.success) {
        ElMessage.success('添加成功');
      } else {
        ElMessage.error(result.msg);
        return;
      }
      dialogVisible.value = false;
      await l2tpStore.getL2TP();
      selectedRows.value = [];
      userInput.value = '';
      manualInputIds.value = '';
      inputTableRef.value?.clearSelection();
    })
    .catch(() => {});
};

const handleStatusChange = async (row: any) => {
  await l2tpStore.setL2TPStatus(row);
  await l2tpStore.getL2TP();
};

const restore_id = computed(() => selectedRows.value.map((item) => item.id));

const handleRestore = async () => {
  if (restore_id.value.length === 0) {
    ElMessage.error('请选择要还原的路线');
    return;
  }
  ElMessageBox.confirm('确定还原路线,' + restore_id.value.join(',') + '吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      const data = selectedRows.value.map((item) => ({
        id: item.id,
        name: item.name,
        connect_to: '1.1.1.1',
        user: '888888',
        password: '',
      }));
      await l2tpStore.setL2TP(data);
      await l2tpStore.getL2TP();
    })
    .catch(() => {});
};

onMounted(async () => {
  await l2tpStore.getL2TP();
});
</script>

<template>
  <div class="sk-page">
    <div class="sk-stats-grid">
      <StatCard label="L2TP 线路" :value="totalCount" unit="条" accent="var(--sk-primary)" />
      <StatCard label="连接中" :value="runningCount" unit="条" accent="var(--sk-success)" />
      <StatCard label="已启用" :value="enabledCount" unit="条" accent="var(--sk-warning)" />
      <StatCard label="总上行流量" :value="formatBps(totalRx)" accent="var(--sk-info)" />
      <StatCard label="总下行流量" :value="formatBps(totalTx)" accent="var(--sk-purple)" />
    </div>

    <PanelCard title="L2TP 流量分布" subtitle="各线路实时上下行速率">
      <ChartBox :option="trafficOption" height="240px" :empty="totalCount === 0" />
    </PanelCard>

    <PanelCard title="线路明细">
      <template #actions>
        <el-button size="small" type="primary" plain @click="handleEdit()">选择编辑</el-button>
        <el-button size="small" type="warning" plain @click="handleRestore()">还原L2TP配置</el-button>
        <el-button size="small" type="primary" plain @click="l2tpStore.getL2TP()">
          <el-icon><Refresh /></el-icon>
        </el-button>
      </template>

      <el-table :data="paginatedData" border stripe style="width: 100%" row-key="id" @selection-change="handleSelectionChange" ref="inputTableRef">
        <el-table-column type="selection" width="46" align="center" reserve-selection />
        <el-table-column label="线路" prop="id" width="70" align="center">
          <template #default="{ row }">
            <span class="sk-mono sk-line-id">#{{ row.id }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="name" label="名称" width="120" align="center" />
        <el-table-column prop="connect_to" label="连接" min-width="150">
          <template #default="{ row }">
            <span class="sk-mono">{{ row.connect_to }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="user" label="用户名" min-width="120" />
        <el-table-column prop="password" label="密码" min-width="120">
          <template #default="{ row }">
            <span class="sk-mono">{{ row.password || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="running" label="运行状态" width="110" align="center">
          <template #default="scope">
            <el-tag :type="scope.row.running ? 'success' : 'danger'" effect="dark" size="small">
              {{ scope.row.running ? '连接中' : '离线' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="rx" label="上行流量" width="120" align="right">
          <template #default="scope">
            <span class="sk-mono sk-up">{{ formatBps(trafficMap.get(scope.row.name)?.rx) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="tx" label="下行流量" width="120" align="right">
          <template #default="scope">
            <span class="sk-mono sk-down">{{ formatBps(trafficMap.get(scope.row.name)?.tx) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="90" align="center">
          <template #default="scope">
            <el-switch v-model="scope.row.status" @change="handleStatusChange(scope.row)" :active-value="true" :inactive-value="false" />
          </template>
        </el-table-column>
      </el-table>

      <div class="sk-pagination">
        <el-pagination
          background
          layout="sizes, prev, pager, next, total"
          :total="l2tp_data.length"
          :page-size="pageSize"
          :current-page="page"
          :page-sizes="pageSizes"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </PanelCard>

    <el-dialog v-model="dialogVisible" title="添加L2TP" width="52%">
      <div class="sk-dialog-body">
        <div class="sk-id-picker">
          <el-input
            v-model="manualInputIds"
            placeholder="请输入ID，多个ID用逗号分隔,1-5表示添加id为1到5的路线"
            class="sk-id-picker__input"
          />
          <el-button type="primary" plain @click="addL2TPIds('edit')">添加</el-button>
          <el-button type="primary" plain @click="addL2TPIds('delete')">清除</el-button>
        </div>

        <div class="sk-chips">
          <span class="sk-chips__label">已选择 ID：</span>
          <el-tag v-for="i in selectedRows" :key="i.id" size="small" effect="dark">{{ i.id }}</el-tag>
          <span v-if="!selectedRows.length" class="sk-dim">未选择</span>
        </div>

        <div class="sk-dialog-stats">
          <div>当前选中 <strong>{{ selectedRows.length }}</strong> 项</div>
          <div>当前输入 <strong>{{ inputLines }}</strong> 行</div>
        </div>

        <el-text type="info" size="small">L2TP信息格式为：1.1.1.1|账号|密码|日期</el-text>

        <el-form :model="{ userInput }">
          <el-form-item label="输入L2TP信息">
            <el-input
              v-model="userInput"
              type="textarea"
              :autosize="{ minRows: 4, maxRows: 12 }"
              placeholder="请输入L2TP信息，每行一条"
              @input="handleInputChange"
            />
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <el-button plain @click="dialogVisible = false">取消</el-button>
        <el-button plain type="primary" @click="addL2TPData()">提交</el-button>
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

.sk-line-id {
  color: var(--sk-primary);
  font-weight: 600;
}

.sk-up {
  color: #047857;
}

.sk-down {
  color: #0369a1;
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

.sk-dim {
  color: var(--sk-text-muted);
  font-size: 12.5px;
}
</style>
