/**
 * 数据模型类型定义
 */
export interface TableRow {
  id: number; // ID
  proxyType: string; // 代理类型
  address: string; // 代理ip
  port: number; // 端口
  user: string; // 账号
  pass: string; // 密码
  vmessId: string; // vmessID
  sslType: string; // ssl加密方式
  area: string; // 地区
  delay: number; // 延迟
  localAddr: string; // 内网绑定
  api: boolean | string; // 代理状态（true=本地 / false=代理 / ''=未配置）
  api_status: boolean | string; // api 开关
  [key: string]: any;
}

export interface ApiTable {
  id: number;
  user: string;
  pass: string;
  port: number;
  address: string;
  date: string;
}

export interface L2TPTable {
  id: number;
  name: string;
  connect_to: string;
  user: string;
  password: string;
  status?: boolean;
  running?: boolean;
  rx?: number;
  tx?: number;
  [key: string]: any;
}

export interface WifiTable {
  aid: number;
  wid: number;
  ssid: string;
  wifipassword: string;
  status: string;
  ssid_hide: string;
  user_isolation: string;
  radio_bind: string[];
  vlan: boolean;
  is_pwd?: boolean;
}

export interface RadioTable {
  aid: number;
  rid: number;
  type: string;
  state: string;
  channel_bandwidth: string;
  channel: string;
  max_power?: number;
}

export interface BalanceTable {
  id: number;
  mid: string;
  interface: string;
  status: boolean;
  disabled: boolean;
  up: number;
  down: number;
  type: string;
  balance: boolean;
  running?: boolean;
  ppoe: any;
  dhcp: any;
  static_ip: any;
}

export interface ApTable {
  aid: number;
  status: string;
}

export interface ScriptTable {
  id: string;
  name: string;
  description: string;
  parentid: number;
  alter: string;
  paramIs: boolean;
  parameters?: Array<{ value: string }>;
}
