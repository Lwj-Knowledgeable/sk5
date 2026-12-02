<script setup lang="ts">
/**
 * 负载均衡：外网/内网网口可视化
 */
import { computed, nextTick, onMounted, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Edit, Loading, Refresh, Setting } from '@element-plus/icons-vue';
import PanelCard from '@/components/dashboard/PanelCard.vue';
import StatCard from '@/components/dashboard/StatCard.vue';
import { useBalanceStore } from '@/store/balanceStore';
import { axiosInstance } from '@/store/messageaxios';

const balanceStore = useBalanceStore();

const dialogVisible = ref(false);
const dialogInterface = ref('');
const form = ref({
  interface: '',
  accessType: '',
  ipAddress: '',
  firstDns: '',
  secondDns: '',
  ppoe_user: '',
  ppoe_pd: '',
  gateway: '',
});
const formRef = ref<any>(null);

const formRules = ref({
  accessType: [{ required: true, message: '请选择接入方式', trigger: 'change' }],
  ipAddress: [
    { required: true, message: 'IP地址不为空', trigger: 'blur' },
    {
      type: 'string',
      pattern: /^((2(5[0-5]|[0-4]\d)|1\d{1,2}|\d{1,2})\.){3}(2(5[0-5]|[0-4]\d)|1\d{1,2}|\d{1,2})$/,
      message: 'IP地址格式不正确',
      trigger: 'blur',
    },
  ],
  ppoe_user: [{ required: true, message: 'ppoe账号不为空', trigger: 'blur' }],
  ppoe_pd: [{ required: true, message: 'ppoe密码不为空', trigger: 'blur' }],
  gateway: [
    { required: true, message: '网关不为空', trigger: 'blur' },
    {
      type: 'string',
      pattern: /^((2(5[0-5]|[0-4]\d)|1\d{1,2}|\d{1,2})\.){3}(2(5[0-5]|[0-4]\d)|1\d{1,2}|\d{1,2})$/,
      message: '网关格式不正确',
      trigger: 'blur',
    },
  ],
});

const isLoading = ref(false);
const refreshLoading = ref(false);
const settingLoading = ref(false);
const balanceLoading = ref(false);
const etherSubmitLoading = ref(false);

// 负载均衡调度器状态
const schedulerStatus = ref(false);

const balanceItems = computed(() => balanceStore.balanceItems);
const lanItems = computed(() => balanceItems.value.filter((item) => item.type === 'LAN'));
const wanItems = computed(() => balanceItems.value.filter((item) => item.type === 'WAN'));
const selectedItem = ref<any>(null);

const ACCESS_MSG_FIELD: Record<string, string> = { dhcp: 'dhcp', ip: 'static_ip', ppoe: 'ppoe' };
const ACCESS_VALIDATE_FIELDS: Record<string, string[]> = {
  dhcp: ['accessType'],
  ip: ['accessType', 'ipAddress', 'gateway'],
  ppoe: ['accessType', 'ppoe_user', 'ppoe_pd'],
};

const currentAccessInfo = computed(() => {
  const field = ACCESS_MSG_FIELD[form.value.accessType];
  const info = field && selectedItem.value ? selectedItem.value[field] : null;
  return {
    status: info?.status ?? '',
    msg: info?.msg ?? '',
    success: info?.success ?? null,
    len: info?.len ?? 0,
  };
});

const currentMsgInfo = computed(() => {
  const { msg, success } = currentAccessInfo.value;
  if (!msg) return { text: '', danger: true };
  return { text: msg, danger: success === false };
});

const accessLabel = (item: any) => {
  if (item.balance !== true) return '无';
  if (item.dhcp?.status === 'enabled') return 'DHCP-自动获取';
  if (item.static_ip?.status === 'enabled') return '静态IP-手动设置';
  if (item.ppoe?.status === 'enabled') return 'ADSL-拨号方式';
  return '无';
};

// ---------- 统计 ----------
const onlineCount = computed(() => balanceItems.value.filter((i: any) => i.running === true).length);
const balanceOnCount = computed(() => balanceItems.value.filter((i: any) => i.balance === true).length);

