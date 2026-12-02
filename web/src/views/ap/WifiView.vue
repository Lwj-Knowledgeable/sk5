<script setup lang="ts">
/**
 * SSID 配置页
 */
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { ArrowLeft, Check, Lock } from '@element-plus/icons-vue';
import PanelCard from '@/components/dashboard/PanelCard.vue';
import StatCard from '@/components/dashboard/StatCard.vue';
import { useWifiStore } from '@/store/wifiStore';
import { axiosInstance } from '@/store/messageaxios';

const router = useRouter();
const route = useRoute();

const wifiStore = useWifiStore();
const aid = computed(() => Number(route.params.aid));

const wifiItems = computed(() => wifiStore.wifiItems.filter((item) => item.aid === aid.value));
const radioItems = computed(() => wifiStore.radioItems);
const isLoading = computed(() => wifiStore.isLoading);
const isUpdatingWifi = ref<Record<number, boolean>>({});

// ---------- 统计 ----------
const ssidCount = computed(() => wifiItems.value.length);
const hiddenCount = computed(
  () => wifiItems.value.filter((i) => i.ssid_hide === 'Enabled').length
);
const isolationCount = computed(
  () => wifiItems.value.filter((i) => i.user_isolation === 'Enabled').length
);

// ---------- 密码验证 ----------
const verifyPwdType = ref('');
const verifyPwdForm = ref({ password: '' });
const verifyPwdRef = ref<any>(null);
const verifyPwdDialog = ref(false);
const verifyPwdLoading = ref(false);

const verifyPassword = async () => {
  try {
    await verifyPwdRef.value.validate();
  } catch (e) {
    ElMessage.error('请输入管理密码！');
    return;
  }
  verifyPwdLoading.value = true;
  try {
    const res = await axiosInstance.post('/api/verify_pwd', {
      password: verifyPwdForm.value.password,
      menu: 'wifi',
    });
    if (res.data.success) {
      ElMessage.success('密码验证成功！');
      verifyPwdDialog.value = false;
      if (verifyPwdType.value === 'batchadd') {
        batchAddWifiDialog.value = true;
      } else if (verifyPwdType.value === 'delete') {
        batchDelWifiDialog.value = true;
      } else if (verifyPwdType.value === 'addNoVlan') {
        addNoVlanWifiDialog.value = true;
      }
    } else {
      ElMessage.error('密码验证失败！');
    }
  } catch (error) {
    console.error('密码验证失败:', error);
  } finally {
    verifyPwdLoading.value = false;
    verifyPwdForm.value.password = '';
  }
};

// ---------- 射频绑定 ----------
const getRadioBindList = (currentAid: number) => {
  const radioList: string[] = [];
  for (let radio of radioItems.value) {
    if (radio.aid === currentAid) {
      radioList.push(radio.type + '(' + radio.rid + ')');
    }
  }
  return radioList;
};

const radio_bind_default = computed(() => {
  const first = radioItems.value[0];
  return first ? `${first.type}(${first.rid})` : '';
});

// ---------- 单条更新 ----------
const handleWifiUpdate = async (wifiItem: any) => {
  if (wifiItem.is_pwd) {
    const pwd = wifiItem.wifipassword || '';
    if (pwd.length < 8 || pwd.length > 16) {
      ElMessage.error('密码长度需控制在8-16位数，请检查输入！');
      return;
    }
  }
  isUpdatingWifi.value[wifiItem.wid] = true;
  try {
    await wifiStore.resetWifiInfo(wifiItem.aid, wifiItem.wid, undefined, 'update');
  } catch (error) {
    console.error('WiFi更新失败:', error);
  } finally {
    isUpdatingWifi.value[wifiItem.wid] = false;
  }
};

// ---------- 批量添加 ----------
const batchAddWifiDialog = ref(false);
const batchAddWifiForm = ref({ wifiCount: 1, ssidPrefix: 'test', passwordPrefix: 'test' });
const batchDelWifiForm = ref({ wifiCount: 1 });
const batchDelWifiDialog = ref(false);
const addNoVlanWifiDialog = ref(false);
const addNoVlanWifiForm = ref({ ssid: '', password: '' });
const addNoVlanWifiFormRef = ref<any>(null);

