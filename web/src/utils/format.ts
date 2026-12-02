/**
 * 通用格式化工具
 */

/** 格式化字节数为可读文本 */
export function formatBytes(bytes: number | null | undefined): string {
  const value = Number(bytes);
  if (!Number.isFinite(value) || value <= 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(Math.floor(Math.log(value) / Math.log(k)), sizes.length - 1);
  return `${(value / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
}

/** 格式化速率（bps） */
export function formatBps(bps: number | null | undefined): string {
  const v = Number(bps);
  if (!Number.isFinite(v) || v <= 0) return '0 bps';
  const units = ['bps', 'Kbps', 'Mbps', 'Gbps', 'Tbps'];
  const i = Math.min(Math.floor(Math.log(v) / Math.log(1000)), units.length - 1);
  return `${(v / Math.pow(1000, i)).toFixed(i === 0 ? 0 : 2)} ${units[i]}`;
}

/** 校验 IPv4 地址 */
export function isValidIPv4(ip: string): boolean {
  const regex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
  return regex.test(ip);
}

/**
 * 解析 ID 列表输入
 * 支持格式：1,2,3 / 1-5 / 1,3-5 / 全角逗号
 */
export function parseIdInput(input: string): number[] {
  const ids: number[] = [];
  const regx = /(^([1-9]\d{0,}[，,-])+[1-9]\d{0,}$)|^[1-9]\d{0,}$/;
  if (!regx.test(input.trim())) return ids;

  input.split(/[,，]/).forEach((part) => {
    const piece = part.trim();
    if (!piece) return;
    if (piece.includes('-')) {
      const [start, end] = piece.split('-').map(Number);
      if (!isNaN(start) && !isNaN(end) && start <= end) {
        for (let i = start; i <= end; i++) ids.push(i);
      } else if (!isNaN(start) && !isNaN(end) && start > end) {
        for (let i = start; i >= end; i--) ids.push(i);
      }
    } else {
      ids.push(Number(piece));
    }
  });

  return ids;
}

/** 延迟等级 -> 颜色 */
export function delayColor(delay: number): string {
  const d = Number(delay) || 0;
  if (d === 0) return 'var(--sk-danger)';
  if (d < 100) return 'var(--sk-success)';
  if (d < 300) return 'var(--sk-warning)';
  return 'var(--sk-danger)';
}

/** 延迟等级 -> 文本描述 */
export function delayLevel(delay: number): string {
  const d = Number(delay) || 0;
  if (d === 0) return '不可用';
  if (d < 100) return '优秀';
  if (d < 300) return '一般';
  return '较慢';
}