const EtherDisabledChange = async (interfaceName: string, disabled: boolean) => {
  const status = disabled ? 'disable' : 'enable';
  const res = await axiosInstance.post('/api/set_ether_status', {
    interface: interfaceName,
    status: status,
  });
  if (res.data.success) {
    ElMessage.success(res.data.msg);
  } else {
    ElMessage.error(res.data.msg);
  }
  await balanceStore.balanceData();
};

const OpenEtherTypeDialog = async (formel: any, item: any) => {
  if (item.type !== 'WAN') return;
  formel.accessType = '';
  dialogVisible.value = true;
  dialogInterface.value = item.interface;
  selectedItem.value = item;
  formel.interface = item.interface;
  formel.gateway = item.static_ip.gateway;
  formel.ipAddress = item.static_ip.ip;
  formel.ppoe_user = item.ppoe.user;
  formel.ppoe_pd = item.ppoe.pd;
};

const fetchSchedulerStatus = async () => {
  try {
    const res = await axiosInstance.get('/api/balance_scheduler_status');
    if (res.data && res.data.success && res.data.data !== undefined) {
      schedulerStatus.value = !res.data.data;
    } else if (res.data && res.data.status !== undefined) {
      schedulerStatus.value = res.data.status;
    }
  } catch (error) {
    console.error('获取负载均衡调度器状态失败:', error);
    ElMessage.error('获取状态失败');
  }
};

const BalanceScheduler = async () => {
  settingLoading.value = true;
  try {
    const statusValue = schedulerStatus.value ? 0 : 1;
    const res = await axiosInstance.post('/api/balance_scheduler', { status: statusValue });
    if (res.data && res.data.success) {
      schedulerStatus.value = !schedulerStatus.value;
      ElMessage.success('操作成功');
      await fetchSchedulerStatus();
    } else {
      ElMessage.error('操作失败');
    }
  } catch (error) {
    console.error('切换负载均衡调度器状态失败:', error);
    ElMessage.error('操作失败，请重试');
  } finally {
    settingLoading.value = false;
  }
};

const handleBalanceChange = async (item: any) => {
  const action = item.balance ? '开启' : '关闭';
  const interfaceName = item.interface;

  // 滚动到触发元素位置
  await nextTick();
  const switchId = `switch-${interfaceName}`;
  const switchElement = document.getElementById(switchId);
  if (switchElement) {
    const rect = switchElement.getBoundingClientRect();
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    window.scrollTo({ top: rect.top + scrollTop - 100, behavior: 'smooth' });
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  try {
    await ElMessageBox.confirm(`确定要${action}接口 "${interfaceName}" 的负载均衡吗？`, '确认操作', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
      closeOnClickModal: false,
      closeOnPressEscape: false,
      showClose: false,
    });

    const { value: password, action: promptAction } = await ElMessageBox.prompt(
      '请输入管理密码以继续操作',
      '密码验证',
      {
        confirmButtonText: '验证',
        cancelButtonText: '取消',
        inputType: 'password',
        inputPlaceholder: '请输入密码',
        inputValidator: (val: string) => (val ? true : '密码不能为空'),
      }
    ).catch(() => ({ value: null, action: 'cancel' }));

    if (promptAction === 'cancel' || !password) {
      item.balance = !item.balance;
      ElMessage.info('已取消操作');
      return;
    }

    const verifyRes = await axiosInstance.post('/api/verify_pwd', {
      password: password,
      menu: 'balance',
    });
    if (!(verifyRes.data && verifyRes.data.success)) {
      item.balance = !item.balance;
      ElMessage.error(verifyRes.data && verifyRes.data.msg ? verifyRes.data.msg : '密码错误');
      return;
    }

    balanceLoading.value = true;
    const req = await axiosInstance.post('/api/setbalance', {
      interface: item.interface,
      balance: item.balance,
    });
    if (req.data.success) {
      ElMessage.success(req.data.msg);
    } else {
      ElMessage.success(req.data.msg);
    }
  } catch (error) {
    if (error === 'cancel') {
      ElMessage.info('已取消操作');
    } else {
      ElMessage.error('操作失败，请重试');
    }
  }
  await balanceStore.balanceData();
  balanceLoading.value = false;
};

const refreshBalance = async () => {
  refreshLoading.value = true;
  try {
    await balanceStore.balanceData();
  } finally {
    refreshLoading.value = false;
  }
};

