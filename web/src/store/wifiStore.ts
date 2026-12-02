import { defineStore } from 'pinia';
import { ElMessage } from 'element-plus';
import { axiosInstance } from './messageaxios';
import type { ApTable, RadioTable, WifiTable } from '@/types';

/**
 * AP / WiFi / 射频 数据仓库
 */
export const useWifiStore = defineStore('wifi', {
  state: () => ({
    wifiItems: [] as WifiTable[],
    radioItems: [] as RadioTable[],
    // 保存原始数据用于对比
    originalWifiItems: [] as WifiTable[],
    originalRadioItems: [] as RadioTable[],
    isLoading: false,
    apItems: [] as ApTable[],
    // 添加数据加载状态标记
    dataLoaded: false,
    lastLoadTime: 0,
  }),
  actions: {
    async apinfoData(forceRefresh = false) {
      // 如果数据已加载且不是强制刷新，则跳过
      if (this.dataLoaded && !forceRefresh) {
        return;
      }
      try {
        const response = await axiosInstance.get('/api/getAPInfo');
        if (response.data.success) {
          this.wifiItems = response.data.wifidata;
          // 保存原始数据的深拷贝
          this.originalWifiItems = JSON.parse(JSON.stringify(response.data.wifidata));
          this.radioItems = response.data.radiodata;
          // 保存原始数据的深拷贝
          this.originalRadioItems = JSON.parse(JSON.stringify(response.data.radiodata));
          this.radioItems.forEach((item) => {
            if (!this.apItems.find((ap) => ap.aid === item.aid)) {
            this.apItems.push({ aid: item.aid, status: '离线' });
            ;}
          });
          this.refreshWifiStatus()
        }
      } catch (error) {
        console.error('获取 WiFi 信息失败:', error);
        ElMessage.error('获取 WiFi 信息失败');
      }
    },

    async radiodata(forceRefresh = false) {
      // 如果数据已加载且不是强制刷新，则跳过
      if (this.dataLoaded && !forceRefresh) {
        return;
      }
      try {
        const response = await axiosInstance.get('/api/getRadio');
        if (response.data.success) {
          const data = response.data.data;
          this.radioItems = data;
          // 保存原始数据的深拷贝
          this.originalRadioItems = JSON.parse(JSON.stringify(response.data.data));
          // this.radioItems.forEach((item) => {
          //   this.apItems.push({ aid: item.aid, status: '离线' });
          //   this.refreshWifiStatus(item.aid);
          // });
        }
      } catch (error) {
        console.error('获取射频信息失败:', error);
        ElMessage.error('获取射频信息失败');
      }
    },

    /**
     * 初始化数据方法
     */
    async initializeData(forceRefresh = false) {
      if (this.dataLoaded && !forceRefresh) {
        return;
      }
      this.isLoading = true;
      try {
        console.log('开始加载数据...');

        // 并行请求数据（更快）
        await this.apinfoData(forceRefresh);
        this.dataLoaded = true;
        this.lastLoadTime = Date.now();
        console.log('数据加载完成:');
        console.log('radiodata:', this.radioItems);
        console.log('wifidata:', this.wifiItems);
        console.log('apdata:', this.apItems);
      } catch (error) {
        console.error('数据加载失败:', error);
      } finally {
        this.isLoading = false;
      }
    },

    /**
     * 重置数据加载状态（当需要重新加载时调用）
     */
    resetDataLoaded() {
      this.dataLoaded = false;
      this.lastLoadTime = 0;
    },

    /**
     * 检查 WiFi 数据是否发生变化
     */
    hasWifiChanges(): boolean {
      return JSON.stringify(this.wifiItems) !== JSON.stringify(this.originalWifiItems);
    },

    hasRadioChanges(): boolean {
      return JSON.stringify(this.radioItems) !== JSON.stringify(this.originalRadioItems);
    },

    /**
     * 获取变化的 WiFi 数据
     */
    getChangedWifiItems(aid?: number, wid?: number): Partial<WifiTable> | null {
      const currentItem = this.wifiItems.find((item) => item.aid === aid && item.wid === wid);
      const originalItem = this.originalWifiItems.find((item) => item.aid === aid && item.wid === wid);

      if (!currentItem) return null;

      if (!originalItem) {
        // 新增的项目，全部字段返回
        return { ...currentItem };
      }

      // 逐字段比较，只提取变化的字段
      const wifichange: Partial<WifiTable> = {
        aid: currentItem.aid,
        wid: currentItem.wid,
      };
      let hasChanges = false;

      if (currentItem.ssid !== originalItem.ssid) {
        wifichange.ssid = currentItem.ssid;
        hasChanges = true;
      }
      if (currentItem.wifipassword !== originalItem.wifipassword) {
        wifichange.wifipassword = currentItem.wifipassword;
        hasChanges = true;
      }
      if (currentItem.ssid_hide !== originalItem.ssid_hide) {
        wifichange.ssid_hide = currentItem.ssid_hide;
        hasChanges = true;
      }
      if (currentItem.user_isolation !== originalItem.user_isolation) {
        wifichange.user_isolation = currentItem.user_isolation;
        hasChanges = true;
      }
      if (currentItem.status !== originalItem.status) {
        wifichange.status = currentItem.status;
        hasChanges = true;
      }
      if (JSON.stringify(currentItem.radio_bind) !== JSON.stringify(originalItem.radio_bind)) {
        wifichange.radio_bind = currentItem.radio_bind;
        hasChanges = true;
      }

      console.log('检查变化:', {
        'currentItem:': currentItem,
        'originalItem:': originalItem,
        'hasChanges:': hasChanges,
        'wifichange:': wifichange,
      });

      return hasChanges ? wifichange : null;
    },

    /**
     * 重置 WiFi 信息到原始状态
     */
    resetWifiToOriginal() {
      this.wifiItems = JSON.parse(JSON.stringify(this.originalWifiItems));
      this.radioItems = JSON.parse(JSON.stringify(this.originalRadioItems));
    },

    /**
     * 过滤变化的数据并发送到API
     */
    async resetWifiInfo(
      aid: number | undefined,
      wid: number | undefined,
      wifi_data: WifiTable[] | undefined,
      action: string
    ) {
      try {
        console.log('resetWifiInfo:', aid, wid, wifi_data, action);
        this.isLoading = true;
        if (wifi_data && wifi_data.length > 0) {
          console.log('批量设置WiFi信息:', wifi_data);
          const response = await axiosInstance.post('/api/setAP', {
            wifi_data: wifi_data,
            action: action,
          });
          if (response.data.success) {
            ElMessage.success('WiFi设置更新成功');
            this.wifiItems.push(...wifi_data);
            this.originalWifiItems = JSON.parse(JSON.stringify(this.wifiItems));
          } else {
            ElMessage.error(response.data.message || '更新失败');
          }
        } else {
          const changed = this.getChangedWifiItems(aid, wid);
          // 检查是否有变化
          if (!changed) {
            ElMessage.info('没有检测到数据变化');
            return;
          }
          console.log('单个WiFi项变化:', changed);
          const response = await axiosInstance.post('/api/setAP', {
            wifi_data: [changed],
            action: action,
          });
          if (response.data.success) {
            // 更新 wifiItems 中对应项的变化字段，保持其他字段不变
            const wifiIndex = this.wifiItems.findIndex(
              (item) => item.aid === aid && item.wid === wid
            );
            if (wifiIndex !== -1) {
              Object.assign(this.wifiItems[wifiIndex], changed);
            }
            this.originalWifiItems = JSON.parse(JSON.stringify(this.wifiItems));
            ElMessage.success('WiFi设置更新成功');
          } else {
            ElMessage.error(response.data.message || '更新失败');
          }
        }
      } catch (error) {
        console.error('更新WiFi信息失败:', error);
        ElMessage.error('更新失败，请重试');
      } finally {
        this.isLoading = false;
      }
    },

    async refreshWifiStatus() {
      this.apItems.forEach(async (item) => {
      const response = await axiosInstance.post('/api/getAPstatus', { aid: item.aid });
      if (response.data.success) {
        item.status = response.data.msg;}else{
          ElMessage.error('更新失败');
        }
    })
      ElMessage.success('更新成功')
    },

    async batchDelWifi(wifi_list: number[], aid: number) {
      this.isLoading = true;
      const response = await axiosInstance.post('/api/delwifi', {
        wifi_list: wifi_list,
        aid: aid,
      });
      if (response.data.success) {
        this.wifiItems = this.wifiItems.filter(
          (item) => !wifi_list.includes(item.wid as number) && item.aid == aid
        );
        console.log('this.wifiItems:', this.wifiItems);
        this.originalWifiItems = JSON.parse(JSON.stringify(this.wifiItems));
        ElMessage.success('删除成功');
      } else {
        if (response.data.exit_wifi) {
          this.wifiItems = this.wifiItems.filter(
            (item) => response.data.exit_wifi.includes(item.wid) && item.aid == aid
          );
          this.originalWifiItems = JSON.parse(JSON.stringify(this.wifiItems));
        }
        ElMessage.error(response.data.msg);
      }
      this.isLoading = false;
    },
  },
});
