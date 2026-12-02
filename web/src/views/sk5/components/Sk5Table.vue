<script setup lang="ts">
/**
 * SK5 线路表格（纯展示 + 编辑态输入）
 */
import { InfoFilled } from '@element-plus/icons-vue';
import { delayColor, delayLevel } from '@/utils/format';

const props = withDefaults(
  defineProps<{
    data: any[];
    editingMode: boolean;
    apiEnabled: boolean;
    selectedRows: number[];
    apiProxies?: any[];
  }>(),
  { apiProxies: () => [] }
);

const emit = defineEmits<{
  (e: 'selection-change', rows: any[]): void;
  (e: 'api-switch', row: any): void;
}>();

const getApiProxyInfo = (row: any) => {
  const proxy = props.apiProxies.find((p: any) => p.id === row.id);
  if (!proxy) return null;
  return `地址: ${proxy.address}  端口: ${proxy.port}  用户: ${proxy.user}  密码: ${proxy.pass}  日期: ${proxy.date}`;
};

const statusText = (row: any) => {
  if (row.api === false) return { text: '代理', cls: 'is-proxy' };
  if (row.api === true) return { text: '本地', cls: 'is-local' };
  return { text: '线路配置不存在', cls: 'is-none' };
};
</script>

<template>
  <el-table
    :data="data"
    :cell-style="{ padding: '2px 2px' }"
    border
    stripe
    style="width: 100%"
    row-key="id"
    @selection-change="(rows: any[]) => emit('selection-change', rows)"
  >
    <el-table-column type="selection" width="46" align="center" :selectable="(row: any) => row.id !== undefined" reserve-selection />

    <el-table-column prop="id" width="62" align="center" label="线路">
      <template #default="{ row }">
        <span class="sk-mono sk-line-id">#{{ row.id }}</span>
      </template>
    </el-table-column>

    <el-table-column prop="proxyType" width="92" align="center" label="类型">
      <template #default="{ row }">
        <el-select v-if="editingMode" v-model="row.proxyType" size="small" placeholder="代理类型">
          <el-option label="socks5" value="socks5" />
          <el-option label="http" value="http" />
          <el-option label="ss" value="ss" />
          <el-option label="vmess" value="vmess" />
        </el-select>
        <span v-else class="sk-type" :class="`sk-type--${row.proxyType}`">{{ row.proxyType }}</span>
      </template>
    </el-table-column>

    <el-table-column prop="address" min-width="150" label="代理IP">
      <template #default="{ row }">
        <el-input v-if="editingMode" v-model="row.address" size="small" />
        <span v-else class="sk-mono sk-addr">{{ row.address }}</span>
      </template>
    </el-table-column>

    <el-table-column prop="port" width="82" label="端口">
      <template #default="{ row }">
        <el-input v-if="editingMode" v-model="row.port" size="small" />
        <span v-else class="sk-mono">{{ row.port }}</span>
      </template>
    </el-table-column>

    <el-table-column prop="user" min-width="96" label="账号">
      <template #default="{ row }">
        <el-input v-if="editingMode" v-model="row.user" size="small" />
        <span v-else>{{ row.user || '-' }}</span>
      </template>
    </el-table-column>

    <el-table-column prop="pass" min-width="96" label="密码">
      <template #default="{ row }">
        <el-input v-if="editingMode" v-model="row.pass" size="small" />
        <span v-else class="sk-mono">{{ row.pass || '-' }}</span>
      </template>
    </el-table-column>

    <el-table-column prop="vmessId" width="100" label="vmessID">
      <template #default="{ row }">
        <el-input v-if="editingMode" v-model="row.vmessId" size="small" />
        <span v-else class="sk-mono sk-dim">{{ row.vmessId || '-' }}</span>
      </template>
    </el-table-column>

    <el-table-column prop="sslType" width="92" label="SSL加密">
      <template #default="{ row }">
        <el-input v-if="editingMode" v-model="row.sslType" size="small" />
        <span v-else class="sk-dim">{{ row.sslType || '-' }}</span>
      </template>
    </el-table-column>

    <el-table-column prop="area" min-width="150" label="地区">
      <template #default="{ row }">
        <span v-if="row.area" class="sk-area">
          <span class="sk-area__dot" />
          {{ row.area }}
        </span>
        <span v-else class="sk-dim">未知</span>
      </template>
    </el-table-column>

    <el-table-column prop="delay" width="104" label="延迟">
      <template #default="{ row }">
        <span class="sk-delay" :style="{ color: delayColor(row.delay) }">
          <span class="sk-delay__dot" :style="{ background: delayColor(row.delay), boxShadow: `0 0 8px ${delayColor(row.delay)}` }" />
          <span class="sk-mono">{{ row.delay }}</span>
          <span class="sk-delay__level">{{ delayLevel(row.delay) }}</span>
        </span>
      </template>
    </el-table-column>

    <el-table-column prop="localAddr" width="130" label="内网绑定">
      <template #default="{ row }">
        <el-input v-if="editingMode" v-model="row.localAddr" size="small" />
        <span v-else class="sk-mono sk-dim">{{ row.localAddr || '-' }}</span>
      </template>
    </el-table-column>

    <el-table-column prop="api" label="代理状态" width="110" align="center">
      <template #default="{ row }">
        <span class="sk-status" :class="statusText(row).cls">{{ statusText(row).text }}</span>
      </template>
    </el-table-column>

    <el-table-column label="API" width="84" align="center">
      <template #default="{ row }">
        <el-switch
          v-model="row.api_status"
          :disabled="!apiEnabled"
          size="small"
          @change="emit('api-switch', row)"
        />
        <el-tooltip
          v-if="row.api_status && getApiProxyInfo(row)"
          placement="top"
          :content="getApiProxyInfo(row) || ''"
        >
          <el-icon class="sk-info"><InfoFilled /></el-icon>
        </el-tooltip>
      </template>
    </el-table-column>
  </el-table>
