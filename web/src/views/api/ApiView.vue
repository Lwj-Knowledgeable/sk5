<script setup lang="ts">
/**
 * API 代理订阅页
 */
import { computed, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { Lock, Plus } from '@element-plus/icons-vue';
import PanelCard from '@/components/dashboard/PanelCard.vue';
import StatCard from '@/components/dashboard/StatCard.vue';
import { useDataStore } from '@/store/dataStore';
import { axiosInstance } from '@/store/messageaxios';

const dataStore = useDataStore();

const apiUrl = ref('');
const pwdDialogVisible = ref(false);
const inputPwd = ref('');
const pwdLoading = ref(false);

const apiProxies = computed(() => dataStore.apiProxies);
const totalCount = computed(() => apiProxies.value.length);

const openPwdDialog = () => {
  if (!apiUrl.value.trim()) {
    ElMessage.warning('请输入API链接');
    return;
  }
  pwdDialogVisible.value = true;
  inputPwd.value = '';
};

const verifyPwd = async () => {
  if (!inputPwd.value) {
    ElMessage.warning('请输入密码');
    return;
  }
  pwdLoading.value = true;
  try {
    // 1. 先将密码发给后端校验
    const res = await axiosInstance.post('/api/verify_pwd', {
      password: inputPwd.value,
      menu: 'api',
    });
    if (res.data && res.data.success) {
      // 2. 校验成功后再发链接
      const api_res = await axiosInstance.post('/api/add_api_url', { url: apiUrl.value });
      if (api_res.data && api_res.data.success) {
        ElMessage.success('添加成功');
        const api_result = api_res.data.msg;
        const api_proxies = api_result.map((item: any) => ({
          address: item.ip || '',
          port: item.port || '',
          pass: item.pass || '',
          user: item.user || '',
          date: item.stoptime || '',
          id: '',
        }));
        dataStore.setproxyApi(api_proxies);
        pwdDialogVisible.value = false;
        apiUrl.value = '';
      } else {
        ElMessage.error(api_res.data.msg);
      }
    } else {
      ElMessage.error(res.data && res.data.msg ? res.data.msg : '密码错误');
    }
  } catch (e) {
    ElMessage.error('请求失败');
  } finally {
    pwdLoading.value = false;
  }
};
</script>

<template>
  <div class="sk-page">
    <div class="sk-stats-grid">
      <StatCard label="订阅线路" :value="totalCount" unit="条" accent="var(--sk-primary)" />
      <StatCard label="状态" value="运行中" accent="var(--sk-success)" />
    </div>

    <PanelCard title="添加 API 订阅" subtitle="输入订阅地址并通过密码验证后导入线路">
      <div class="sk-api-form">
        <el-input v-model="apiUrl" placeholder="请输入API链接" class="sk-api-form__input" />
        <el-button type="primary" plain :icon="Plus" @click="openPwdDialog()">添加</el-button>
      </div>
    </PanelCard>

    <PanelCard title="订阅线路列表">
      <el-table :data="apiProxies" border stripe style="width: 100%">
        <el-table-column prop="id" label="线路" width="80" align="center">
          <template #default="{ row }">
            <span class="sk-mono sk-line-id">{{ row.id ?? '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="address" label="地址" min-width="160">
          <template #default="{ row }">
            <span class="sk-mono">{{ row.address }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="port" label="端口" width="100" align="center" />
        <el-table-column prop="user" label="用户" min-width="130" />
        <el-table-column prop="pass" label="密码" min-width="130">
          <template #default="{ row }">
            <span class="sk-mono">{{ row.pass || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="date" label="日期" min-width="180" />
      </el-table>
    </PanelCard>

    <el-dialog v-model="pwdDialogVisible" title="请输入密码" width="320px" :close-on-click-modal="false">
      <div class="sk-pwd-box">
        <el-icon size="40" color="#0ea5e9" style="margin-bottom: 12px"><Lock /></el-icon>
        <el-input v-model="inputPwd" type="password" placeholder="请输入密码" @keyup.enter="verifyPwd()" />
      </div>
      <template #footer>
        <el-button plain @click="pwdDialogVisible = false">取消</el-button>
        <el-button plain type="primary" @click="verifyPwd()" :loading="pwdLoading">验证</el-button>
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

.sk-api-form {
  display: flex;
  gap: 10px;
  align-items: center;
}

.sk-api-form__input {
  flex: 1;
  max-width: 560px;
}

.sk-line-id {
  color: var(--sk-primary);
  font-weight: 600;
}

.sk-pwd-box {
  text-align: center;
}
</style>