const InterfaceSubmit = async (formel: any) => {
  etherSubmitLoading.value = true;
  if (!formRef.value) {
    etherSubmitLoading.value = false;
    return;
  }

  const fields = ACCESS_VALIDATE_FIELDS[formel.accessType] || ['accessType'];
  formRef.value.clearValidate();

  try {
    await formRef.value.validateField(fields);
  } catch (invalidFields: any) {
    const messages = Object.values(invalidFields)
      .flat()
      .map((item: any) => item.message);
    await ElMessageBox.alert(messages.join('<br/>'), '校验未通过', {
      confirmButtonText: '知道了',
      type: 'warning',
      dangerouslyUseHTMLString: true,
    }).catch(() => {});
    etherSubmitLoading.value = false;
    return;
  }

  if (
    selectedItem.value.ppoe.len != 1 ||
    selectedItem.value.static_ip.len != 1 ||
    selectedItem.value.dhcp.len != 1
  ) {
    const mes = [
      selectedItem.value.ppoe.len != 1 ? 'ppoe数量不正确' : null,
      selectedItem.value.static_ip.len != 1 ? 'static_ip数量不正确' : null,
      selectedItem.value.dhcp.len != 1 ? 'dhcp数量不正确' : null,
    ];
    await ElMessageBox.alert(
      selectedItem.value.interface +
        '的' +
        mes.filter((item) => item !== null).join('<br/>') +
        '<br/>请检查winboxs配置 或 修改后重新提交',
      '提示',
      { confirmButtonText: '知道了', type: 'warning', dangerouslyUseHTMLString: true }
    ).catch(() => {});
    etherSubmitLoading.value = false;
    return;
  }

  let sendData: any = {};
  if (formel.accessType == 'ip') {
    sendData = {
      accessType: formel.accessType,
      interface: formel.interface,
      ip: formel.ipAddress,
      gateway: formel.gateway,
      firstDns: formel.firstDns,
      secondDns: formel.secondDns,
    };
  } else if (formel.accessType == 'ppoe') {
    sendData = {
      accessType: formel.accessType,
      interface: formel.interface,
      ppoe_user: formel.ppoe_user,
      ppoe_pd: formel.ppoe_pd,
    };
  } else if (formel.accessType == 'dhcp') {
    sendData = { accessType: formel.accessType, interface: formel.interface };
  }

  const res = await axiosInstance.post('/api/set_ether_type', sendData);
  if (res.data.success) {
    ElMessage.success(res.data.msg);
  } else {
    ElMessage.error(res.data.msg);
  }
  await balanceStore.balanceData();
  etherSubmitLoading.value = false;
  selectedItem.value = balanceItems.value.filter((item) => item.interface == formel.interface)[0];
};

onMounted(async () => {
  isLoading.value = true;
  try {
    await balanceStore.balanceData();
    await fetchSchedulerStatus();
  } catch (error) {
    console.error('获取数据失败:', error);
  } finally {
    isLoading.value = false;
  }
});
</script>

