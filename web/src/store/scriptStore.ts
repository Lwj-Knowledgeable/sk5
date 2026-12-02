import { defineStore } from 'pinia';
import { ElMessage } from 'element-plus';
import { axiosInstance } from './messageaxios';
import type { ScriptTable } from '@/types';

/**
 * 系统脚本 数据仓库
 */
export const useScriptStore = defineStore('script', {
  state: () => ({
    scriptItems: [] as ScriptTable[],
  }),
  actions: {
    async getScript() {
      const response = await axiosInstance.get('/api/getScript');
      if (response.data.success) {
        this.scriptItems = response.data.data;
        console.log('scriptItems:', this.scriptItems);
        ElMessage.success('获取脚本成功');
      } else {
        ElMessage.error(response.data.msg);
      }
    },

    async runScript(id: string, param: any, isparam: boolean = false) {
      const response = await axiosInstance.post('/api/runScript', {
        id: id,
        param: param,
        isparam: isparam,
      });
      if (response.data.success) {
        ElMessage.success('执行脚本成功');
      } else {
        ElMessage.error(response.data.msg);
      }
    },

    async uploadScript(
      file: File,
      opts: { importOnRouter?: boolean; dstName?: string } = {}
    ) {
      const form = new FormData();
      form.append('file', file);
      if (opts.dstName) form.append('dst', opts.dstName);
      if (typeof opts.importOnRouter !== 'undefined') {
        form.append('import', String(!!opts.importOnRouter));
      }
      const res = await axiosInstance.post('/api/upload_script', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data.success) {
        ElMessage.success('已上传并推送到路由器');
      } else {
        ElMessage.error(res.data.msg || '上传/推送失败');
      }
    },
  },
});
