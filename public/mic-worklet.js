/**
 * AudioWorkletProcessor untuk QSO.MY.ID
 * - Downsampling dari sampleRate perangkat (44.1 / 48 kHz) ke 16.000 Hz mono
 * - High-pass filter ~110 Hz untuk mengurangi gemuruh angin & suara napas
 * - Low-pass sederhana anti-aliasing saat desimasi
 * - Soft limiter agar tidak pecah / clipping
 * - Mengirim frame tetap 320 sampel (20 ms @ 16 kHz = 320 byte mu-law, jauh di bawah batas 1280 byte)
 */
class MicProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.targetRate = 16000;
    this.frameSize = 320;
    this.frame = new Float32Array(this.frameSize);
    this.frameIdx = 0;

    // Resampler state (box-averaging anti-alias accumulator)
    this.ratio = sampleRate / this.targetRate;
    this.pos = 0;
    this.acc = 0;
    this.accCount = 0;

    // High-pass filter ~110 Hz (1st order)
    const rc = 1 / (2 * Math.PI * 110);
    const dt = 1 / sampleRate;
    this.hpAlpha = rc / (rc + dt);
    this.prevIn = 0;
    this.prevOut = 0;
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || !input[0] || input[0].length === 0) return true;
    const ch = input[0];

    for (let i = 0; i < ch.length; i++) {
      // High-pass filter untuk suara komunikasi lebih bersih
      const raw = ch[i];
      const hp = this.hpAlpha * (this.prevOut + raw - this.prevIn);
      this.prevIn = raw;
      this.prevOut = hp;

      this.acc += hp;
      this.accCount++;
      this.pos += 1;

      if (this.pos >= this.ratio) {
        this.pos -= this.ratio;
        let sample = this.accCount > 0 ? this.acc / this.accCount : hp;
        this.acc = 0;
        this.accCount = 0;

        // Soft limiter (tanh-like) untuk mencegah suara pecah
        if (sample > 0.92 || sample < -0.92) {
          sample = Math.tanh(sample * 1.15);
        }

        this.frame[this.frameIdx++] = sample;
        if (this.frameIdx >= this.frameSize) {
          // Copy buffer agar tidak di-reuse sebelum diterima main thread
          const out = this.frame.slice(0);
          this.port.postMessage(out, [out.buffer]);
          this.frameIdx = 0;
        }
      }
    }
    return true;
  }
}

registerProcessor('mic', MicProcessor);
