<script setup lang="ts">
/**
 * AP 管理：扫描 AP、查看在线状态与射频信息
 */
import { computed, ref,onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import { Lock, Refresh, Search, User } from '@element-plus/icons-vue';
import { useRouter } from 'vue-router';
import PanelCard from '@/components/dashboard/PanelCard.vue';
import StatCard from '@/components/dashboard/StatCard.vue';
import { useWifiStore } from '@/store/wifiStore';
import { axiosInstance } from '@/store/messageaxios';
const router = useRouter();
const wifiStore = useWifiStore();
const apdata = computed(() => wifiStore.apItems);
const isLoading = computed(() => wifiStore.isLoading);

// 计算属性：处理 radiodata 的 aid 并形成列表
const processedRadioData = computed(() => {
  const radiodata = wifiStore.radioItems;
  if (!radiodata || radiodata.length === 0) return [];

  const groupedByAid: Record<number, { aid: number; radioInfo: any[] }> = {};
  radiodata.forEach((radio) => {
    if (radio && radio.aid) {
      if (!groupedByAid[radio.aid]) {
        groupedByAid[radio.aid] = { aid: radio.aid, radioInfo: [] };
      }
      groupedByAid[radio.aid].radioInfo.push({
        type: radio.type || '未知',
        channel: radio.channel || '未知',
        state: radio.state || '未知',
        channel_bandwidth: radio.channel_bandwidth || '未知',
      });
    }
  });
  console.log(groupedByAid);
  return Object.values(groupedByAid);
});

const totalAp = computed(() => processedRadioData.value.length);
const onlineAp = computed(
  () => apdata.value.filter((i: any) => i.status === '在线').length
);
const offlineAp = computed(() => totalAp.value - onlineAp.value);

const statusOf = (aid: number) => apdata.value.find((item) => item.aid === aid)?.status || '未知';

// ---------- 密码验证 ----------
const passwordDialogVisible = ref(false);
const passwordVerifying = ref(false);
const currentAid = ref<number | null>(null);
const passwordForm = ref({ password: '' });
const passwordFormRef = ref<any>(null);

const passwordRules = {
  password: [
    { required: true, message: '请输入管理密码', trigger: 'blur' },
    { min: 1, message: '密码不能为空', trigger: 'blur' },
  ],
};

const showPasswordDialog = (aid: number) => {
  currentAid.value = aid;
  passwordForm.value.password = '';
  passwordDialogVisible.value = true;
  if (passwordFormRef.value) {
    passwordFormRef.value.clearValidate();
  }
};

const cancelPasswordDialog = () => {
  passwordDialogVisible.value = false;
  passwordForm.value.password = '';
  currentAid.value = null;
  passwordVerifying.value = false;
};

const verifyPassword = async () => {
  if (!passwordFormRef.value) return;
  try {
    await passwordFormRef.value.validate();
    passwordVerifying.value = true;

    const response = await axiosInstance.post('/api/verify_pwd', {
      password: passwordForm.value.password,
      menu: 'sk5',
    });

    if (response.data.success) {
      ElMessage.success('密码验证成功！');
      passwordDialogVisible.value = false;
      manageWifi(currentAid.value);
    } else {
      ElMessage.error('密码错误，请重新输入！');
    }
  } catch (error: any) {
    console.error('密码验证失败:', error);
    if (error?.response?.data && !error.response.data.success) {
      ElMessage.error('密码错误，请重新输入！');
    } else {
      ElMessage.error('验证失败，请重试！');
    }
  } finally {
    passwordVerifying.value = false;
  }
};

// ---------- 导航 ----------
const editWifi = (aid: number) => {
  router.push({ name: 'WifiTag', params: { aid: aid } });
};

const manageWifi = (aid: number | null) => {
  if (!aid) {
    console.error('AID为空，无法跳转');
    ElMessage.error('AP ID为空，无法跳转到管理页面');
    return;
  }
  try {
    router.push({ name: 'ApManage', params: { aid: aid } });
  } catch (error: any) {
    console.error('路由跳转失败:', error);
    ElMessage.error('跳转到管理页面失败: ' + error.message);
  }
};

const startScanAp = async () => {
  try {
    await wifiStore.initializeData(true);
    ElMessage.success('扫描AP成功');
  } catch (error) {
    console.error('扫描AP失败:', error);
  }
};

</script>

<template>
  <div class="sk-page">
    <div class="sk-stats-grid">
      <StatCard label="AP 总数" :value="totalAp" unit="台" accent="var(--sk-primary)" />
      <StatCard label="在线" :value="onlineAp" unit="台" accent="var(--sk-success)" />
      <StatCard label="离线" :value="offlineAp" unit="台" accent="var(--sk-danger)" />
      <StatCard
        label="在线率"
        :value="totalAp ? Math.round((onlineAp / totalAp) * 100) : 0"
        unit="%"
        accent="var(--sk-info)"
      />
    </div>

    <PanelCard title="AP 列表" subtitle="扫描并管理局域网内的无线 AP">
      <template #actions>
        <el-button size="small" type="primary" plain @click="startScanAp()">
          <el-icon><Refresh/></el-icon>
          <span style="margin-left: 4px">刷新AP列表</span>
        </el-button>
        <!-- <el-tooltip content="在添加新的AP时使用，扫描在线的 AP并且获取AP的详细信息" placement="left-end"> -->
        <el-button type="primary" size="small" plain :loading="isLoading" @click="startScanAp()">
          <el-icon><Search /></el-icon>
          <span style="margin-left: 4px">开始扫描在线AP</span>
        </el-button>
        <!-- </el-tooltip> -->
      </template>

      <div v-loading="isLoading" class="sk-ap-list">
        <el-empty v-if="!processedRadioData.length" description="暂无 AP 数据，点击右上角开始扫描" />

        <div
          v-for="row in processedRadioData"
          :key="row.aid"
          class="sk-ap-card"
          :class="{ 'is-offline': statusOf(row.aid) === '离线' }"
        >
          <div class="sk-ap-card__head">
            <div class="sk-ap-card__icon">
              <img src="/wifi.png" alt="wifi" />
              <span class="sk-ap-card__badge" :class="statusOf(row.aid) === '在线' ? 'is-ok' : 'is-bad'" />
            </div>
            <div class="sk-ap-card__title">
              <div class="sk-ap-card__name">AP{{ row.aid }}</div>
              <el-tag :type="statusOf(row.aid) === '在线' ? 'success' : 'danger'" effect="dark" size="small">
                {{ statusOf(row.aid) }}
              </el-tag>
            </div>
            <div class="sk-ap-card__actions">
              <el-button size="small" type="primary" plain @click="editWifi(row.aid)">编辑</el-button>
              <el-button size="small" type="warning" plain circle :icon="User" @click="showPasswordDialog(row.aid)" />
            </div>
          </div>

          <div class="sk-ap-card__radios">
            <div v-for="radio in row.radioInfo" :key="radio.type" class="sk-radio-chip">
              <div class="sk-radio-chip__head">
                <span class="sk-radio-chip__type">{{ radio.type }}</span>
                <span class="sk-radio-chip__state" :class="radio.state === 'Up' ? 'is-up' : 'is-down'">
                  {{ radio.state === 'Up' ? '运行' : '停止' }}
                </span>
              </div>
              <div class="sk-radio-chip__row">
                <span>信道</span><b class="sk-mono">{{ radio.channel }}</b>
              </div>
              <div class="sk-radio-chip__row">
                <span>频宽</span><b class="sk-mono">{{ radio.channel_bandwidth }}</b>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PanelCard>

    <!-- 密码验证对话框 -->
    <el-dialog
      v-model="passwordDialogVisible"
      title="管理权限验证"
      width="400px"
      :close-on-click-modal="false"
      :close-on-press-escape="false"
    >
      <div class="sk-pwd-box">
        <el-icon size="44" color="#0ea5e9" style="margin-bottom: 14px"><Lock /></el-icon>
        <p class="sk-pwd-box__desc">请输入管理密码以访问 AP 管理功能</p>
        <el-form :model="passwordForm" :rules="passwordRules" ref="passwordFormRef" @submit.prevent>
          <el-form-item prop="password">
            <el-input
              v-model="passwordForm.password"
              type="password"
              placeholder="请输入管理密码"
              show-password
              size="large"
              @keyup.enter.prevent="verifyPassword()"
            >
              <template #prefix><el-icon><Lock /></el-icon></template>
            </el-input>
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <div class="sk-dialog-footer-center">
          <el-button plain @click="cancelPasswordDialog()" size="large">取消</el-button>
          <el-button plain type="primary" @click="verifyPassword()" :loading="passwordVerifying" size="large">
            {{ passwordVerifying ? '验证中...' : '确认' }}
          </el-button>
        </div>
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

.sk-ap-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
  gap: 14px;
  min-height: 120px;
}

