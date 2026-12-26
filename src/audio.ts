import { pocket } from "./pocket";

/** Mic, speaker and WAV. Nothing here is ever stored: a clip lives until it has been sent. */

const RATE = 16_000;
const WORKLET = `registerProcessor("tap", class extends AudioWorkletProcessor {
  constructor() { super(); this.buf = new Float32Array(1024); this.n = 0; }
  process([input]) {
    const ch = input[0]; if (!ch) return true;
    for (const v of ch) { this.buf[this.n++] = v; if (this.n === 1024) { this.port.postMessage(this.buf.slice()); this.n = 0; } }
    return true;
  }
});`;

export type Ending = { startWithin: number; silence: number; max: number };
export const ENDINGS = {
  // Someone out of breath can go quiet for well over a second in the middle of the sentence.
  sentence: { startWithin: 7000, silence: 2300, max: 28_000 },
  chat: { startWithin: 4500, silence: 1500, max: 20_000 },
} satisfies Record<string, Ending>;

export class Sound {
  onlevel: (level: number) => void = () => {};
  private onchunk?: (chunk: Float32Array) => void;
  private tap?: AudioWorkletNode;
  private stream?: MediaStream;
  private source?: MediaStreamAudioSourceNode;
  private wake?: WakeLockSentinel;
  private constructor(private ctx: AudioContext, private signal: AbortSignal) {}

  /** Call from a tap or click: browsers only allow sound and mic after one. */
  static async open(signal: AbortSignal, mic: boolean): Promise<Sound> {
    const s = new Sound(new AudioContext(), signal);
    signal.addEventListener("abort", () => s.close(), { once: true });
    await s.ctx.resume();
    if (mic) {
      s.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
      pocket?.start();
      const url = URL.createObjectURL(new Blob([WORKLET], { type: "text/javascript" }));
      await s.ctx.audioWorklet.addModule(url).finally(() => URL.revokeObjectURL(url));
      s.tap = new AudioWorkletNode(s.ctx, "tap", { channelCount: 1, channelCountMode: "explicit" });
      // A port queues messages until it has a handler. Without one from the start, the first turn
      // would open with every silent second since the mic was switched on.
      s.tap.port.onmessage = ({ data }: MessageEvent<Float32Array>) => s.onchunk?.(data);
      // Browsers only run nodes that lead to the speaker, so the mic goes there at zero volume.
      // The source is kept on the object because an unreferenced one can be garbage collected mid-walk.
      s.source = s.ctx.createMediaStreamSource(s.stream);
      s.source.connect(s.tap).connect(new GainNode(s.ctx, { gain: 0 })).connect(s.ctx.destination);
      const lock = () => navigator.wakeLock?.request("screen").then((w) => { s.wake = w; }, () => {});
      lock();
      document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && lock(), { signal });
    }
    if (signal.aborted) { s.close(); signal.throwIfAborted(); }
    return s;
  }

  private close() {
    this.source?.disconnect();
    if (this.stream) pocket?.stop();
    this.stream?.getTracks().forEach((t) => t.stop());
    this.wake?.release().catch(() => {});
    if (this.ctx.state !== "closed") this.ctx.close();
  }

  async play(source: string | ArrayBuffer): Promise<void> {
    let data = source as ArrayBuffer;
    if (typeof source === "string") {
      const res = await fetch(source, { signal: this.signal });
      if (!res.ok) throw new Error("Aunty's voice did not load. Check your connection.");
      data = await res.arrayBuffer();
    }
    const buffer = await this.ctx.decodeAudioData(data);
    this.signal.throwIfAborted();
    const node = new AudioBufferSourceNode(this.ctx, { buffer });
    node.connect(this.ctx.destination);
    await new Promise<void>((done, fail) => {
      node.onended = () => done();
      this.signal.addEventListener("abort", () => fail(this.signal.reason), { once: true });
      node.start();
    });
  }

  private beep() {
    const gain = new GainNode(this.ctx, { gain: 0 }), t = this.ctx.currentTime;
    const osc = new OscillatorNode(this.ctx, { frequency: 740 });
    gain.gain.linearRampToValueAtTime(0.12, t + 0.02);
    gain.gain.linearRampToValueAtTime(0, t + 0.16);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.18);
  }

  /** Records until you stop talking. Null means nobody spoke. */
  async record(end: Ending): Promise<Blob | null> {
    this.beep();
    await this.wait(260);
    const rate = this.ctx.sampleRate, chunkMs = (1024 / rate) * 1000;
    const chunks: Float32Array[] = [];
    let floor = 0.004, loud = 0, quiet = 0, began = -1;
    try {
      await new Promise<void>((done, fail) => {
        this.signal.addEventListener("abort", () => fail(this.signal.reason), { once: true });
        this.onchunk = (data) => {
          chunks.push(data);
          const level = Math.hypot(...data) / Math.sqrt(data.length);
          this.onlevel(level);
          // The floor falls at once and rises slowly, so it follows traffic but not a voice.
          floor = level < floor ? level : Math.min(floor * 1.012, 0.03);
          const speaking = level > Math.max(0.01, floor * 3);
          loud = speaking ? loud + chunkMs : 0;
          quiet = speaking ? 0 : quiet + chunkMs;
          const ms = chunks.length * chunkMs;
          if (began < 0 && loud >= 90) began = Math.max(0, chunks.length - Math.ceil(450 / chunkMs));
          if ((began < 0 && ms > end.startWithin) || (began >= 0 && quiet > end.silence) || (began >= 0 && ms > end.max)) done();
        };
      });
    } finally {
      this.onchunk = undefined;
      this.onlevel(0);
    }
    if (began < 0) return null;
    return toWav(chunks.slice(began), rate);
  }

  wait(ms: number): Promise<void> {
    return new Promise((done, fail) => {
      const stop = () => { clearTimeout(t); fail(this.signal.reason); };
      const t = setTimeout(() => { this.signal.removeEventListener("abort", stop); done(); }, ms);
      if (this.signal.aborted) stop();
      this.signal.addEventListener("abort", stop, { once: true });
    });
  }
}

async function toWav(chunks: Float32Array[], rate: number): Promise<Blob> {
  const length = chunks.length * 1024;
  const input = new AudioBuffer({ length, sampleRate: rate });
  chunks.forEach((c, i) => input.copyToChannel(c as Float32Array<ArrayBuffer>, 0, i * 1024));
  const off = new OfflineAudioContext(1, Math.min(Math.ceil((length / rate) * RATE), 30 * RATE), RATE);
  const node = new AudioBufferSourceNode(off, { buffer: input });
  node.connect(off.destination); node.start();
  return encodeWav((await off.startRendering()).getChannelData(0));
}

export function encodeWav(pcm: Float32Array): Blob {
  const v = new DataView(new ArrayBuffer(44 + pcm.length * 2));
  const text = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF"); v.setUint32(4, 36 + pcm.length * 2, true); text(8, "WAVEfmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  text(36, "data"); v.setUint32(40, pcm.length * 2, true);
  pcm.forEach((s, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 32767, true));
  return new Blob([v.buffer as ArrayBuffer], { type: "audio/wav" });
}
