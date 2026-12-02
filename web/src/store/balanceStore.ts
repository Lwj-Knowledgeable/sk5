import { defineStore } from 'pinia';
import { ElMessage } from 'element-plus';
import { axiosInstance } from './messageaxios';
import type { BalanceTable } from '@/types';

/**
 * 负载均衡 数据仓库
 */
export const useBalanceStore = defineStore('balance', {
  state: () => ({
    balanceItems: [] as BalanceTable[],
  }),
  actions: {
    async balanceData() {
      const response = await axiosInstance.get('/api/balance_port');
      if (response.data.success) {
        this.balanceItems = response.data.data;
      } else {
        ElMessage.error(response.data.msg);
      }
    },
  },
});