const batchWifiList = computed(() => {
  const batchWifiTemp: any[] = [];
  for (let i = 1; i <= batchAddWifiForm.value.wifiCount; i++) {
    batchWifiTemp.push({
      ssid: batchAddWifiForm.value.ssidPrefix + i,
      wifipassword: batchAddWifiForm.value.passwordPrefix,
      status: 'Enabled',
      aid: aid.value,
      wid: i + wifiItems.value.filter((item) => item.aid === aid.value && item.vlan).length,
      radio_bind: [radio_bind_default.value],
      ssid_hide: 'Disabled',
      user_isolation: 'Disabled',
      vlan: true,
    });
  }
  return batchWifiTemp;
});

const openBatchAddWifi = () => {
  if (wifiItems.value.length + batchAddWifiForm.value.wifiCount > 16) {
    ElMessage.error('最多16个wifi！');
    return;
  }
  verifyPwdDialog.value = true;
  verifyPwdType.value = 'batchadd';
};

const batchAddWifi = async () => {
  if (batchWifiList.value.length + wifiItems.value.length > 16) {
    ElMessage.error('最多16个wifi！');
    return;
  }
  for (let item of batchWifiList.value) {
    if (item.wifipassword.length < 8 || item.wifipassword.length > 16) {
      ElMessage.error('密码长度需控制在8-16位数，请检查输入！');
      return;
    }
    const isSameWifi = wifiItems.value.some((wifi) => wifi.ssid === item.ssid && wifi.aid === aid.value);
    if (isSameWifi) {
      ElMessage.error('SSID已存在，请检查输入！');
      return;
    }
  }
  await wifiStore.resetWifiInfo(undefined, undefined, batchWifiList.value, 'add');
  batchAddWifiDialog.value = false;
};

const openBatchDelWifi = () => {
  verifyPwdDialog.value = true;
  verifyPwdType.value = 'delete';
};

const batchDelWifi = async () => {
  if (batchDelWifiForm.value.wifiCount > wifiItems.value.filter((item) => item.aid === aid.value).length) {
    ElMessage.error('要删除的wifi个数不能大于当前wifi个数！');
    return;
  }
  const all = wifiItems.value.filter((item) => item.aid === aid.value);
  const delWifiList = all
    .slice(all.length - batchDelWifiForm.value.wifiCount, all.length)
    .map((item) => item.wid);
  await wifiStore.batchDelWifi(delWifiList, aid.value);
  batchDelWifiDialog.value = false;
};

const addNoVlanWifiRules = ref({
  ssid: [{ required: true, message: '请输入SSID', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 8, max: 16, message: '密码长度需控制在8-16位数', trigger: 'blur' },
  ],
});

const openAddNoVlanWifi = () => {
  if (wifiItems.value.length + 1 > 16) {
    ElMessage.error('最多16个wifi！');
    return;
  }
  verifyPwdDialog.value = true;
  verifyPwdType.value = 'addNoVlan';
};

const addNoVlanWifi = async () => {
  const addNoVlanWifiList = {
    ssid: addNoVlanWifiForm.value.ssid,
    wifipassword: addNoVlanWifiForm.value.password,
    status: 'Enabled',
    aid: aid.value,
    wid: wifiItems.value.filter((item) => item.aid === aid.value && !item.vlan).length + 1 + 200,
    radio_bind: [radio_bind_default.value],
    vlan: false,
    user_isolation: 'Disabled',
    ssid_hide: 'Disabled',
  };
  await wifiStore.resetWifiInfo(undefined, undefined, [addNoVlanWifiList], 'addNoVlan');
  addNoVlanWifiDialog.value = false;
};

// onMounted(async () => {
//   await wifiStore.initializeData();
// });
</script>

