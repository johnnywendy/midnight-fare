/**
 * Resilient WebSocket client with auto-reconnect and server clock offset tracking.
 */
export class SocketClient {
  constructor() {
    this.ws = null;
    this.listeners = new Set();
    this.stateListeners = new Set();
    this.status = 'connecting';
    this.clockOffsetMs = 0;
    this.reconnectAttempts = 0;
    this.reconnectTimer = null;
    this.pingTimer = null;
    this.pendingQueue = [];
  }

  connect() {
    if (this.ws && (this.ws.readyState === 0 || this.ws.readyState === 1)) return;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;
    this._setStatus('connecting');

    const ws = new WebSocket(url);
    this.ws = ws;

    ws.addEventListener('open', () => {
      this.reconnectAttempts = 0;
      this._setStatus('connected');
      while (this.pendingQueue.length > 0) {
        ws.send(JSON.stringify(this.pendingQueue.shift()));
      }
      this._sendPing();
      clearInterval(this.pingTimer);
      this.pingTimer = setInterval(() => this._sendPing(), 15_000);
      this._emit({ type: '_socket_open' });
    });

    ws.addEventListener('message', (ev) => {
      let msg;
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }
      if (msg.type === 'pong' && msg.serverNow && msg.clientSent) {
        const rtt = Date.now() - msg.clientSent;
        this.clockOffsetMs = msg.serverNow + rtt / 2 - Date.now();
        return;
      }
      if (msg.serverNow) {
        this.clockOffsetMs = msg.serverNow - Date.now();
      }
      this._emit(msg);
    });

    ws.addEventListener('close', () => {
      clearInterval(this.pingTimer);
      this._setStatus('disconnected');
      this._scheduleReconnect();
    });

    ws.addEventListener('error', () => {
      // Close event handles reconnect
    });
  }

  _sendPing() {
    this.send({ type: 'ping', clientSent: Date.now() });
  }

  _scheduleReconnect() {
    clearTimeout(this.reconnectTimer);
    const delay = Math.min(4000, 500 * Math.pow(1.5, this.reconnectAttempts++));
    this.reconnectTimer = setTimeout(() => this.connect(), delay);
  }

  _setStatus(status) {
    this.status = status;
    for (const fn of this.stateListeners) fn(status);
  }

  _emit(msg) {
    for (const fn of this.listeners) fn(msg);
  }

  onMessage(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  onStatus(fn) {
    this.stateListeners.add(fn);
    fn(this.status);
    return () => this.stateListeners.delete(fn);
  }

  serverNow() {
    return Date.now() + this.clockOffsetMs;
  }

  send(payload) {
    if (this.ws && this.ws.readyState === 1) {
      this.ws.send(JSON.stringify(payload));
    } else {
      this.pendingQueue.push(payload);
    }
  }
}

export const socketClient = new SocketClient();
