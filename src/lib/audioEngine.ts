const LOG256 = Math.log(256);

export function encodeMuLaw(samples: Float32Array): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(new ArrayBuffer(samples.length));
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]));
    out[i] = Math.round(((Math.sign(v) * Math.log1p(255 * Math.abs(v))) / LOG256 + 1) * 127.5);
  }
  return out;
}

export function decodeMuLaw(bytes: Uint8Array): Float32Array<ArrayBuffer> {
  const out = new Float32Array(new ArrayBuffer(bytes.length * 4));
  for (let i = 0; i < bytes.length; i++) {
    const y = bytes[i] / 127.5 - 1;
    out[i] = (Math.sign(y) * Math.expm1(Math.abs(y) * LOG256)) / 255;
  }
  return out;
}

export class QsoAudioEngine {
  private ctx: AudioContext | null = null;
  private outGain: GainNode | null = null;
  private micGainNode: GainNode | null = null;
  private moniGainNode: GainNode | null = null;
  private anaRx: AnalyserNode | null = null;
  private anaTx: AnalyserNode | null = null;
  private micStream: MediaStream | null = null;
  private micReady = false;
  private playAt = 0;

  private spkOff = false;
  private micOff = false;
  private moniOn = false;
  private rogerEnabled = true;
  private afGain = 1;
  private micGain = 1;
  private moniLevel = 0.18;
  private squelch = 0;

  private isSending = false;
  private onFrame: (bytes: Uint8Array<ArrayBuffer>) => void;
  private onWarn: (msg: string) => void;

  constructor(
    onFrame: (bytes: Uint8Array<ArrayBuffer>) => void,
    onWarn: (msg: string) => void
  ) {
    this.onFrame = onFrame;
    this.onWarn = onWarn;
  }

  private applyGains() {
    if (this.outGain) this.outGain.gain.value = this.spkOff ? 0 : this.afGain;
    if (this.micGainNode) this.micGainNode.gain.value = this.micOff ? 0 : this.micGain;
    if (this.moniGainNode) {
      this.moniGainNode.gain.value =
        this.moniOn && this.isSending && !this.micOff && !this.spkOff
          ? this.moniLevel * this.afGain
          : 0;
    }
  }

  public setSpeakerMuted(muted: boolean) {
    this.spkOff = muted;
    this.applyGains();
  }

  public setMicMuted(muted: boolean) {
    this.micOff = muted;
    this.applyGains();
  }

  public setMonitorEnabled(enabled: boolean) {
    this.moniOn = enabled;
    this.applyGains();
  }

  public setRogerEnabled(enabled: boolean) {
    this.rogerEnabled = enabled;
  }

  public setAfGain(val: number) {
    this.afGain = Math.max(0, Math.min(1.5, val));
    this.applyGains();
  }

  public setMicGain(val: number) {
    this.micGain = Math.max(0, Math.min(1.8, val));
    this.applyGains();
  }

  public setMonitorLevel(val: number) {
    this.moniLevel = Math.max(0, Math.min(0.6, val));
    this.applyGains();
  }

  public setSquelch(val: number) {
    this.squelch = Math.max(0, Math.min(1, val));
  }

  public setTransmitting(tx: boolean) {
    this.isSending = tx;
    this.applyGains();
  }

  public resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public getAnalyser(mode: 'tx' | 'rx'): AnalyserNode | null {
    return mode === 'tx' ? this.anaTx : this.anaRx;
  }

  public getLevel(mode: 'tx' | 'rx'): number {
    const ana = mode === 'tx' ? this.anaTx : this.anaRx;
    if (!ana) return 0;
    const wave = new Uint8Array(ana.fftSize);
    ana.getByteTimeDomainData(wave);
    let sum = 0;
    for (let i = 0; i < wave.length; i++) {
      const d = wave[i] - 128;
      sum += d * d;
    }
    return Math.min(1, Math.sqrt(sum / wave.length) / 36);
  }