<template>
  <div class="sk-page">
    <div class="sk-head-row">
      <el-button size="small" plain @click="router.push('/ap')">
        <el-icon><ArrowLeft /></el-icon>
        <span style="margin-left: 4px">返回 AP 列表</span>
      </el-button>
      <div class="sk-head-row__actions">
        <el-button type="success" size="small" plain @click="openAddNoVlanWifi()">添加SSID</el-button>
        <el-button type="primary" size="small" plain @click="openBatchAddWifi()">批量添加SSID</el-button>
        <el-button type="primary" size="small" plain @click="openBatchDelWifi()">批量删除SSID</el-button>
      </div>
    </div>

    <div class="sk-stats-grid">
      <StatCard label="SSID 数量" :value="ssidCount" unit="个" accent="var(--sk-primary)" />
      <StatCard label="隐藏 SSID" :value="hiddenCount" unit="个" accent="var(--sk-warning)" />
      <StatCard label="二层隔离" :value="isolationCount" unit="个" accent="var(--sk-info)" />
      <StatCard label="射频绑定" :value="getRadioBindList(aid).length" unit="个" accent="var(--sk-purple)" />
    </div>

    <PanelCard :title="`AP${aid} · SSID 配置`" subtitle="每个 SSID 独立配置，可单独保存">
      <div v-loading="isLoading" class="sk-ssid-list">
        <el-empty v-if="!wifiItems.length" description="暂无 SSID 配置" />

        <div v-for="v in wifiItems" :key="v.wid" class="sk-ssid-card">
          <div class="sk-ssid-card__head">
            <div class="sk-ssid-card__title">
              <span class="sk-ssid-card__index">WID {{ v.wid }}</span>
              <el-tag size="small" effect="dark" :type="v.vlan ? 'primary' : 'info'">
                {{ v.vlan ? 'VLAN' : '无VLAN' }}
              </el-tag>
              <el-tag size="small" effect="plain" :type="v.status === 'Enabled' ? 'success' : 'info'">
                {{ v.status }}
              </el-tag>
            </div>
            <el-button
              type="primary"
              size="small"
              :icon="Check"
              :loading="isUpdatingWifi[v.wid]"
              :disabled="isUpdatingWifi[v.wid] || isLoading"
              plain
              @click="handleWifiUpdate(v)"
            >
              {{ isUpdatingWifi[v.wid] ? '更新中...' : '保存' }}
            </el-button>
          </div>

          <el-row class="sk-ssid-card__grid" :gutter="14">
            <el-col :span="6">
              <div class="sk-field">
                <label>SSID 名称</label>
                <el-input v-model="v.ssid" size="small" placeholder="请输入 SSID" />
              </div>
            </el-col>
            <el-col :span="6">
              <div class="sk-field">
                <label>
                  密码
                  <el-switch v-model="v.is_pwd" size="small" style="margin-left: 6px" />
                </label>
                <el-input
                  v-model="v.wifipassword"
                  size="small"
                  placeholder="密码长度设定在8-16位数"
                  :disabled="!v.is_pwd"
                  show-password
                />
              </div>
            </el-col>
            <el-col :span="4">
              <div class="sk-field">
                <label>隐藏 SSID</label>
                <el-radio-group v-model="v.ssid_hide" size="small">
                  <el-radio-button label="隐藏" value="Enabled" />
                  <el-radio-button label="显示" value="Disabled" />
                </el-radio-group>
              </div>
            </el-col>
            <el-col :span="4">
              <div class="sk-field">
                <label>二层隔离</label>
                <el-radio-group v-model="v.user_isolation" size="small">
                  <el-radio-button label="开启" value="Enabled" />
                  <el-radio-button label="关闭" value="Disabled" />
                </el-radio-group>
              </div>
            </el-col>
          </el-row>
        </div>
      </div>
    </PanelCard>

    <!-- 批量添加 -->
    <el-dialog v-model="batchAddWifiDialog" title="批量添加wifi" width="58%">
      <el-form :model="batchAddWifiForm" label-width="130px">
        <el-form-item label="要添加的wifi个数">
          <el-input-number v-model="batchAddWifiForm.wifiCount" :min="1" :max="16" />
          <span class="sk-tip">最多16个wifi</span>
        </el-form-item>
        <el-form-item label="SSID前缀">
          <el-input v-model="batchAddWifiForm.ssidPrefix" placeholder="请输入SSID前缀" style="width: 340px" />
        </el-form-item>
        <el-form-item label="密码前缀">
          <el-input v-model="batchAddWifiForm.passwordPrefix" placeholder="请输入密码前缀" style="width: 340px" />
        </el-form-item>
      </el-form>

      <div class="sk-batch-list">
        <div v-for="(item, index) in batchWifiList" :key="index" class="sk-batch-item">
          <span class="sk-batch-item__name">wifi-{{ index + 1 }}</span>
          <el-descriptions :column="2" border>
            <el-descriptions-item label="SSID">{{ batchAddWifiForm.ssidPrefix }}{{ index + 1 }}</el-descriptions-item>
            <el-descriptions-item label="密码">{{ batchAddWifiForm.passwordPrefix }}</el-descriptions-item>
          </el-descriptions>
        </div>
      </div>

      <template #footer>
        <el-button type="primary" @click="batchAddWifi()" plain :loading="isLoading">确定</el-button>
        <el-button plain @click="batchAddWifiDialog = false">取消</el-button>
      </template>
    </el-dialog>

    <!-- 批量删除 -->
    <el-dialog v-model="batchDelWifiDialog" title="批量删除wifi" width="52%">
      <el-form :model="batchDelWifiForm" label-width="130px">
        <el-form-item label="要删除的wifi个数">
          <el-input-number v-model="batchDelWifiForm.wifiCount" :min="1" :max="20" />
          <span class="sk-tip">最多20个wifi</span>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button plain type="primary" @click="batchDelWifi()" :loading="isLoading">确定</el-button>
        <el-button plain @click="batchDelWifiDialog = false">取消</el-button>
      </template>
    </el-dialog>

    <!-- 添加无VLAN -->
    <el-dialog v-model="addNoVlanWifiDialog" title="添加wifi（无VLAN）" width="52%">
      <el-form
        :model="addNoVlanWifiForm"
        label-width="100px"
        :rules="addNoVlanWifiRules"
        ref="addNoVlanWifiFormRef"
      >
        <el-form-item label="SSID" prop="ssid">
          <el-input v-model="addNoVlanWifiForm.ssid" placeholder="请输入SSID" style="width: 340px" />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input v-model="addNoVlanWifiForm.password" placeholder="请输入密码" style="width: 340px" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button plain type="primary" @click="addNoVlanWifi()" :loading="isLoading">确定</el-button>
        <el-button plain @click="addNoVlanWifiDialog = false">取消</el-button>
      </template>
    </el-dialog>

    <!-- 密码验证 -->
    <el-dialog
      v-model="verifyPwdDialog"
      title="管理权限验证"
      width="400px"
      :close-on-click-modal="false"
      :close-on-press-escape="false"
    >
      <div class="sk-pwd-box">
        <el-icon size="44" color="#0ea5e9" style="margin-bottom: 14px"><Lock /></el-icon>
        <p class="sk-pwd-box__desc">请输入管理密码以访问功能</p>
        <el-form :model="verifyPwdForm" ref="verifyPwdRef" @submit.prevent>
          <el-form-item
            prop="password"
            :rules="[
              { required: true, message: '请输入管理密码', trigger: 'blur' },
              { min: 1, message: '密码不能为空', trigger: 'blur' },
            ]"
          >
            <el-input
              v-model="verifyPwdForm.password"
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
          <el-button plain @click="verifyPwdDialog = false" size="large">取消</el-button>
          <el-button plain type="primary" @click="verifyPassword()" :loading="verifyPwdLoading" size="large">
            {{ verifyPwdLoading ? '验证中...' : '确认' }}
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