</template>

<style scoped>
.sk-line-id {
  color: var(--sk-primary);
  font-weight: 600;
}

.sk-type {
  display: inline-block;
  padding: 1px 8px;
  border-radius: 5px;
  font-size: 11.5px;
  font-weight: 600;
  letter-spacing: 0.4px;
  border: 1px solid transparent;
}

.sk-type--socks5 {
  color: #0369a1;
  background: rgba(14, 165, 233, 0.1);
  border-color: rgba(14, 165, 233, 0.3);
}
.sk-type--http {
  color: #047857;
  background: rgba(16, 185, 129, 0.1);
  border-color: rgba(16, 185, 129, 0.3);
}
.sk-type--ss {
  color: #6d28d9;
  background: rgba(139, 92, 246, 0.1);
  border-color: rgba(139, 92, 246, 0.3);
}
.sk-type--vmess {
  color: #b45309;
  background: rgba(245, 158, 11, 0.12);
  border-color: rgba(245, 158, 11, 0.32);
}

.sk-addr {
  color: var(--sk-text);
}

.sk-dim {
  color: var(--sk-text-muted);
}

.sk-area {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.sk-area__dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--sk-info);
}

.sk-delay {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
}

.sk-delay__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

.sk-delay__level {
  font-size: 11px;
  opacity: 0.75;
}

.sk-status {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 5px;
}

.sk-status.is-proxy {
  color: #0369a1;
  background: rgba(14, 165, 233, 0.1);
}

.sk-status.is-local {
  color: #b91c1c;
  background: rgba(239, 68, 68, 0.1);
}

.sk-status.is-none {
  color: #b45309;
  background: rgba(245, 158, 11, 0.12);
}

.sk-info {
  margin-left: 4px;
  color: var(--sk-info);
  vertical-align: middle;
}
</style>
