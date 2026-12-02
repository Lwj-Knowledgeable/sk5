import { onBeforeUnmount, onMounted, ref } from 'vue';

/**
 * 流量 WebSocket（与原实现保持一致：ws://10.0.0.254:9090）
 * - traffic 通道：实时上/下行速率
 * - connections 通道：上/下行总量
 */
export interface TrafficSnapshot {
  up: number;
  down: number;
  uploadTotal: number;
  downloadTotal: number;
}

const TRAFFIC_WS = 'ws://10.0.0.254:9090';
const WS_TOKEN = 'Rc3lFJSt';

export function useTrafficSocket() {
  const trafficUp = ref<number | null>(null);
  const trafficDown = ref<number | null>(null);
  const totalUp = ref<number | null>(null);
  const totalDown = ref<number | null>(null);
  const connected = ref(false);

  let socket: WebSocket | null = null;
  let socketTotal: WebSocket | null = null;

  const initTraffic = () => {
    try {
      socket = new WebSocket(`${TRAFFIC_WS}/traffic?token=${WS_TOKEN}`);
      socket.onopen = () => {
        connected.value = true;
        console.log('traffic-WebSocket connected');
      };
      socket.onmessage = (event) => {
        const data = JSON.parse(event.data);
        trafficUp.value = data.up;
        trafficDown.value = data.down;
      };
      socket.onerror = (error) => {
        console.error('traffic-WebSocket error:', error);
      };
      socket.onclose = () => {
        connected.value = false;
        console.log('traffic-WebSocket disconnetced');
      };
    } catch (err) {
      console.error('traffic-WebSocket 创建失败:', err);
    }
  };

  const initTotal = () => {
    try {
      socketTotal = new WebSocket(`${TRAFFIC_WS}/connections?token=${WS_TOKEN}`);
      socketTotal.onopen = () => {
        console.log('connect_websockets connected');
      };
      socketTotal.onmessage = (event) => {
        const data = JSON.parse(event.data);
        totalUp.value = data.uploadTotal;
        totalDown.value = data.downloadTotal;
      };
      socketTotal.onerror = (error) => {
        console.error('connect_websockets error:', error);
      };
      socketTotal.onclose = () => {
        console.log('connect_websockets disconnetced');
      };
    } catch (err) {
      console.error('connections-WebSocket 创建失败:', err);
    }
  };

  onMounted(() => {
    initTraffic();
    initTotal();
  });

  onBeforeUnmount(() => {
    socket?.close();
    socketTotal?.close();
    socket = null;
    socketTotal = null;
  });

  return { trafficUp, trafficDown, totalUp, totalDown, connected };
}
