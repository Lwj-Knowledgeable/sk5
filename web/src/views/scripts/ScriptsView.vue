<script setup lang="ts">
/**
 * 系统脚本页
 */
import { computed, onMounted, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { Warning } from '@element-plus/icons-vue';
import PanelCard from '@/components/dashboard/PanelCard.vue';
import StatCard from '@/components/dashboard/StatCard.vue';
import { useScriptStore } from '@/store/scriptStore';
import { axiosInstance } from '@/store/messageaxios';

const scriptStore = useScriptStore();
const isLoading = ref(false);

const rowspanArr = ref<number[]>([]);

const buildRowspan = () => {
  const data = scriptStore.scriptItems || [];
  const arr = new Array(data.length).fill(1);
  let i = 0;
  while (i < data.length) {
    const currentParent = data[i]?.parentid;
    let span = 1;
    let j = i + 1;
    while (j < data.length && data[j]?.parentid === currentParent) {
      span++;
      j++;
    }
    arr[i] = span;
    for (let k = i + 1; k < j; k++) {
      arr[k] = 0;
    }
    i = j;
  }
  rowspanArr.value = arr;
};

const initializeParameters = () => {
  if (scriptStore.scriptItems) {
    scriptStore.scriptItems.forEach((item) => {
      if (item.paramIs && !item.parameters) {
        item.parameters = [{ value: '' }];
      }
    });
  }
};

watch(
  () => scriptStore.scriptItems,
  () => {
    buildRowspan();
    initializeParameters();
  },
  { deep: true, immediate: true }
);

const spanMethod = ({ rowIndex, columnIndex }: { rowIndex: number; columnIndex: number }) => {
  if (columnIndex === 0) {
    return { rowspan: rowspanArr.value[rowIndex] ?? 1, colspan: 1 };
  }
  return { rowspan: 1, colspan: 1 };
};

const getRowClassName = ({ row }: { row: any }) => {
  if (row.alter === 'System') return 'system-row';
  return '';
};

// ---------- 统计 ----------
const totalCount = computed(() => scriptStore.scriptItems.length);
const systemCount = computed(() => scriptStore.scriptItems.filter((i: any) => i.alter === 'System').length);
const paramCount = computed(() => scriptStore.scriptItems.filter((i: any) => i.paramIs).length);

// ---------- 支付宝微信直连 ----------
const aliwcLoading = ref(false);
const aliwcStatus = ref(false);

const getaliwcStatus = async () => {
  const res = await axiosInstance.get('/api/get_ALIWC_status');
  if (res.data.success) {
    aliwcStatus.value = res.data.data == 'd';
  }
};

const setALIWC_d_or_p = async (status: boolean) => {
  aliwcLoading.value = true;
  const aliwc = status ? 'd' : 'p';
  const req = await axiosInstance.post('/api/set_ALIWC_d_or_p', { status: aliwc });
  if (req.data.success) {
    ElMessage.success(req.data.msg);
    await getaliwcStatus();
  } else {
    ElMessage.error(req.data.msg);
  }
  aliwcLoading.value = false;
};

// ---------- 脚本执行 ----------
const handleRun = (row: any) => {
  if (row.paramIs) {
    if (!row.parameters || row.parameters.length === 0) {
      ElMessage.warning('请先添加参数');
      return;
    }
    const emptyParams = row.parameters.filter((p: any) => !p.value || p.value.trim() === '');
    if (emptyParams.length > 0) {
      ElMessage.warning('请填写所有参数值');
      return;
    }
    const paramValues = row.parameters.map((p: any) => p.value.trim());
    scriptStore.runScript(row.id, paramValues, true);
  } else {
    scriptStore.runScript(row.id, 'Null', false);
  }
};

onMounted(async () => {
  isLoading.value = true;
  await scriptStore.getScript();
  initializeParameters();
  await getaliwcStatus();
  isLoading.value = false;
});
</script>

<template>
  <div class="sk-page">
    <div class="sk-stats-grid">
      <StatCard label="脚本总数" :value="totalCount" unit="个" accent="var(--sk-primary)" />
      <StatCard label="系统脚本" :value="systemCount" unit="个" accent="var(--sk-info)" />
      <StatCard label="需要参数" :value="paramCount" unit="个" accent="var(--sk-warning)" />
      <StatCard
        label="支付宝微信直连"
        :value="aliwcStatus ? '已开启' : '已关闭'"
        accent="var(--sk-success)"
      />
    </div>

    <PanelCard title="系统脚本" subtitle="执行路由器内置脚本，支持参数化调用">
      <template #actions>
        <el-button
          :type="aliwcStatus ? 'warning' : 'success'"
          size="small"
          plain
          :loading="aliwcLoading"
          @click="setALIWC_d_or_p(!aliwcStatus)"
        >
          {{ aliwcStatus ? '关闭支付宝微信直连' : '开启支付宝微信直连' }}
        </el-button>
      </template>

      <el-table
        :data="scriptStore.scriptItems"
        v-loading="isLoading"
        style="width: 100%"
        :row-class-name="getRowClassName"
        :span-method="spanMethod"
        border
      >
        <el-table-column prop="parentid" label="ID" width="70" align="center" class-name="bold-column" />
        <el-table-column prop="name" label="脚本名称" width="260" class-name="bold-column" />
        <el-table-column prop="description" label="描述" min-width="220" show-overflow-tooltip />
        <el-table-column prop="paramIs" label="参数" min-width="300">
          <template #default="scope">
            <div v-if="scope.row.paramIs" class="sk-params">
              <div v-for="(param, index) in scope.row.parameters" :key="index" class="sk-params__row">
                <el-input
                  v-model="param.value"
                  :placeholder="`参数值 ${Number(index) + 1}`"
                  size="small"
                  type="textarea"
                  autosize
                />
                <el-tooltip content="testing" placement="top">
                  <el-icon class="sk-params__warn"><Warning /></el-icon>
                </el-tooltip>
              </div>
            </div>
            <span v-else class="sk-dim">无需参数</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="110" align="center">
          <template #default="scope">
            <el-button plain type="primary" size="small" @click="handleRun(scope.row)">执行</el-button>
          </template>
        </el-table-column>
      </el-table>
    </PanelCard>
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

.sk-params {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.sk-params__row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.sk-params__warn {
  color: var(--sk-warning);
  flex-shrink: 0;
}

.sk-dim {
  color: var(--sk-text-muted);
  font-size: 12.5px;
}

:deep(.system-row) {
  background-color: rgba(14, 165, 233, 0.06) !important;
}

:deep(.system-row:hover) {
  background-color: rgba(14, 165, 233, 0.12) !important;
}

:deep(.bold-column .cell) {
  font-weight: 600;
}
</style>
