<script setup lang="ts">
/**
 * 射频配置页（AP 管理详情）
 */
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { io } from 'socket.io-client';
import { ArrowLeft } from '@element-plus/icons-vue';
import PanelCard from '@/components/dashboard/PanelCard.vue';
import { useWifiStore } from '@/store/wifiStore';
import { axiosInstance } from '@/store/messageaxios';

const route = useRoute();
const router = useRouter();

const wifiStore = useWifiStore();
const aid = computed(() => Number(route.params.aid));

const wifiItems = computed(() => wifiStore.wifiItems.filter((item) => Number(item.aid) === aid.value));
const radioItems = computed(() => wifiStore.radioItems);

const SubmitLoading = ref(false);

// 当前WiFi项（用于安全访问）
const currentWifiItem = computed(() => {
  const items = reactive(JSON.parse(JSON.stringify(wifiItems.value)));
  if (items && items.length > 0) return items;
  return null;
});

// ---------- Socket ----------
const socket = ref<any>(null);
const connectionStatus = ref('disconnected');

const SOCKET_BASE_URL = import.meta.env.VITE_SOCKET_BASE_URL || window.location.origin;

// ---------- 信道带宽数据 ----------
const channel_bandwidth = ref<any[]>([]);

const radioChannelValues = ref<Record<number, string>>({});
const radioMaxPowerValues = ref<Record<number, number>>({});
const radioBandwidthValues = ref<Record<number, string>>({});
const radioStateValues = ref<Record<number, string>>({});

const getRadioBindList = (currentAid: number) => {
  const radioList: string[] = [];
  for (let radio of radioItems.value) {
    if (radio.aid === currentAid) {
      radioList.push(radio.type + '(' + radio.rid + ')');
    }
  }
  return radioList;
};

onMounted(async () => {
  try {
    // await wifiStore.initializeData();
    await getChannelBindwidth();
    radioItems.value.forEach((radio) => {
      if (radio.aid === aid.value) {
        radioChannelValues.value[radio.rid] = radio.channel || '';
        radioBandwidthValues.value[radio.rid] = radio.channel_bandwidth || '';
        radioMaxPowerValues.value[radio.rid] = parseInt(String(radio.max_power)) || 0;
        radioStateValues.value[radio.rid] = radio.state || '';
      }
    });
  } catch (error: any) {
    console.error('ApManage 初始化失败:', error);
    ElMessage.error('页面初始化失败: ' + error.message);
  }
});

const initSocket = () => {
  socket.value = io(SOCKET_BASE_URL, {
    path: '/socket.io',
    withCredentials: true,
    transports: ['websocket', 'polling'],
  });
  socket.value.on('connect', () => {
    connectionStatus.value = 'connected';
  });
  socket.value.on('disconnect', () => {
    connectionStatus.value = 'disconnected';
  });
  socket.value.on('ssh_connection_status', (data: any) => {
    if (data.status === 'connected') {
      ElMessage.success(data.message);
      connectionStatus.value = 'connected';
    } else if (data.status === 'error') {
      ElMessage.error(data.message);
      connectionStatus.value = 'disconnected';
    }
  });
  socket.value.on('connect_error', () => {
    ElMessage.error('Socket连接失败，请检查服务器');
  });
};

const openManageWifi = async () => {
  if (connectionStatus.value === 'connected') {
    ElMessage.warning('已经连接到AP');
    return;
  }
  initSocket();
  try {
    socket.value.emit('apc', { aid: aid.value });
  } catch (error) {
    console.error('连接AP失败:', error);
    ElMessage.error('连接AP');
  }
};

const getChannelBindwidth = async () => {
  const req = await axiosInstance.post('/api/get_channel_bandwidth', { aid: aid.value });
  if (req.data.success) {
    channel_bandwidth.value = req.data.msg;
  } else {
    ElMessage.error(req.data.msg);
  }
};

