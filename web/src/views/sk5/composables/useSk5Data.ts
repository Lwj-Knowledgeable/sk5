/**
 * SK5 线路页业务逻辑
 * 保持与原 DataTable.vue 完全一致的接口行为，仅做结构化拆分。
 */
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import jsonp from 'jsonp';
import { useDataStore } from '@/store/dataStore';
import { axiosInstance } from '@/store/messageaxios';
import { parseIdInput } from '@/utils/format';
import { readApiData, readOriginalData, writeApiData, writeOriginalData } from '@/utils/storage';

export function useSk5Data() {
  const dataStore = useDataStore();

  // ---------- 基础状态 ----------
  const apivalue = ref('socks5');
  const apiEnabled = ref(false);
  const editingMode = ref(false);

  const currentPage = ref(1);
  const pageSize = ref(100);
  const pageSizes = [50, 100, 1000];
  const editdata = ref<any[]>(dataStore.items);

  // ---------- 表格选择 ----------
  const tableRef = ref<any>(null);
  const selectedRows = ref<number[]>([]);
  const manualInputIds = ref('');
  /** 表格勾选的 ID（当前页 + reserve-selection 保留的跨页） */
  const tableSelectedIds = ref<number[]>([]);
  /** 通过手动输入框添加的 ID（可能不在当前页） */
  const manualSelectedIds = ref<number[]>([]);

  const editAllIds = computed(() => dataStore.items.map((item) => item.id));

  const paginatedData = computed(() => {
    const start = (currentPage.value - 1) * pageSize.value;
    const end = start + pageSize.value;
    return dataStore.items.slice(start, end);
  });

  const apiProxies = computed(() => dataStore.apiProxies);

  const getApiProxyInfo = (row: any) => {
    const proxy = apiProxies.value.find((p) => p.id === row.id);
    if (!proxy) return null;
    return `地址: ${proxy.address}  端口: ${proxy.port}  用户: ${proxy.user}  密码: ${proxy.pass}  日期: ${proxy.date}`;
  };

  // ---------- 地区检测 ----------
  const locationLoading = ref(false);
  const locationClick = async () => {
    try {
      locationLoading.value = true;
      const postdata = getAddress(dataStore.items);
      console.log('地区检测', postdata);
      const req = await axiosInstance.post('/api/location', postdata);
      console.log('地区检测', req.data);
      if (req.data.success) {
        dataStore.updateLocalData(req.data.data);
        ElMessage.success('地区检测成功');
      } else {
        ElMessage.error('地区检测失败');
      }
    } catch (error) {
      console.log('地区检测出错', error);
    } finally {
      locationLoading.value = false;
    }
  };

  const getAddress = (datatable: any[]) => datatable.filter((item) => item.address !== '1.1.1.1');

  // ---------- 延迟检测 ----------
  const delayLoading = ref(false);
  const delayClick = async () => {
    delayLoading.value = true;
    const req = await (await axiosInstance.post('/api/city_delay', dataStore.items)).data;
    if (req.data.success) {
      dataStore.updateLocalData(req.data.data);
      ElMessage.success('延迟检测成功');
    } else {
      ElMessage.error('延迟检测失败');
    }
    delayLoading.value = false;
  };

  // ---------- 画面屏蔽 ----------
  const hmpbbtn = ref<boolean | undefined>(undefined);
  const hmpbloading = ref(false);
  const hmpbtext = ref('画面屏蔽');

  const getIshmpb = async () => {
    try {
      const req = await axiosInstance.get('/api/ishmpb');
      const hmreq = req.data;
      hmpbbtn.value = hmreq.data;
      hmpbtext.value = hmpbbtn.value ? '画面屏蔽中' : '画面屏蔽';
      console.log('获取画面屏蔽状态', req, hmreq);
    } catch (error) {
      console.error('更新数据失败：', error);
      throw error;
    }
  };

  const hmpbClick = async () => {
    try {
      hmpbloading.value = true;
      if (!hmpbbtn.value) {
        const req = await axiosInstance.get('/api/hmpb');
        if (req.data) {
          ElMessage.success('画面屏蔽成功');
        } else {
          ElMessage.error('画面屏蔽失败');
        }
      } else {
        const req = await axiosInstance.get('/api/cancelhmpb');
        if (req.data) {
          ElMessage.success('取消画面屏蔽成功');
        } else {
          ElMessage.error('取消画面屏蔽失败');
        }
      }
      await getIshmpb();
    } catch (error) {
      ElMessage.error('画面屏蔽失败');
      console.error('更新数据失败：', error);
      throw error;
    } finally {
      hmpbloading.value = false;
    }
  };

  // ---------- 切换本地 / 代理 ----------
  const dialogMode = ref<'local' | 'proxy' | ''>('');
  const dialogVisible1 = ref(false);
  const selectedIds = ref<number[]>([]);
  const checkAll = ref(false);
  const isIndeterminate = ref(false);

  const LocalProxyListIds = computed(() => {
    if (dialogMode.value === 'local') {
      return dataStore.items.filter((item) => item.api === false).map((item) => item.id);
    }
    return dataStore.items.filter((item) => item.api === true).map((item) => item.id);
  });
  const handleCheckAllChange = (val: any) => {
    selectedIds.value = val ? [...LocalProxyListIds.value] : [];
    isIndeterminate.value = false;
  };

  const handleCheckedChange = (value: number[]) => {
    const checkedCount = value.length;
    checkAll.value = checkedCount === LocalProxyListIds.value.length;
    isIndeterminate.value = checkedCount > 0 && checkedCount < LocalProxyListIds.value.length;
    selectedIds.value = value;
  };

  const openProxySwitchDialog = () => {
    tableRef.value?.clearSelection();
    dialogMode.value = 'proxy';
    selectedIds.value = [];
    checkAll.value = false;
    isIndeterminate.value = false;
    dialogVisible1.value = true;
  };

  const openLocalSwitchDialog = () => {
    tableRef.value?.clearSelection();
    dialogMode.value = 'local';
    selectedIds.value = [];
    checkAll.value = false;
    isIndeterminate.value = false;
    dialogVisible1.value = true;
  };

  const submitLocalSwitch = async () => {
    const api = dialogMode.value === 'local' ? '/api/setlinelocal' : '/api/setlineproxy';
    console.log('api', api);
    if (!selectedIds.value || selectedIds.value.length === 0) {
      ElMessage.warning('请先选择一个ID');
      return;
    }
    const selectedItems = dataStore.items.filter((item) => selectedIds.value.includes(item.id));
    const req = await axiosInstance.post(api, selectedItems);
    dataStore.updateLocalData(req.data);
    console.log('切换本地', req.data);
    console.log('提交的ID:', selectedIds.value);
    ElMessage.success('提交成功');
    dialogVisible1.value = false;
  };

  // ---------- 修改 MAC ----------
  const macLoading = ref(false);
  const changeMac = async () => {
    macLoading.value = true;
    const req = await axiosInstance.get('/api/mac');
    if (req.data.success) {
      ElMessage.success('修改MAC成功');
    } else {
      ElMessage.error('修改MAC失败');
    }
    macLoading.value = false;
  };

  // ---------- 恢复出厂 ----------
  const resetyamlLoading = ref(false);
  const resetyaml = async () => {
    const req = await axiosInstance.get('/api/resetyaml');
    if (req.data.data) {
      ElMessage.success('恢复出厂设置成功');
    } else {
      ElMessage.error('恢复出厂设置失败');
    }
    dataStore.fetchData();
  };

  const resetyamlMessage = () => {
    resetyamlLoading.value = true;
    ElMessageBox.confirm('确定要恢复出厂设置吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
      .then(() => {
        resetyaml();
      })
      .catch(() => {
        handleCancelAction();
      })
      .finally(() => {
        resetyamlLoading.value = false;
      });
  };

  const handleCancelAction = () => {
    console.log('用户点击了取消');
  };

  // ---------- 分页 ----------
  const handleSizeChange = (val: number) => {
    pageSize.value = val;
    currentPage.value = 1;
  };
  const handleCurrentChange = (val: number) => {
    currentPage.value = val;
  };

  // ---------- 编辑保存 ----------
  const saveData = async () => {
    await dataStore.update();
    editingMode.value = false;
  };

  // ---------- 选中编辑弹窗 ----------
  const dialogVisible = ref(false);
  const userInput = ref('');
  const inputLines = ref(0);

  const openDialog = () => {
    dialogVisible.value = true;
  };

  const handleInputChange = () => {
    inputLines.value = userInput.value.split('\n').length;
  };

  const handleClose = (done: () => void) => {
    userInput.value = '';
    done();
  };

  const submitDialog = () => {
    console.log('用户输入内容:', userInput.value);
    console.log('选中 id 列表:', selectedRows.value);
    let error = false;

    const inputList = userInput.value
      .split('\n')
      .map((line, index) => {
        const fields = line.split('|').filter((field) => field.trim() !== '');

        if (fields.length !== 4 && fields.length !== 5) {
          ElMessage.error(`输入格式错误，第 ${index + 1} 行应包含 4/5 个字段`);
          error = true;
          return null;
        }
        if (fields.some((field) => field.includes(' '))) {
          ElMessage.error(`第 ${index + 1} 行存在空格，请去除空格后再提交`);
          error = true;
          return null;
        }
        const [address, port, user, pass] = fields;

        const errors: string[] = [];
        const parsedPort = parseInt(port);
        if (isNaN(parsedPort) || parsedPort < 1 || parsedPort > 65535) {
          errors.push(`第 ${index + 1} 行端口号无效，必须在 1 到 65535 之间`);
        }
        if (errors.length > 0) {
          errors.forEach((e) => ElMessage.error(e));
          return null;
        }

        const id = selectedRows.value[index];
        return { id, address, port: parsedPort, user, pass };
      })
      .filter((item) => item !== null);

    if (error) return;
    console.log('格式化后的输入列表:', inputList);
    console.log('选择长度：', inputList.length, selectedRows.value.length);

    if (inputList.length === selectedRows.value.length) {
      dataStore.updateLocalData(inputList);
      dataStore.update();
      saveOriginalData();
      dialogVisible.value = false;
      userInput.value = '';
    } else {
      ElMessage.error('输入行数与选中的 ID 数量不匹配');
    }
  };

  // ---------- 公共 IP 信息 ----------
  const proxy_ip = ref('');
  const proxy_location = ref('');

  const getproxy = async () => {
    const url = 'https://whois.pconline.com.cn/ipJson.jsp?';
    jsonp(url, null, (err, data) => {
      if (err) {
        console.error('请求失败:', err);
      } else {
        console.log('响应数据:', data);
        const ipInfo = data;
        console.log('ip:', ipInfo.ip, ipInfo.addr);
        proxy_ip.value = ipInfo.ip;
        proxy_location.value = ipInfo.addr;
      }
    });
  };

  // ---------- 流量 WebSocket ----------
  const trafficData_up = ref<number | null>(null);
  const trafficData_down = ref<number | null>(null);
  const total_up = ref<number | null>(null);
  const total_down = ref<number | null>(null);
  let socket: WebSocket | null = null;
  let socket_total: WebSocket | null = null;

  const initWebSocket = () => {
    const wsUrl = 'ws://10.0.0.254:9090/traffic?token=Rc3lFJSt';
    socket = new WebSocket(wsUrl);
    socket.onopen = () => console.log('traffic-WebSocket connected');
    socket.onmessage = (event) => {
      const trafficData = JSON.parse(event.data);
      trafficData_up.value = trafficData.up;
      trafficData_down.value = trafficData.down;
    };
    socket.onerror = (error) => console.error('traffic-WebSocket error:', error);
    socket.onclose = () => console.log('traffic-WebSocket disconnetced');
  };

  const totalWebSocket = () => {
    const wsUrl = 'ws://10.0.0.254:9090/connections?token=Rc3lFJSt';
    socket_total = new WebSocket(wsUrl);
    socket_total.onopen = () => console.log('connect_websockets connected');
    socket_total.onmessage = (event) => {
      const trafficData = JSON.parse(event.data);
      total_up.value = trafficData.uploadTotal;
      total_down.value = trafficData.downloadTotal;
    };
    socket_total.onerror = (error) => console.error('connect_websockets error:', error);
    socket_total.onclose = () => console.log('connect_websockets disconnetced');
  };

  const formatSize = (bytes: number | null | undefined) => {
    const value = Number(bytes);
    if (!Number.isFinite(value) || value <= 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.min(Math.floor(Math.log(value) / Math.log(k)), sizes.length - 1);
    return `${(value / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
  };

  // ---------- 虚拟网卡授权检测 ----------
  const untnNetExists = ref(false);
  const untnNetLoading = ref(false);

  const checkUntnNet = () => {
    untnNetLoading.value = true;
    ElMessage.info('正在检测服务...');
    axiosInstance
      .get('/api/untn_net')
      .then((res) => {
        console.log(res.data);
        untnNetExists.value = res.data.exists;
      })
      .finally(() => {
        untnNetLoading.value = false;
        ElMessage.success('授权检测完成');
      });
  };

  // ---------- 配置文件导入 / 恢复 ----------
  const showImport = ref(false);
  const fileInput = ref<HTMLInputElement | null>(null);
  const passwordDialogVisible = ref(false);
  const restorePassword = ref('');
  const correctPassword = '6668';
  const resetbutton = ref(false);

  const triggerFileInput = () => {
    if (fileInput.value) fileInput.value.click();
  };

  const handleFileChange = (event: Event) => {
    const target = event.target as HTMLInputElement;
    const file = target.files?.[0];
    if (!file) return;
    if (!file.name.endsWith('.yaml')) {
      ElMessage.error('只允许导入.yaml文件');
      target.value = '';
      return;
    }
    const formData = new FormData();
    formData.append('file', file);
    axiosInstance
      .post('/api/uploadyaml', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then(() => {
        ElMessage.success('上传成功');
        dataStore.fetchData();
      })
      .catch(() => {
        ElMessage.error('上传失败');
      });
    target.value = '';
    selectedRows.value = [];
  };

  const handleRestoreClick = () => {
    ElMessageBox.confirm('导入配置文件，是否继续？', '警告', {
      confirmButtonText: '继续',
      cancelButtonText: '取消',
      type: 'warning',
    })
      .then(() => {
        passwordDialogVisible.value = true;
        restorePassword.value = '';
      })
      .catch(() => {});
  };

  const resetyamlfile = () => {
    ElMessageBox.confirm('恢复配置文件会导致线路数据丢失，是否继续？', '警告', {
      confirmButtonText: '继续',
      cancelButtonText: '取消',
      type: 'warning',
    })
      .then(() => {
        axiosInstance
          .get('/api/resetyamlfile')
          .then(() => {
            ElMessage.success('恢复配置文件成功');
          })
          .catch(() => {
            ElMessage.error('恢复配置文件失败');
          });
      })
      .catch(() => {});
    dataStore.fetchData();
  };

  const confirmRestorePassword = () => {
    axiosInstance
      .post('/api/verify_pwd', { password: restorePassword.value, menu: 'sk5' })
      .then((res) => {
        if (res.data.success) {
          triggerFileInput();
        } else {
          ElMessage.error('密码错误，请重新输入！');
        }
        passwordDialogVisible.value = false;
      });
    isbp();
  };

  const isbp = () => {
    axiosInstance.get('/api/isbp').then((res) => {
      resetbutton.value = res.data.success;
    });
  };

  // ---------- API 开关 ----------
  const syncApiProxiesWithTable = () => {
    const openedRows = dataStore.items.filter((row) => row.api_status === true);
    apiProxies.value.forEach((proxy, idx) => {
      proxy.id = openedRows[idx] ? openedRows[idx].id : (null as any);
    });
  };

  watch(
    () => dataStore.items.map((row) => row.api_status),
    () => {
      syncApiProxiesWithTable();
    }
  );

  const saveOriginalData = () => {
    const originalData: Record<number, any> = {};
    dataStore.items.forEach((item) => {
      originalData[item.id] = {
        address: item.address,
        port: item.port,
        user: item.user,
        pass: item.pass,
      };
    });
    writeOriginalData(originalData);
  };

  const onApiSwitchChange = async (row: any) => {
    if (row.api_status) {
      const openedRows = dataStore.items.filter((item) => item.api_status === true);
      const rowIndex = openedRows.findIndex((item) => item.id === row.id);
      const sourceRow = openedRows[rowIndex];

      console.log('当前开启的API路线索引为：', rowIndex, '线路ID为：', row.id, '源数据：', sourceRow);

      dataStore.updateLocalData([
        {
          id: row.id,
          address: sourceRow.address,
          port: sourceRow.port,
          user: sourceRow.user,
          pass: sourceRow.pass,
        },
      ]);
      dataStore.update();
      writeApiData(row.id, {
        address: row.address,
        port: row.port,
        user: row.user,
        pass: row.pass,
      });
    } else {
      const originalData = readOriginalData();
      const old = originalData[row.id];
      if (old) {
        dataStore.updateLocalData([
          { id: row.id, address: old.address, port: old.port, user: old.user, pass: old.pass },
        ]);
        dataStore.update();
      } else {
        dataStore.updateLocalData([
          { id: row.id, address: row.address, port: row.port, user: row.user, pass: row.pass },
        ]);
        dataStore.update();
      }
    }
  };

  // ---------- 重启服务 ----------
  const restartserverLoading = ref(false);
  const IsRestartServer = () => {
    console.log('IsRestartServer');
    ElMessageBox.confirm('重启服务会导致所有连接断开，是否继续？', '警告', {
      confirmButtonText: '立即重启',
      cancelButtonText: '稍后重启',
      type: 'warning',
    })
      .then(() => {
        restartserver();
      })
      .catch(() => {
        restartserverLoading.value = false;
      });
  };

  const restartserver = async () => {
    restartserverLoading.value = true;
    await axiosInstance.get('/api/restartserver').then(() => {
      ElMessage.success('重启服务成功');
    });
    restartserverLoading.value = false;
    dataStore.fetchData();
  };

  // ---------- 复制数据 ----------
  const copyData = () => {
    if (selectedRows.value.length === 0) {
      ElMessage.warning('请先选择要复制的数据');
      return;
    }
    const selectedData = dataStore.items.filter((item) => selectedRows.value.includes(item.id));
    const formattedData = selectedData
      .map((item) => `${item.address}|${item.port}|${item.user || ''}|${item.pass || ''}`)
      .join('\n');

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(formattedData)
        .then(() => ElMessage.success('已复制到剪贴板'))
        .catch(() => fallbackCopyTextToClipboard(formattedData));
    } else {
      fallbackCopyTextToClipboard(formattedData);
    }
  };

  const fallbackCopyTextToClipboard = (text: string) => {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-9999px';
    textArea.style.top = '-9999px';
    textArea.style.opacity = '0';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    try {
      document.execCommand('copy');
      ElMessage.success('已复制到剪贴板');
    } catch (err) {
      ElMessage.error('复制失败，请手动复制');
    }
    document.body.removeChild(textArea);
  };

  // ---------- 清除代理数据 ----------
  const clearSelectedProxyData = () => {
    if (!selectedRows.value.length) {
      ElMessage.warning('请先在表格中勾选需要恢复的行');
      return;
    }
    const originalData = {
      type: 'socks5',
      address: '1.1.1.1',
      port: 1080,
      user: '',
      pass: '',
      udp: true,
      uuid: '',
      delay: 0,
      alterId: '',
      cipher: '',
      area: '',
    };
    const updates = selectedRows.value.map((id) => ({
      id,
      address: originalData.address,
      port: originalData.port,
      user: originalData.user,
      pass: originalData.pass,
      udp: originalData.udp,
      uuid: originalData.uuid,
      delay: originalData.delay,
      alterId: originalData.alterId,
      cipher: originalData.cipher,
      area: originalData.area,
    }));
    if (!updates.length) {
      ElMessage.error('未找到可用的初始数据');
      return;
    }
    dataStore.updateLocalData(updates);
    dataStore.update();
    ElMessage.success('已恢复选中行到初始数据');
  };

  // ---------- 手动输入 ID ----------
  const addManualIds = (dialogIs: string) => {
    if (dialogIs == 'delete') {
      selectedRows.value = [];
      manualSelectedIds.value = [];
      tableSelectedIds.value = [];
      selectedIds.value = [];
      tableRef.value?.clearSelection();
      return;
    }
    if (!manualInputIds.value.trim()) return;

    const ids = parseIdInput(manualInputIds.value);
    if (!ids.length) {
      ElMessage.error('输入格式错误，请使用正确的格式');
      return;
    }

    const validIds = ids.filter((id) => {
      if (dialogIs == 'add') {
        return !isNaN(id) && editAllIds.value.includes(id);
      }
      return !isNaN(id) && LocalProxyListIds.value.includes(id);
    });

    if (dialogIs == 'add') {
      validIds.forEach((id) => {
        if (!manualSelectedIds.value.includes(Number(id))) {
          manualSelectedIds.value.push(Number(id));
        }
      });
      const inputdata = editdata.value.filter((item) => validIds.includes(item.id));
      inputdata.forEach((item) => {
        tableRef.value?.toggleRowSelection(item, true);
      });
      selectedRows.value = [
        ...new Set([...tableSelectedIds.value, ...manualSelectedIds.value]),
      ].sort((a: number, b: number) => a - b);
    } else {
      validIds.forEach((id) => {
        if (!selectedIds.value.includes(Number(id))) {
          selectedIds.value.push(Number(id));
        }
      });
      const inputdata = editdata.value.filter((item) => validIds.includes(item.id));
      inputdata.forEach((item) => {
        tableRef.value?.toggleRowSelection(item, true);
      });
      handleCheckedChange(selectedIds.value);
    }
    manualInputIds.value = '';
  };

  const handleSelectionChange = (rows: any[]) => {
    // 表格勾选同步到已选 ID 列表
    // 表格启用了 reserve-selection，跨页勾选会一并保留在 rows 中；
    // 手动输入的 ID 可能不在当前页，故与 tableSelectedIds 合并保存。
    const tableIds = (rows || []).map((r: any) => Number(r.id));
    tableSelectedIds.value = tableIds;
    selectedRows.value = [...new Set([...tableIds, ...manualSelectedIds.value])].sort(
      (a: number, b: number) => a - b
    );
  };
  // ---------- 生命周期 ----------
  onMounted(() => {
    initWebSocket();
    dataStore.fetchData();
    getIshmpb();
    getproxy();
    totalWebSocket();
    isbp();
    saveOriginalData();
    checkUntnNet();
  });

  onUnmounted(() => {
    socket?.close();
    socket_total?.close();
    socket = null;
    socket_total = null;
  });

  return {
    // 状态
    dataStore,
    apivalue,
    apiEnabled,
    editingMode,
    currentPage,
    pageSize,
    pageSizes,
    paginatedData,
    tableRef,
    selectedRows,
    manualInputIds,
    editAllIds,
    apiProxies,
    getApiProxyInfo,
    // 操作
    locationLoading,
    locationClick,
    delayLoading,
    delayClick,
    hmpbbtn,
    hmpbloading,
    hmpbtext,
    getIshmpb,
    hmpbClick,
    dialogMode,
    dialogVisible1,
    selectedIds,
    checkAll,
    isIndeterminate,
    LocalProxyListIds,
    handleCheckAllChange,
    handleCheckedChange,
    openProxySwitchDialog,
    openLocalSwitchDialog,
    submitLocalSwitch,
    macLoading,
    changeMac,
    resetyamlLoading,
    resetyaml,
    resetyamlMessage,
    handleSizeChange,
    handleCurrentChange,
    saveData,
    dialogVisible,
    userInput,
    inputLines,
    openDialog,
    handleInputChange,
    handleClose,
    submitDialog,
    proxy_ip,
    proxy_location,
    trafficData_up,
    trafficData_down,
    total_up,
    total_down,
    formatSize,
    untnNetExists,
    untnNetLoading,
    checkUntnNet,
    showImport,
    fileInput,
    passwordDialogVisible,
    restorePassword,
    correctPassword,
    resetbutton,
    triggerFileInput,
    handleFileChange,
    handleRestoreClick,
    resetyamlfile,
    confirmRestorePassword,
    onApiSwitchChange,
    restartserverLoading,
    IsRestartServer,
    copyData,
    clearSelectedProxyData,
    addManualIds,
    handleSelectionChange,
  };
}