.sk-ap-card {
  border: 1px solid var(--sk-border);
  border-radius: var(--sk-radius);
  background: var(--sk-bg-subtle);
  padding: 14px 16px;
  transition: all 0.22s ease;
}

.sk-ap-card:hover {
  border-color: var(--sk-border-accent);
  box-shadow: var(--sk-shadow-glow);
  transform: translateY(-2px);
}

.sk-ap-card.is-offline {
  opacity: 0.72;
}

.sk-ap-card__head {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.sk-ap-card__icon {
  position: relative;
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: rgba(14, 165, 233, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.sk-ap-card__icon img {
  width: 24px;
  height: 24px;
  object-fit: contain;
}

.sk-ap-card__badge {
  position: absolute;
  right: -2px;
  bottom: -2px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 2px solid var(--sk-bg-panel-solid);
}

.sk-ap-card__badge.is-ok {
  background: var(--sk-success);
  box-shadow: 0 0 8px var(--sk-success);
}

.sk-ap-card__badge.is-bad {
  background: var(--sk-danger);
  box-shadow: 0 0 8px var(--sk-danger);
}

.sk-ap-card__title {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
}

.sk-ap-card__name {
  font-size: 16px;
  font-weight: 700;
  color: var(--sk-text);
}

.sk-ap-card__actions {
  display: flex;
  gap: 6px;
}

.sk-ap-card__radios {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 8px;
}

.sk-radio-chip {
  border: 1px solid var(--sk-border);
  border-radius: 10px;
  padding: 8px 10px;
  background: var(--sk-bg-subtle);
}

.sk-radio-chip__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.sk-radio-chip__type {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--sk-primary);
}

.sk-radio-chip__state {
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 4px;
}

.sk-radio-chip__state.is-up {
  color: #047857;
  background: rgba(16, 185, 129, 0.12);
}

.sk-radio-chip__state.is-down {
  color: #b91c1c;
  background: rgba(239, 68, 68, 0.12);
}

.sk-radio-chip__row {
  display: flex;
  justify-content: space-between;
  font-size: 11.5px;
  color: var(--sk-text-muted);
  line-height: 1.7;
}

.sk-radio-chip__row b {
  color: var(--sk-text-regular);
  font-weight: 500;
}

.sk-pwd-box {
  text-align: center;
}

.sk-pwd-box__desc {
  margin-bottom: 18px;
  color: var(--sk-text-secondary);
  font-size: 13px;
}

.sk-dialog-footer-center {
  display: flex;
  justify-content: center;
  gap: 12px;
}
</style>