.sk-head-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.sk-head-row__actions {
  display: flex;
  gap: 8px;
}

.sk-stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: var(--sk-gap);
}

.sk-ssid-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 140px;
}

.sk-ssid-card {
  border: 1px solid var(--sk-border);
  border-radius: var(--sk-radius);
  background: var(--sk-bg-subtle);
  padding: 14px 16px;
  transition: border-color 0.2s ease;
}

.sk-ssid-card:hover {
  border-color: var(--sk-border-accent);
}

.sk-ssid-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}

.sk-ssid-card__title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.sk-ssid-card__index {
  font-size: 13px;
  font-weight: 700;
  color: var(--sk-text);
  font-family: 'JetBrains Mono', Consolas, monospace;
}

.sk-ssid-card__grid {
  row-gap: 4px;
}

.sk-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.sk-field label {
  font-size: 12.5px;
  color: var(--sk-text-secondary);
}

.sk-batch-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: 46vh;
  overflow-y: auto;
}

.sk-batch-item {
  display: flex;
  align-items: center;
  gap: 12px;
}

.sk-batch-item__name {
  width: 78px;
  text-align: center;
  font-size: 13px;
  font-weight: 700;
  color: var(--sk-primary);
  flex-shrink: 0;
}

.sk-tip {
  margin-left: 10px;
  font-size: 12px;
  color: var(--sk-warning);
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