<template>
  <div class="sk-page">
    <div class="sk-stats-grid">
      <StatCard label="网口总数" :value="balanceItems.length" unit="个" accent="var(--sk-primary)" />
      <StatCard label="外网网口" :value="wanItems.length" unit="个" accent="var(--sk-success)" />
      <StatCard label="内网网口" :value="lanItems.length" unit="个" accent="var(--sk-info)" />
      <StatCard label="连通中" :value="onlineCount" unit="个" accent="var(--sk-warning)" />
      <StatCard label="已启用负载均衡" :value="balanceOnCount" unit="个" accent="var(--sk-purple)" />
    </div>

    <PanelCard title="负载均衡调度器" subtitle="控制全局调度程序">
      <template #actions>
        <el-button size="small" type="primary" plain :loading="refreshLoading" @click="refreshBalance()">
          <el-icon><Refresh /></el-icon>
        </el-button>
        <el-button
          size="small"
          :type="schedulerStatus ? 'warning' : 'success'"
          plain
          :icon="Setting"
          :loading="settingLoading"
          @click="BalanceScheduler()"
        >
          {{ schedulerStatus ? '关闭负载均衡' : '开启负载均衡' }}
        </el-button>
      </template>

      <div class="sk-scheduler">
        <div class="sk-scheduler__state" :class="schedulerStatus ? 'is-on' : 'is-off'">
          <span class="sk-scheduler__dot" />
          {{ schedulerStatus ? '调度器运行中' : '调度器已停止' }}
        </div>
        <el-progress
          :percentage="schedulerStatus ? 100 : 0"
          :show-text="false"
          :stroke-width="8"
          :color="schedulerStatus ? 'var(--sk-success)' : 'var(--sk-text-muted)'"
        />
      </div>
    </PanelCard>

    <div v-if="isLoading" class="sk-loading-box">
      <el-icon class="is-loading"><Loading /></el-icon>
      <p>正在加载数据...</p>
    </div>

    <el-empty v-else-if="balanceItems.length === 0" description="暂无数据" />

    <template v-else>
      <PanelCard title="外网网口" :subtitle="`共 ${wanItems.length} 个 WAN 接口`">
        <div class="sk-port-grid">
          <div v-for="item in wanItems" :key="item.id" class="sk-port" :class="{ 'is-up': item.running === true }">
            <div class="sk-port__icon">
              <img :src="item.running === false ? '/portdown.png' : '/portup.png'" alt="port" />
            </div>
            <div class="sk-port__name">{{ item.interface }}</div>
            <el-tag size="small" effect="dark" :type="item.running === true ? 'success' : 'danger'">
              {{ item.running === true ? '连通' : '离线' }}
            </el-tag>
            <div class="sk-port__row">
              <span>类型</span><b>{{ item.type }}</b>
            </div>
            <div class="sk-port__row">
              <span>接入方式</span><b>{{ accessLabel(item) }}</b>
            </div>
            <div class="sk-port__row">
              <span>负载均衡</span>
              <el-switch
                :id="`switch-${item.interface}`"
                v-model="item.balance"
                style="--el-switch-on-color: #13ce66; --el-switch-off-color: #ff4949"
                @change="handleBalanceChange(item)"
                active-text="开"
                inactive-text="关"
                inline-prompt
                :loading="balanceLoading"
              />
            </div>
            <el-button
              plain
              v-if="item.balance === true"
              type="primary"
              size="small"
              link
              :icon="Edit"
              @click="OpenEtherTypeDialog(form, item)"
            >
              编辑接入方式
            </el-button>
          </div>
        </div>
      </PanelCard>

      <PanelCard title="内网网口" :subtitle="`共 ${lanItems.length} 个 LAN 接口`">
        <div class="sk-port-grid">
          <div v-for="item in lanItems" :key="item.id" class="sk-port" :class="{ 'is-up': item.running === true }">
            <div class="sk-port__icon">
              <img :src="item.running === false ? '/portdown.png' : '/portup.png'" alt="port" />
            </div>
            <div class="sk-port__name">{{ item.interface }}</div>
            <el-tag size="small" effect="dark" :type="item.running === true ? 'success' : 'danger'">
              {{ item.running === true ? '连通' : '离线' }}
            </el-tag>
            <div class="sk-port__row">
              <span>类型</span><b>{{ item.type }}</b>
            </div>
            <div class="sk-port__row">
              <span>接入方式</span><b>{{ accessLabel(item) }}</b>
            </div>
            <div class="sk-port__row">
              <span>负载均衡</span>
              <el-switch
                :id="`switch-${item.interface}`"
                v-model="item.balance"
                style="--el-switch-on-color: #13ce66; --el-switch-off-color: #ff4949"
                @change="handleBalanceChange(item)"
                active-text="开"
                inactive-text="关"
                inline-prompt
                :loading="balanceLoading"
              />
            </div>
          </div>
        </div>
      </PanelCard>
    </template>

    <!-- 接入方式配置 -->
    <el-dialog v-model="dialogVisible" width="56%">
      <el-tag type="warning" size="large" effect="dark">当前配置端口：{{ dialogInterface }}</el-tag>
      <el-form :model="form" label-width="120px" :rules="formRules" ref="formRef" style="margin: 26px 30px 20px 0">
        <el-form-item label="接入方式" prop="accessType">
          <el-select v-model="form.accessType" placeholder="请选择接入方式" style="width: 300px">
            <el-option label="DHCP(动态获取)" value="dhcp" />
            <el-option label="静态IP-手动设置" value="ip" />
            <el-option label="ADSL-拨号方式" value="ppoe" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <span :class="currentAccessInfo.status === 'enabled' ? 'is-ok' : 'is-bad'">
            {{ currentAccessInfo.status === 'enabled' ? '已连接' : '已断开' }}
          </span>
        </el-form-item>
        <el-form-item label="提示">
          <span :class="currentMsgInfo.danger ? 'is-bad' : 'is-ok'">{{ currentMsgInfo.text }}</span>
        </el-form-item>
        <el-form-item label="数量">
          <span class="is-info">{{ form.accessType }} 数量：{{ currentAccessInfo.len }}</span>
        </el-form-item>

        <template v-if="form.accessType == 'ip'">
          <el-form-item label="IP地址" prop="ipAddress">
            <el-input v-model="form.ipAddress" placeholder="请输入IP地址,例如：192.168.1.100" style="width: 300px" />
          </el-form-item>
          <el-form-item label="网关" prop="gateway">
            <el-input v-model="form.gateway" placeholder="请输入网关" style="width: 300px" />
          </el-form-item>
          <el-form-item label="首选DNS" prop="firstDns">
            <el-input v-model="form.firstDns" placeholder="请输入首选DNS" style="width: 300px" />
          </el-form-item>
          <el-form-item label="备选DNS" prop="secondDns">
            <el-input v-model="form.secondDns" placeholder="请输入备选DNS" style="width: 300px" />
          </el-form-item>
        </template>

        <template v-if="form.accessType == 'ppoe'">
          <el-form-item label="ppoe账号" prop="ppoe_user">
            <el-input v-model="form.ppoe_user" placeholder="请输入ppoe账号" style="width: 300px" />
          </el-form-item>
          <el-form-item label="ppoe密码" prop="ppoe_pd">
            <el-input v-model="form.ppoe_pd" placeholder="请输入ppoe密码" style="width: 300px" />
          </el-form-item>
        </template>
      </el-form>
      <template #footer>
        <el-button plain type="primary" @click="InterfaceSubmit(form)" :loading="etherSubmitLoading">确定</el-button>
        <el-button plain @click="dialogVisible = false" :loading="etherSubmitLoading">取消</el-button>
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