  public async ensureContext() {
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      this.outGain = this.ctx.createGain();
      this.anaRx = this.ctx.createAnalyser();
      this.anaRx.fftSize = 256;
      this.anaRx.smoothingTimeConstant = 0.72;
      this.anaRx.connect(this.outGain);
      this.outGain.connect(this.ctx.destination);
      this.applyGains();
    }
    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {}
    }
  }

  public async ensureMic(): Promise<boolean> {
    await this.ensureContext();
    if (!this.ctx) return false;
    if (this.micReady && this.micStream) return true;

    try {
      this.micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });

      const src = this.ctx.createMediaStreamSource(this.micStream);
      this.micGainNode = this.ctx.createGain();
      src.connect(this.micGainNode);

      this.anaTx = this.ctx.createAnalyser();
      this.anaTx.fftSize = 256;
      this.anaTx.smoothingTimeConstant = 0.72;
      this.micGainNode.connect(this.anaTx);

      this.moniGainNode = this.ctx.createGain();
      this.micGainNode.connect(this.moniGainNode);
      this.moniGainNode.connect(this.ctx.destination);

      const muteNode = this.ctx.createGain();
      muteNode.gain.value = 0;
      muteNode.connect(this.ctx.destination);
      this.applyGains();

      if (this.ctx.audioWorklet && typeof AudioWorkletNode !== 'undefined') {
        try {
          await this.ctx.audioWorklet.addModule('/mic-worklet.js');
          const workletNode = new AudioWorkletNode(this.ctx, 'mic');
          this.micGainNode.connect(workletNode);
          workletNode.connect(muteNode);
          workletNode.port.onmessage = (e: MessageEvent<Float32Array>) => {
            if (this.isSending && !this.micOff) {
              this.onFrame(encodeMuLaw(e.data));
            }
          };
          this.micReady = true;
          return true;
        } catch {}
      }

      const ratio = this.ctx.sampleRate / 16000;
      const processor = this.ctx.createScriptProcessor(2048, 1, 1);
      let pos = 0;
      let acc = 0;
      let count = 0;
      const buf = new Float32Array(320);
      let idx = 0;

      processor.onaudioprocess = (ev) => {
        if (!this.isSending || this.micOff) return;
        const input = ev.inputBuffer.getChannelData(0);
        for (let i = 0; i < input.length; i++) {
          acc += input[i];
          count++;
          pos++;
          if (pos >= ratio) {
            pos -= ratio;
            buf[idx++] = count ? acc / count : 0;
            acc = 0;
            count = 0;
            if (idx >= 320) {
              this.onFrame(encodeMuLaw(buf));
              idx = 0;
            }
          }
        }
      };

      this.micGainNode.connect(processor);
      processor.connect(muteNode);
      this.micReady = true;
      return true;
    } catch {
      this.micStream = null;
      this.micReady = false;
      this.onWarn('Mic tidak diizinkan. Anda tetap dapat mendengarkan.');
      return false;
    }
  }

  public playPacket(buffer: ArrayBuffer) {
    if (!this.ctx || !this.anaRx || this.spkOff) return;
    const pcm = decodeMuLaw(new Uint8Array(buffer));
    if (!pcm.length) return;

    // Simple squelch threshold gate
    if (this.squelch > 0.02) {
      let sum = 0;
      for (let i = 0; i < pcm.length; i++) sum += pcm[i] * pcm[i];
      const rms = Math.sqrt(sum / pcm.length);
      if (rms < this.squelch * 0.09) return;
    }

    const ab = this.ctx.createBuffer(1, pcm.length, 16000);
    ab.copyToChannel(pcm, 0);
    const src = this.ctx.createBufferSource();
    src.buffer = ab;
    src.connect(this.anaRx);

    const now = this.ctx.currentTime;
    if (this.playAt < now || this.playAt > now + 0.85) {
      this.playAt = now + 0.14;
    }
    src.start(this.playAt);
    this.playAt += ab.duration;
  }

  private tone(freq: number, dur: number, vol = 0.06, delay = 0) {
    if (!this.ctx || this.spkOff) return;
    try {
      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(vol, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch {}
  }

  public cueGranted() {
    this.tone(880, 0.065, 0.065);
    this.tone(1180, 0.075, 0.065, 0.06);
  }

  public cueRoger() {
    if (!this.rogerEnabled) return;
    this.tone(1040, 0.05, 0.045);
    this.tone(740, 0.065, 0.045, 0.048);
  }

  public cueBusy() {
    this.tone(340, 0.1, 0.065);
    this.tone(270, 0.12, 0.065, 0.11);
  }

  public cueStep() {
    this.tone(1320, 0.018, 0.018);
  }

  public dispose() {
    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
    }
    this.micReady = false;
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
