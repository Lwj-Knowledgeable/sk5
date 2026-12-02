/**
 * 本地存储工具：保存 / 读取原始线路数据与 API 代理数据
 */
const ORIGINAL_KEY = 'proxy_original_data';
const API_KEY = 'proxy_api_data';

export interface ProxySnapshot {
  address: string;
  port: number;
  user: string;
  pass: string;
}

export function readOriginalData(): Record<number, ProxySnapshot> {
  try {
    return JSON.parse(localStorage.getItem(ORIGINAL_KEY) || '{}');
  } catch {
    return {};
  }
}

export function writeOriginalData(map: Record<number, ProxySnapshot>) {
  localStorage.setItem(ORIGINAL_KEY, JSON.stringify(map));
}

export function readApiData(): Record<number, ProxySnapshot> {
  try {
    return JSON.parse(localStorage.getItem(API_KEY) || '{}');
  } catch {
    return {};
  }
}

export function writeApiData(id: number, snapshot: ProxySnapshot) {
  const map = readApiData();
  map[id] = snapshot;
  localStorage.setItem(API_KEY, JSON.stringify(map));
}