const setChannel = async (rid: number, channel: string) => {
  try {
    SubmitLoading.value = true;
    const req = await axiosInstance.post('/api/setchannel', { aid: aid.value, rid: rid, channel: channel });
    if (req.data.success) {
      ElMessage.success('设置信道成功！！');
      const radioItem = radioItems.value.find((r) => r.rid === rid && r.aid === aid.value);
      if (radioItem) radioItem.channel = channel;
    } else {
      ElMessage.error('设置信道失败！！' + (req.data.msg || ''));
    }
  } catch (error) {
    console.error('设置信道失败：', error);
    ElMessage.error('设置信道失败');
  } finally {
    SubmitLoading.value = false;
  }
};

const setBandwidth = async (rid: number, bandwidth: string) => {
  try {
    SubmitLoading.value = true;
    const req = await axiosInstance.post('/api/setbandwidth', {
      aid: aid.value,
      rid: rid,
      bandwidth: bandwidth,
    });
    if (req.data.success) {
      ElMessage.success('设置带宽成功！！');
      const radioItem = radioItems.value.find((r) => r.rid === rid && r.aid === aid.value);
      if (radioItem) radioItem.channel_bandwidth = bandwidth;
    } else {
      ElMessage.error('设置带宽失败！！' + (req.data.msg || ''));
    }
  } catch (error) {
    console.error('设置带宽失败：', error);
    ElMessage.error('设置带宽失败');
  } finally {
    SubmitLoading.value = false;
  }
};

const setMaxpower = async (rid: number, power: number) => {
  try {
    SubmitLoading.value = true;
    const req = await axiosInstance.post('/api/setMaxpower', {
      aid: aid.value,
      rid: rid,
      max_power: power,
    });
    if (req.data.success) {
      ElMessage.success('设置最大功率成功！！');
      const radioItem = radioItems.value.find((r) => r.rid === rid && r.aid === aid.value);
      if (radioItem) radioItem.max_power = power;
    } else {
      ElMessage.error('设置最大功率失败！！' + (req.data.msg || ''));
    }
  } catch (error) {
    console.error('设置最大功率失败：', error);
    ElMessage.error('设置最大功率失败');
  } finally {
    SubmitLoading.value = false;
  }
};

const setRadioManage = async () => {
  try {
    console.log('currentWifiItem',currentWifiItem.value);
    console.log('radioItems',radioItems.value);
    SubmitLoading.value = true;
    const req = await axiosInstance.post('/api/setRadioManage', { radio_data: currentWifiItem.value });
    if (req.data.success) {
      ElMessage.success('设置成功！！');
      if (currentWifiItem.value) {
        currentWifiItem.value.forEach((wifi: any) => {
          const wifiItem = wifiStore.wifiItems.find(
            (w: any) => w.aid === wifi.aid && w.wid === wifi.wid
          );
          if (wifiItem) wifiItem.radio_bind = [...wifi.radio_bind];
        });
      }
    } else {
      ElMessage.error('设置失败！！' + (req.data.msg || ''));
    }
  } catch (error) {
    console.error('设置失败：', error);
    ElMessage.error('设置失败');
  } finally {
    SubmitLoading.value = false;
    // await wifiStore.radiodata(true);
  }
};

onUnmounted(() => {
  if (socket.value) socket.value.disconnect();
});
</script>

