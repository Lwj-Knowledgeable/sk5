import { defineStore } from 'pinia';
import { ElMessage } from 'element-plus';
import { axiosInstance } from './messageaxios';
import type { L2TPTable } from '@/types';

/**
 * L2TP 数据仓库
 */
export const L2TPStore = defineStore('l2tp', {
  state: () => ({
    l2tpItems: [] as L2TPTable[],
  }),
  actions: {
    async getL2TP() {
      const response = await axiosInstance.get('/api/l2tp');
      if (response.data.success) {
        this.l2tpItems = response.data.data;
      } else {
        ElMessage.error(response.data.msg);
      }
    },

    async setL2TP(editL2tp: L2TPTable[]) {
      const response = await axiosInstance.post('/api/set_l2tp', editL2tp);
      return response.data;
    },

    async setL2TPStatus(row: L2TPTable) {
      const response = await axiosInstance.post('/api/set_l2tp_status', row);
      if (response.data.success) {
        this.l2tpItems.forEach((item) => {
          if (item.id === row.id) {
            item.status = !item.status;
          }
        });
        ElMessage.success('设置成功');
      } else {
        ElMessage.error(response.data.msg);
      }
    },
  },
});
