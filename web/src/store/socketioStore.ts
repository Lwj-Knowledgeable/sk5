import { defineStore } from 'pinia';
import { io } from 'socket.io-client';

export interface L2tpTraffic {
  interface: string;
  name?: string;
  rx: number;
  tx: number;
  [key: string]: any;
}

export const useSocketioStore = defineStore('socketio', {
  state: () => ({
    socketio: null as any | null,
    isConnected: false as boolean,
    l2tpTrafficList: [] as L2tpTraffic[],
  }),
  actions: {
    connect(): any {
      if (this.socketio) return;
      this.socketio = io();
      this.socketio?.on('l2tp_traffic', (data: any) => {
        this.l2tpTrafficList = data.data;
      });
    },
    disconnect() {
      this.socketio?.off('l2tp_traffic');
      this.socketio?.disconnect();
      this.socketio = null;
    },
  },
  getters: {
    getSocketio(): any {
      return this.socketio;
    },
  },
});