<template>
  <div class="sk-page">
    <div class="sk-head-row">
      <el-button size="small" plain @click="router.push('/ap')">
        <el-icon><ArrowLeft /></el-icon>
        <span style="margin-left: 4px">返回 AP 列表</span>
      </el-button>
      <!-- <div class="sk-head-row__actions">
        <el-tag :type="connectionStatus === 'connected' ? 'success' : 'info'" effect="dark" size="small">
          {{ connectionStatus === 'connected' ? '已连接' : '未连接' }}
        </el-tag>
        <el-button type="primary" size="small" @click="openManageWifi()">连接 AP</el-button>
      </div> -->
    </div>

    <div class="sk-radio-grid">
      <PanelCard v-for="item in channel_bandwidth" :key="item.rid" :title="`射频 ${item.rid} · ${item.type}`">
        <template #actions>
          <span
            class="sk-radio-state"
            :class="item.state === 'Down' ? 'is-down' : item.state === 'Up' ? 'is-up' : ''"
          >
            {{ item.state === 'Down' ? '射频关闭' : item.state === 'Up' ? '射频开启' : item.state }}
          </span>
        </template>

        <div class="sk-radio-row">
          <span class="sk-radio-row__label">信道设置</span>
          <el-select v-model="radioChannelValues[item.rid]" style="width: 180px" size="small">
            <el-option v-for="channelitem in item.channel" :key="channelitem" :label="channelitem" :value="channelitem" />
          </el-select>
          <el-button type="primary" size="small" plain  @click="setChannel(item.rid, radioChannelValues[item.rid])" :loading="SubmitLoading">
            提交
          </el-button>
        </div>

        <div class="sk-radio-row">
          <span class="sk-radio-row__label">频率绑定</span>
          <el-select v-model="radioBandwidthValues[item.rid]" style="width: 180px" size="small">
            <el-option v-for="b in item.bandwidth" :key="b" :label="b" :value="b" />
          </el-select>
          <el-button type="primary" size="small" plain  @click="setBandwidth(item.rid, radioBandwidthValues[item.rid])" :loading="SubmitLoading">
            提交
          </el-button>
        </div>

        <div class="sk-radio-row">
          <span class="sk-radio-row__label">最大功率</span>
          <el-input-number v-model="radioMaxPowerValues[item.rid]" :min="1" :max="20" size="small" style="width: 180px">
            <template #suffix><span>dBm</span></template>
          </el-input-number>
          <el-button type="primary" size="small" plain  @click="setMaxpower(item.rid, radioMaxPowerValues[item.rid])" :loading="SubmitLoading">
            提交
          </el-button>
        </div>
      </PanelCard>
    </div>

    <PanelCard v-if="currentWifiItem" title="SSID 频率绑定" subtitle="为每个 SSID 指定绑定的射频">
      <div class="sk-bind-list">
        <div v-for="item in currentWifiItem" :key="item.wid" class="sk-bind-item">
          <div class="sk-bind-item__ssid">
            <span class="sk-bind-item__name">{{ item.ssid }}</span>
            <span class="sk-bind-item__wid">WID {{ item.wid }}</span>
          </div>
          <el-select size="small" style="width: 300px" multiple v-model="item.radio_bind">
            <el-option v-for="radio in getRadioBindList(item.aid)" :key="radio" :label="radio" :value="radio" />
          </el-select>
        </div>
      </div>

      <div class="sk-bind-footer">
        <el-button type="primary" @click="setRadioManage()" plain :loading="SubmitLoading">确定提交</el-button>
      </div>
    </PanelCard>

    <PanelCard v-else title="SSID 频率绑定">
      <el-empty description="正在加载 WiFi 配置..." />
    </PanelCard>
  </div>
</template>

<style scoped>
.sk-page {
  display: flex;
  flex-direction: column;
  gap: var(--sk-gap);
}

.sk-head-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.sk-head-row__actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.sk-radio-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));
  gap: var(--sk-gap);
}

.sk-radio-state {
  font-size: 12px;
}

.sk-radio-state.is-up {
  color: var(--sk-success);
}

.sk-radio-state.is-down {
  color: var(--sk-danger);
}

.sk-radio-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 9px 0;
  border-bottom: 1px dashed var(--sk-border);
}

.sk-radio-row:last-child {
  border-bottom: none;
}

.sk-radio-row__label {
  width: 66px;
  font-size: 13px;
  color: var(--sk-text-secondary);
  flex-shrink: 0;
}

.sk-bind-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.sk-bind-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 10px 14px;
  border: 1px solid var(--sk-border);
  border-radius: var(--sk-radius-sm);
  background: var(--sk-bg-subtle);
}

.sk-bind-item__ssid {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.sk-bind-item__name {
  font-size: 14px;
  font-weight: 600;
  color: var(--sk-text);
}

.sk-bind-item__wid {
  font-size: 11.5px;
  color: var(--sk-text-muted);
  font-family: Consolas, monospace;
}

.sk-bind-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}
</style>
