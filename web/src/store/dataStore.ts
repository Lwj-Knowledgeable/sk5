import { defineStore } from 'pinia';
import { ElMessage } from 'element-plus';
import { axiosInstance } from './messageaxios';
import type { ApiTable, TableRow } from '@/types';

/**
 * SK5 线路数据仓库
 */
export const useDataStore = defineStore('data', {
  state: () => ({
    items: [] as TableRow[],
    isUpdating: false, // 用于控制上传中状态（页面可根据此状态添加灰色遮罩及禁用保存按钮）
    isHmpb: false,
    apiProxies: [] as ApiTable[],
  }),
  actions: {
    async fetchData() {
      const { data } = await axiosInstance.get('/api/data');
      this.items = data;
    },
    async update() {
      // 开始更新时，设置 isUpdating 为 true，页面上可显示灰色遮罩和禁用保存按钮
      this.isUpdating = true;
      try {
        // 将当前数据发送到后端进行更新
        console.log('dataStore更新', this.items);
        await axiosInstance.post('/api/update', { items: this.items });
        // 更新成功，提示保存成功
        ElMessage.success('保存成功');
      } catch (error) {
        console.error('更新数据失败：', error);
        ElMessage.error('保存失败，请重试');
        throw error;
      } finally {
        // 不论成功或失败，都将 isUpdating 重置为 false
        this.isUpdating = false;
      }
    },
    async city_delay(ipdata: TableRow[]) {
      this.isUpdating = true;
      try {
        this.items = ipdata;
      } catch (error) {
        console.error('更新数据失败：', error);
        throw error;
      } finally {
        this.isUpdating = false;
      }
    },
    /**
     * 更新本地数据函数
     */
    updateLocalData(list: { id: number; [key: string]: any }[]) {
      list.forEach((updateItem) => {
        const index = this.items.findIndex((item) => item.id === updateItem.id);
        if (index !== -1) {
          // 更新数据，只更新有值的字段
          this.items[index] = { ...this.items[index], ...updateItem };
        }
      });
    },
    setproxyApi(list: ApiTable[]) {
      this.apiProxies = list;
    },
  },
});