.sk-scheduler {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.sk-scheduler__state {
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 14px;
  font-weight: 600;
}

.sk-scheduler__dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
}

.sk-scheduler__state.is-on {
  color: var(--sk-success);
}

.sk-scheduler__state.is-on .sk-scheduler__dot {
  background: var(--sk-success);
  box-shadow: 0 0 10px var(--sk-success);
  animation: sk-pulse 2s infinite;
}

.sk-scheduler__state.is-off {
  color: var(--sk-text-muted);
}

.sk-scheduler__state.is-off .sk-scheduler__dot {
  background: var(--sk-text-muted);
}

@keyframes sk-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.35;
  }
}

.sk-port-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 14px;
}

.sk-port {
  border: 1px solid var(--sk-border);
  border-radius: var(--sk-radius);
  background: var(--sk-bg-subtle);
  padding: 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  transition: all 0.22s ease;
}

.sk-port:hover {
  border-color: var(--sk-border-accent);
  transform: translateY(-2px);
  box-shadow: var(--sk-shadow-glow);
}

.sk-port.is-up {
  background: rgba(16, 185, 129, 0.06);
  border-color: rgba(16, 185, 129, 0.3);
}

.sk-port__icon {
  width: 54px;
  height: 54px;
  border-radius: 14px;
  background: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: var(--sk-shadow);
}

.sk-port__icon img {
  width: 34px;
  height: 34px;
  object-fit: contain;
}

.sk-port__name {
  font-size: 15px;
  font-weight: 700;
  color: var(--sk-text);
  font-family: Consolas, monospace;
}

.sk-port__row {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12.5px;
  color: var(--sk-text-muted);
  border-top: 1px dashed var(--sk-border);
  padding-top: 6px;
}

.sk-port__row b {
  color: var(--sk-text-regular);
  font-weight: 500;
}

.sk-loading-box {
  text-align: center;
  padding: 60px 0;
  color: var(--sk-primary);
}

.is-ok {
  color: var(--sk-success);
  font-weight: 600;
}

.is-bad {
  color: var(--sk-danger);
  font-weight: 600;
}

.is-info {
  color: var(--sk-info);
  font-weight: 600;
}
</style>
