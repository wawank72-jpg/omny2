export interface ChannelUser {
  call: string;
  band?: string;
  pos: [number, number] | null;
}

export interface RosterUser {
  call: string;
  band?: string;
  talk: boolean;
}

export type ChannelRoster = Record<string, RosterUser[]>;

export interface ChatMessage {
  call: string;
  ch: string;
  band?: string;
  text: string;
  ts: number;
}

export interface ServerMessage {
  t: string;
  call?: string;
  ch?: string;
  band?: string;
  users?: ChannelUser[];
  talker?: string | null;
  txStartedAt?: number | null;
  kanal?: ChannelRoster;
  chatHistory?: ChatMessage[];
  text?: string;
  ts?: number;
  by?: string | null;
  msg?: string;
  ulang?: boolean;
  maxMs?: number;
}

export interface JoinParams {
  call: string;
  code: string;
  id: string;
  ch: string;
  band: string;
  pos: [number, number] | null;
}

export class QsoWsClient {
  private ws: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private wantConnected = false;
  private lastParams: JoinParams | null = null;
  private everJoined = false;

  private onJson: (msg: ServerMessage) => void;
  private onAudio: (buf: ArrayBuffer) => void;
  private onStatus: (connected: boolean, reconnecting: boolean) => void;

  constructor(handlers: {
    onJson: (msg: ServerMessage) => void;
    onAudio: (buf: ArrayBuffer) => void;
    onStatus: (connected: boolean, reconnecting: boolean) => void;
  }) {
    this.onJson = handlers.onJson;
    this.onAudio = handlers.onAudio;
    this.onStatus = handlers.onStatus;
  }

  public connect(params: JoinParams) {
    this.disconnect(true);
    this.lastParams = { ...params };
    this.wantConnected = true;
    this.openSocket();
  }

  private openSocket() {
    if (!this.lastParams) return;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    const proto = window.location.protocol === 'https:' ? 'wss://' : 'ws://';
    const sock = new WebSocket(`${proto}${window.location.host}/ws`);
    sock.binaryType = 'arraybuffer';
    this.ws = sock;

    sock.onopen = () => {
      if (this.ws !== sock || !this.lastParams) return;
      this.send({
        t: 'join',
        call: this.lastParams.call,
        code: this.lastParams.code,
        id: this.lastParams.id,
        ch: this.lastParams.ch,
        band: this.lastParams.band,
        pos: this.lastParams.pos
      });
      if (this.pingTimer) clearInterval(this.pingTimer);
      this.pingTimer = setInterval(() => this.send({ t: 'ping' }), 20000);
    };

    sock.onmessage = (ev) => {
      if (this.ws !== sock) return;
      if (typeof ev.data !== 'string') {
        if (ev.data instanceof ArrayBuffer) this.onAudio(ev.data);
        return;
      }
      let msg: ServerMessage;
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }
      if (!msg || typeof msg.t !== 'string') return;
      if (msg.t === 'joined') {
        this.everJoined = true;
        this.onStatus(true, false);
      } else if (msg.t === 'error') {
        if (msg.ulang && this.everJoined) {
          this.wantConnected = false;
          sock.close();
        } else {
          this.wantConnected = false;
        }
      }
      this.onJson(msg);
    };

    sock.onclose = () => {
      if (this.ws !== sock) return;
      if (this.pingTimer) {
        clearInterval(this.pingTimer);
        this.pingTimer = null;
      }
      this.onStatus(false, this.wantConnected);
      if (this.wantConnected) {
        this.reconnectTimer = setTimeout(() => this.openSocket(), 2500);
      }
    };
  }

  public send(payload: Record<string, unknown>) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  public sendAudio(bytes: Uint8Array<ArrayBuffer>) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(bytes);
    }
  }

  public switchChannel(ch: string, band: string) {
    if (this.lastParams) {
      this.lastParams.ch = ch;
      this.lastParams.band = band;
    }
    this.send({ t: 'switch', ch, band });
  }

  public updatePos(pos: [number, number] | null) {
    if (this.lastParams) this.lastParams.pos = pos;
    this.send({ t: 'pos', pos });
  }

  public disconnect(silent = false) {
    this.wantConnected = false;
    this.everJoined = false;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    const old = this.ws;
    this.ws = null;
    if (old) {
      try {
        old.close();
      } catch {}
    }
    if (!silent) this.onStatus(false, false);
  }
}
