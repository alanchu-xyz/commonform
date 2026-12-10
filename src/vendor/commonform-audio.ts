/**
 * commonform-audio.ts — CF-03 original procedural sound design for Commonform.
 *
 * Zero dependencies. Zero samples. Everything is synthesized with the Web Audio API.
 * Muted by default; nothing touches the audio hardware until `enable()` is called
 * from inside a user gesture (click / tap / keydown).
 *
 * See README.md for the API summary and integration steps.
 */

export type SfxName =
  | 'click'
  | 'type'
  | 'typewriter'
  | 'stamp'
  | 'reject'
  | 'ascii'
  | 'approve'
  | 'ding';

export type RejectKind = 'trombone' | 'buzzer' | 'squeak';
export type AsciiDirection = 'in' | 'out' | 'glitch';

export interface CommonformAudioOptions {
  /** Master volume 0..1 (default 0.7). */
  volume?: number;
  /** Music mix 0..1 (default 0.8). */
  musicVolume?: number;
  /** SFX mix 0..1 (default 1). */
  sfxVolume?: number;
  /** Initial bureaucratic chaos 0..1 (default 0). */
  chaos?: number;
  /** Start the soundtrack automatically when enable() succeeds (default true). */
  autoMusic?: boolean;
}

export interface AudioState {
  enabled: boolean;
  musicPlaying: boolean;
  volume: number;
  musicVolume: number;
  sfxVolume: number;
  chaos: number;
}

/* ------------------------------------------------------------------ */
/* small helpers                                                       */
/* ------------------------------------------------------------------ */

const mtof = (m: number): number => 440 * Math.pow(2, (m - 69) / 12);
const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const SILENT = 0.0001;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function note(s: string): number {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(s);
  if (!m) throw new Error('bad note ' + s);
  return 12 * (parseInt(m[3], 10) + 1) + PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}

/* ------------------------------------------------------------------ */
/* the composition: "Please Hold (Your Call Is Important To Us)"      */
/* 16 bars, bossa-ish lounge in C, 96 -> 132 bpm as chaos rises.       */
/* ------------------------------------------------------------------ */

interface Chord {
  pc: number;
  q: number[];
}
const MAJ7 = [0, 4, 7, 11];
const DOM7 = [0, 4, 7, 10];
const MIN7 = [0, 3, 7, 10];
const MIN6 = [0, 3, 7, 9];
const ch = (pc: number, q: number[]): Chord => ({ pc, q });

const Cmaj7 = ch(0, MAJ7);
const A7 = ch(9, DOM7);
const Dm7 = ch(2, MIN7);
const G7 = ch(7, DOM7);
const Em7 = ch(4, MIN7);
const Fmaj7 = ch(5, MAJ7);
const Fm6 = ch(5, MIN6);

/** One or two chords per bar (second chord starts on beat 3). */
const BARS: Chord[][] = [
  [Cmaj7], [A7], [Dm7], [G7],
  [Em7], [A7], [Dm7], [G7],
  [Fmaj7], [Fm6], [Cmaj7], [A7],
  [Dm7], [G7], [Cmaj7], [Dm7, G7],
];

/**
 * Melody as [sixteenthStep, note, lengthInSixteenths] per bar.
 * Motif: "da-da DAAA da-da" — a hesitant three-note stammer that is then
 * sequenced down the changes, like being transferred between departments.
 */
const MELODY_SRC: Array<Array<[number, string, number]>> = [
  [[0, 'E5', 2], [3, 'E5', 1], [4, 'G5', 4], [10, 'E5', 2], [12, 'D5', 2]],
  [[0, 'C#5', 2], [3, 'C#5', 1], [4, 'E5', 4], [10, 'C#5', 2], [12, 'B4', 2]],
  [[0, 'D5', 2], [3, 'D5', 1], [4, 'F5', 4], [10, 'A4', 2], [12, 'C5', 2]],
  [[0, 'B4', 3], [4, 'D5', 3], [8, 'F5', 4], [14, 'D5', 2]],
  [[0, 'E5', 2], [3, 'E5', 1], [4, 'G5', 4], [10, 'B5', 2], [12, 'A5', 2]],
  [[0, 'G5', 2], [3, 'E5', 1], [4, 'C#5', 4], [10, 'E5', 2], [12, 'A4', 2]],
  [[0, 'F5', 3], [4, 'A5', 3], [8, 'G5', 2], [10, 'F5', 2], [12, 'E5', 4]],
  [[0, 'D5', 4], [6, 'B4', 2], [8, 'G4', 6]],
  [[0, 'A5', 2], [3, 'A5', 1], [4, 'C6', 4], [10, 'A5', 2], [12, 'G5', 2]],
  [[0, 'Ab5', 2], [3, 'Ab5', 1], [4, 'C6', 4], [10, 'Ab5', 2], [12, 'F5', 2]],
  [[0, 'G5', 4], [4, 'E5', 4], [8, 'C5', 4], [12, 'E5', 4]],
  [[0, 'E5', 2], [2, 'G5', 2], [4, 'E5', 2], [6, 'C#5', 2], [8, 'A4', 8]],
  [[0, 'F5', 2], [3, 'F5', 1], [4, 'A5', 4], [10, 'F5', 2], [12, 'E5', 2]],
  [[0, 'D5', 2], [3, 'D5', 1], [4, 'F5', 4], [10, 'D5', 2], [12, 'B4', 2]],
  [[0, 'C5', 2], [2, 'E5', 2], [4, 'G5', 2], [6, 'E5', 2], [8, 'C6', 8]],
  [[0, 'D5', 2], [2, 'F5', 2], [4, 'A5', 2], [8, 'B4', 2], [10, 'D5', 2], [12, 'F5', 4]],
];
const MELODY: Array<Array<[number, number, number]>> = MELODY_SRC.map((bar) =>
  bar.map(([s, n, l]) => [s, note(n), l] as [number, number, number]),
);

const STEPS_PER_BAR = 16;
const TOTAL_STEPS = BARS.length * STEPS_PER_BAR;
const COMP_STEPS = [0, 3, 6, 10, 13]; // bossa comping
const CLAVE_STEPS = [0, 3, 6, 10, 12]; // 3-2 son clave, played on woodblock when it gets weird

/* ------------------------------------------------------------------ */
/* the engine                                                          */
/* ------------------------------------------------------------------ */

type ACCtor = typeof AudioContext;

export class CommonformAudio {
  private ctx: AudioContext | null = null;
  private noise!: AudioBuffer;
  private master!: GainNode;
  private musicGate!: GainNode;
  private musicDuck!: GainNode;
  private musicOut!: GainNode;
  private musicFilter!: BiquadFilterNode;
  private vibesBus!: GainNode;
  private sfxOut!: GainNode;
  private reverbIn!: GainNode;
  private sfxBus!: GainNode;
  private musicBus!: GainNode;
  private tremLfo: OscillatorNode | null = null;

  private _enabled = false;
  private _volume: number;
  private _musicVol: number;
  private _sfxVol: number;
  private _chaos: number;
  private chaosTarget: number;
  private autoMusic: boolean;

  private musicWanted = false;
  private musicRunning = false;
  private timer: number | null = null;
  private nextTime = 0;
  private step = 0;
  private rng = mulberry32(0xc0ffee);

  private subs = new Set<(s: AudioState) => void>();
  private cleanups: Array<() => void> = [];
  private disposed = false;

  constructor(opts: CommonformAudioOptions = {}) {
    this._volume = clamp01(opts.volume ?? 0.7);
    this._musicVol = clamp01(opts.musicVolume ?? 0.8);
    this._sfxVol = clamp01(opts.sfxVolume ?? 1);
    this._chaos = this.chaosTarget = clamp01(opts.chaos ?? 0);
    this.autoMusic = opts.autoMusic ?? true;
  }

  /* ---------------- public: lifecycle ---------------- */

  /** True when Web Audio exists in this environment. */
  static get supported(): boolean {
    return typeof window !== 'undefined' && !!getACCtor();
  }

  get enabled(): boolean {
    return this._enabled;
  }

  /**
   * Turn audio on. MUST be called synchronously from a user-gesture handler
   * (click / pointerup / touchend / keydown) so iOS and Android unlock the context.
   * Resolves true if sound is running.
   */
  enable(): Promise<boolean> {
    if (this.disposed || !CommonformAudio.supported) return Promise.resolve(false);
    let ctx: AudioContext;
    try {
      ctx = this.init();
      // iOS: play through the speaker even with the ringer switch on silent.
      try {
        const nav = navigator as unknown as { audioSession?: { type: string } };
        if (nav.audioSession) nav.audioSession.type = 'playback';
      } catch { /* optional API */ }
      const resumed = ctx.resume(); // call inside the gesture, before any await
      // Classic iOS unlock: start a one-sample silent buffer inside the gesture.
      const b = ctx.createBuffer(1, 1, 22050);
      const s = ctx.createBufferSource();
      s.buffer = b;
      s.connect(ctx.destination);
      s.start(0);
      this._enabled = true;
      this.rampMaster();
      if (this.autoMusic || this.musicWanted) this.startMusic();
      this.emit();
      return resumed.then(() => ctx.state === 'running').catch(() => false);
    } catch {
      return Promise.resolve(false);
    }
  }

  /** Turn all audio off immediately (fast fade, music stops, context suspends). */
  disable(): void {
    if (!this._enabled || !this.ctx) {
      this._enabled = false;
      return;
    }
    this._enabled = false;
    const ctx = this.ctx;
    this.master.gain.cancelScheduledValues(ctx.currentTime);
    this.master.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
    this.haltScheduler();
    window.setTimeout(() => {
      if (!this._enabled && this.ctx && this.ctx.state === 'running') void this.ctx.suspend().catch(() => {});
    }, 200);
    this.emit();
  }

  /** enable() if off, disable() if on. Call from a gesture handler. */
  toggle(): Promise<boolean> {
    if (this._enabled) {
      this.disable();
      return Promise.resolve(false);
    }
    return this.enable();
  }

  /** Subscribe to state changes (for syncing a mute button). Returns unsubscribe. */
  onChange(cb: (s: AudioState) => void): () => void {
    this.subs.add(cb);
    return () => this.subs.delete(cb);
  }

  getState(): AudioState {
    return {
      enabled: this._enabled,
      musicPlaying: this.musicRunning,
      volume: this._volume,
      musicVolume: this._musicVol,
      sfxVolume: this._sfxVol,
      chaos: this.chaosTarget,
    };
  }

  /** Release everything: timers, listeners, nodes, AudioContext. Instance is unusable afterwards. */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this._enabled = false;
    this.haltScheduler();
    this.cleanups.forEach((f) => f());
    this.cleanups = [];
    try { this.tremLfo?.stop(); } catch { /* already stopped */ }
    const ctx = this.ctx;
    this.ctx = null;
    if (ctx) {
      try { this.master.disconnect(); } catch { /* noop */ }
      void ctx.close().catch(() => {});
    }
    this.subs.clear();
  }

  /* ---------------- public: mix ---------------- */

  setVolume(v: number): void {
    this._volume = clamp01(v);
    this.rampMaster();
    this.emit();
  }
  getVolume(): number {
    return this._volume;
  }
  setMusicVolume(v: number): void {
    this._musicVol = clamp01(v);
    if (this.ctx) this.musicOut.gain.setTargetAtTime(this._musicVol * 0.9, this.ctx.currentTime, 0.03);
    this.emit();
  }
  setSfxVolume(v: number): void {
    this._sfxVol = clamp01(v);
    if (this.ctx) this.sfxOut.gain.setTargetAtTime(this._sfxVol, this.ctx.currentTime, 0.03);
    this.emit();
  }

  /* ---------------- public: soundtrack ---------------- */

  /** Start the looping soundtrack (no-op until enabled). */
  startMusic(): void {
    this.musicWanted = true;
    if (!this._enabled || !this.ctx || this.musicRunning) return;
    const ctx = this.ctx;
    this.musicRunning = true;
    this.step = 0;
    this.nextTime = ctx.currentTime + 0.08;
    this.musicGate.gain.cancelScheduledValues(ctx.currentTime);
    this.musicGate.gain.setValueAtTime(this.musicGate.gain.value, ctx.currentTime);
    this.musicGate.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.8);
    this.timer = window.setInterval(() => this.pump(), 25);
    this.emit();
  }

  stopMusic(): void {
    this.musicWanted = false;
    if (!this.musicRunning || !this.ctx) return;
    const ctx = this.ctx;
    this.musicGate.gain.cancelScheduledValues(ctx.currentTime);
    this.musicGate.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
    this.haltScheduler();
    this.emit();
  }

  /**
   * Bureaucratic chaos 0..1. Smoothly escalates the soundtrack:
   * 0.0 calm waiting room · 0.1 brushes · 0.3 kick + shaker · 0.35 wrong notes
   * · 0.45 claves · 0.55 doubled, detuned vibes · 0.6 desk bell · 0.7 grace-note
   * panic · 0.75 typewriters in the walls · 0.85 stamp on every 3 · tempo 92→132.
   */
  setChaos(level: number): void {
    this.chaosTarget = clamp01(level);
    this.emit();
  }
  getChaos(): number {
    return this.chaosTarget;
  }
  bumpChaos(delta: number): void {
    this.setChaos(this.chaosTarget + delta);
  }

  /* ---------------- public: sound effects ---------------- */

  /** Generic trigger by name, e.g. audio.play('stamp'). */
  play(name: SfxName, arg?: unknown): void {
    switch (name) {
      case 'click': return this.click();
      case 'type': return this.type();
      case 'typewriter': return void this.typewriter(typeof arg === 'number' ? arg : undefined);
      case 'stamp': return this.stamp();
      case 'reject': return this.reject(arg as RejectKind | undefined);
      case 'ascii': return this.ascii(arg as AsciiDirection | undefined);
      case 'approve': return this.approve();
      case 'ding': return this.ding();
    }
  }

  /** Satisfying mechanical switch: press + release. */
  click(): void {
    const t = this.sfxTime();
    if (t === null) return;
    this.clickAt(t, this.sfxBus, 1);
  }

  /** One typewriter keystroke (hook to keydown for live typing). */
  type(): void {
    const t = this.sfxTime();
    if (t === null) return;
    this.keyAt(t, this.sfxBus, 1);
  }

  /**
   * A burst of typewriter keystrokes ending with the carriage-return bell.
   * @returns duration in seconds.
   */
  typewriter(chars = 14, carriageReturn = true): number {
    const t0 = this.sfxTime();
    if (t0 === null) return 0;
    let t = t0;
    for (let i = 0; i < chars; i++) {
      this.keyAt(t, this.sfxBus, i % 5 === 4 ? 0.6 : 0.9 + this.rng() * 0.2);
      t += 0.055 + this.rng() * 0.07;
    }
    if (carriageReturn) {
      t += 0.08;
      this.carriageAt(t, this.sfxBus);
      t += 0.45;
    }
    return t - t0;
  }

  /** Heavy rubber-and-iron official stamp impact. */
  stamp(): void {
    const t = this.sfxTime();
    if (t === null) return;
    this.stampAt(t, this.sfxBus, 1, true);
  }

  /** Comedic rejection. 'trombone' (default): buzzer + sad trombone. */
  reject(kind: RejectKind = 'trombone'): void {
    const t = this.sfxTime();
    if (t === null || !this.ctx) return;
    if (kind === 'buzzer') {
      this.buzzerAt(t, 0.5);
      this.buzzerAt(t + 0.6, 0.5);
    } else if (kind === 'squeak') {
      this.squeakAt(t);
    } else {
      this.buzzerAt(t, 0.3);
      this.tromboneAt(t + 0.34);
      this.duckMusic(0.35, 2.2);
    }
  }

  /** ASCII screen transition: dot-matrix blips + print-head zip. */
  ascii(direction: AsciiDirection = 'in'): void {
    const t = this.sfxTime();
    if (t === null) return;
    this.asciiAt(t, direction);
  }

  /** Excessively triumphant approval fanfare (~6 s, ducks the soundtrack). */
  approve(): void {
    const t = this.sfxTime();
    if (t === null) return;
    this.fanfareAt(t + 0.02);
    this.duckMusic(0.12, 6.3);
  }

  /** Small desk-bell ding (handy for "new item in your queue"). */
  ding(): void {
    const t = this.sfxTime();
    if (t === null) return;
    this.bellAt(t, this.sfxBus, 1319, 0.5, 1.1);
  }

  /* ---------------- public: DOM conveniences ---------------- */

  /** Auto-click sound on buttons inside `root`. Returns a detach function. */
  attachButtonClicks(
    root: Document | HTMLElement = document,
    selector = 'button, [role="button"], input[type="button"], input[type="submit"], .btn',
  ): () => void {
    const fn = (e: Event): void => {
      const el = e.target as Element | null;
      const hit = el && 'closest' in el ? el.closest(selector) : null;
      if (hit && !(hit as HTMLButtonElement).disabled && !hit.hasAttribute('data-no-click-sound')) this.click();
    };
    root.addEventListener('pointerdown', fn, true);
    const off = (): void => root.removeEventListener('pointerdown', fn, true);
    this.cleanups.push(off);
    return off;
  }

  /** Typewriter keystrokes on text inputs / textareas inside `root`. Returns detach. */
  attachTyping(
    root: Document | HTMLElement = document,
    selector = 'input[type="text"], input:not([type]), input[type="search"], input[type="email"], textarea',
  ): () => void {
    const fn = (e: Event): void => {
      const ev = e as KeyboardEvent;
      const el = ev.target as Element | null;
      if (!el || !('matches' in el) || !el.matches(selector)) return;
      if (ev.key === 'Enter') this.carriage();
      else if (ev.key.length === 1 || ev.key === 'Backspace') this.type();
    };
    root.addEventListener('keydown', fn, true);
    const off = (): void => root.removeEventListener('keydown', fn, true);
    this.cleanups.push(off);
    return off;
  }

  /** Carriage-return bell on its own. */
  carriage(): void {
    const t = this.sfxTime();
    if (t === null) return;
    this.carriageAt(t, this.sfxBus);
  }

  /* ================================================================== */
  /* internals: graph                                                    */
  /* ================================================================== */

  private init(): AudioContext {
    if (this.ctx) return this.ctx;
    const Ctor = getACCtor()!;
    const ctx = new Ctor({ latencyHint: 'interactive' });
    this.ctx = ctx;

    // noise buffer
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    const r = mulberry32(1337);
    for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;

    // master chain: master -> compressor -> out
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 5;
    comp.attack.value = 0.004;
    comp.release.value = 0.22;
    this.master.connect(comp).connect(ctx.destination);

    // reverb (generated impulse)
    const verb = ctx.createConvolver();
    verb.buffer = this.makeImpulse(1.7);
    this.reverbIn = ctx.createGain();
    this.reverbIn.gain.value = 1;
    const verbOut = ctx.createGain();
    verbOut.gain.value = 0.55;
    this.reverbIn.connect(verb).connect(verbOut).connect(this.master);

    // music
    this.musicBus = ctx.createGain();
    this.vibesBus = ctx.createGain();
    this.vibesBus.gain.value = 0.8;
    this.musicFilter = ctx.createBiquadFilter();
    this.musicFilter.type = 'lowpass';
    this.musicFilter.frequency.value = 2400;
    this.musicFilter.Q.value = 0.4;
    this.musicDuck = ctx.createGain();
    this.musicGate = ctx.createGain();
    this.musicGate.gain.value = 0;
    this.musicOut = ctx.createGain();
    this.musicOut.gain.value = this._musicVol * 0.9;
    this.vibesBus.connect(this.musicBus);
    this.musicBus
      .connect(this.musicFilter)
      .connect(this.musicDuck)
      .connect(this.musicGate)
      .connect(this.musicOut)
      .connect(this.master);
    const musicSend = ctx.createGain();
    musicSend.gain.value = 0.28;
    this.musicFilter.connect(musicSend).connect(this.reverbIn);

    // shared tremolo for vibes
    this.tremLfo = ctx.createOscillator();
    this.tremLfo.frequency.value = 5.2;
    const tremDepth = ctx.createGain();
    tremDepth.gain.value = 0.22;
    this.tremLfo.connect(tremDepth).connect(this.vibesBus.gain);
    this.tremLfo.start();

    // sfx
    this.sfxBus = ctx.createGain();
    this.sfxOut = ctx.createGain();
    this.sfxOut.gain.value = this._sfxVol;
    this.sfxBus.connect(this.sfxOut).connect(this.master);
    const sfxSend = ctx.createGain();
    sfxSend.gain.value = 0.16;
    this.sfxBus.connect(sfxSend).connect(this.reverbIn);

    // robustness: iOS interruptions, tab visibility, re-unlock on any gesture
    const kick = (): void => {
      if (this._enabled && this.ctx && this.ctx.state !== 'running' && (document.visibilityState ?? 'visible') === 'visible') {
        void this.ctx.resume().catch(() => {});
      }
    };
    const onVis = (): void => {
      if (!this.ctx) return;
      if (document.visibilityState === 'hidden') {
        if (this._enabled) void this.ctx.suspend().catch(() => {});
      } else kick();
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pointerdown', kick, true);
    window.addEventListener('touchend', kick, true);
    window.addEventListener('keydown', kick, true);
    this.cleanups.push(() => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pointerdown', kick, true);
      window.removeEventListener('touchend', kick, true);
      window.removeEventListener('keydown', kick, true);
    });
    return ctx;
  }

  private makeImpulse(seconds: number): AudioBuffer {
    const ctx = this.ctx!;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    const r = mulberry32(99);
    for (let c = 0; c < 2; c++) {
      const data = buf.getChannelData(c);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        lp += (r() * 2 - 1 - lp) * 0.35; // darken
        data[i] = lp * Math.pow(1 - i / len, 2.6);
      }
    }
    return buf;
  }

  private rampMaster(): void {
    if (!this.ctx) return;
    const g = this._enabled ? this._volume * this._volume * 0.95 : 0;
    this.master.gain.cancelScheduledValues(this.ctx.currentTime);
    this.master.gain.setTargetAtTime(g, this.ctx.currentTime, 0.03);
  }

  private emit(): void {
    if (!this.subs.size) return;
    const s = this.getState();
    this.subs.forEach((cb) => cb(s));
  }

  /** Returns a start time for an SFX or null if audio is off. */
  private sfxTime(): number | null {
    if (!this._enabled || !this.ctx || this.disposed) return null;
    if (this.ctx.state === 'suspended' || (this.ctx.state as string) === 'interrupted') void this.ctx.resume().catch(() => {});
    return this.ctx.currentTime + 0.005;
  }

  private duckMusic(amount: number, holdSeconds: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const g = this.musicDuck.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(amount, t, 0.04);
    g.setTargetAtTime(1, t + holdSeconds, 0.5);
  }

  /* ---------------- tiny synthesis kit ---------------- */

  private osc(type: OscillatorType, f: number, t: number, end: number, detune = 0): OscillatorNode {
    const o = this.ctx!.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (detune) o.detune.value = detune;
    o.start(t);
    o.stop(end);
    return o;
  }

  private gain(v = 1): GainNode {
    const g = this.ctx!.createGain();
    g.gain.value = v;
    return g;
  }

  /** percussive envelope */
  private pluck(p: AudioParam, t: number, peak: number, attack: number, end: number): void {
    p.setValueAtTime(SILENT, t);
    p.exponentialRampToValueAtTime(Math.max(peak, SILENT * 2), t + attack);
    p.exponentialRampToValueAtTime(SILENT, end);
  }

  /** sustained (brass) envelope */
  private swell(p: AudioParam, t: number, peak: number, attack: number, dur: number, release: number): void {
    p.setValueAtTime(0, t);
    p.linearRampToValueAtTime(peak, t + attack);
    p.linearRampToValueAtTime(peak * 0.8, t + dur);
    p.linearRampToValueAtTime(0, t + dur + release);
  }

  private noiseBurst(
    dest: AudioNode, t: number, dur: number, type: BiquadFilterType,
    freq: number, q: number, peak: number, attack = 0.001,
  ): BiquadFilterNode {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    f.Q.value = q;
    const g = ctx.createGain();
    this.pluck(g.gain, t, peak, attack, t + dur);
    src.connect(f).connect(g).connect(dest);
    src.start(t, this.rng() * 1.5);
    src.stop(t + dur + 0.02);
    return f;
  }

  /* ================================================================== */
  /* internals: sound effects                                            */
  /* ================================================================== */

  private clickAt(t: number, dest: AudioNode, vel: number): void {
    const j = 1 + (this.rng() - 0.5) * 0.12;
    // press: plastic snap + housing thunk
    this.noiseBurst(dest, t, 0.014, 'bandpass', 3300 * j, 1.3, 0.38 * vel);
    this.noiseBurst(dest, t, 0.006, 'highpass', 6500, 0.7, 0.14 * vel);
    const th = this.gain();
    const o = this.osc('sine', 230 * j, t, t + 0.07);
    o.frequency.exponentialRampToValueAtTime(85, t + 0.05);
    this.pluck(th.gain, t, 0.4 * vel, 0.001, t + 0.06);
    o.connect(th).connect(dest);
    // release: lighter, higher
    const t2 = t + 0.06;
    this.noiseBurst(dest, t2, 0.01, 'bandpass', 4300 * j, 1.1, 0.2 * vel);
    const th2 = this.gain();
    const o2 = this.osc('sine', 170 * j, t2, t2 + 0.04);
    o2.frequency.exponentialRampToValueAtTime(100, t2 + 0.03);
    this.pluck(th2.gain, t2, 0.13 * vel, 0.001, t2 + 0.035);
    o2.connect(th2).connect(dest);
  }

  private keyAt(t: number, dest: AudioNode, vel: number): void {
    const j = 1 + (this.rng() - 0.5) * 0.3;
    this.noiseBurst(dest, t, 0.02, 'bandpass', 1900 * j, 1.5, 0.34 * vel);
    this.noiseBurst(dest, t + 0.004, 0.012, 'highpass', 5000, 0.8, 0.12 * vel);
    const th = this.gain();
    const o = this.osc('triangle', 150 * j, t, t + 0.05);
    o.frequency.exponentialRampToValueAtTime(75, t + 0.035);
    this.pluck(th.gain, t, 0.28 * vel, 0.001, t + 0.045);
    o.connect(th).connect(dest);
    if (this.rng() < 0.3) {
      // typebar strikes the platen: tiny metallic tink
      const tg = this.gain();
      const to = this.osc('sine', 3600 * j, t + 0.003, t + 0.05);
      this.pluck(tg.gain, t + 0.003, 0.05 * vel, 0.001, t + 0.04);
      to.connect(tg).connect(dest);
    }
  }

  private bellAt(t: number, dest: AudioNode, f: number, peak: number, ring: number): void {
    const partials: Array<[number, number, number]> = [[1, 1, 1], [2.76, 0.45, 0.6], [5.4, 0.2, 0.35], [8.9, 0.1, 0.2]];
    for (const [ratio, amp, life] of partials) {
      const g = this.gain();
      const o = this.osc('sine', f * ratio, t, t + ring * life + 0.1);
      this.pluck(g.gain, t, peak * amp * 0.5, 0.002, t + ring * life);
      o.connect(g).connect(dest);
    }
  }

  /** typewriter carriage return: zip slide + bell */
  private carriageAt(t: number, dest: AudioNode): void {
    const f = this.noiseBurst(dest, t - 0.2, 0.22, 'bandpass', 500, 2.5, 0.07, 0.04);
    f.frequency.setValueAtTime(500, t - 0.2);
    f.frequency.exponentialRampToValueAtTime(2400, t);
    this.noiseBurst(dest, t, 0.02, 'lowpass', 900, 1, 0.25); // stop thunk
    this.bellAt(t + 0.01, dest, 2093, 0.5, 1.0);
  }

  private stampAt(t: number, dest: AudioNode, vel: number, full: boolean): void {
    // body thud
    const body = this.gain();
    const bo = this.osc('sine', 105, t, t + 0.6);
    bo.frequency.exponentialRampToValueAtTime(36, t + 0.28);
    this.pluck(body.gain, t, 1.0 * vel, 0.002, t + 0.5);
    bo.connect(body).connect(dest);
    // wooden knock
    const wk = this.gain();
    const wo = this.osc('triangle', 260, t, t + 0.1);
    wo.frequency.exponentialRampToValueAtTime(130, t + 0.07);
    this.pluck(wk.gain, t, 0.45 * vel, 0.001, t + 0.08);
    wo.connect(wk).connect(dest);
    // rubber slap + desk
    this.noiseBurst(dest, t, 0.09, 'lowpass', 1700, 0.8, 0.8 * vel);
    this.noiseBurst(dest, t, 0.04, 'bandpass', 900, 1.2, 0.5 * vel);
    if (!full) return;
    // sub rumble through the floor
    this.noiseBurst(dest, t, 0.55, 'lowpass', 180, 0.7, 0.35 * vel, 0.005);
    // rebound ka-chunk
    const t2 = t + 0.1;
    const rb = this.gain();
    const ro = this.osc('sine', 78, t2, t2 + 0.15);
    ro.frequency.exponentialRampToValueAtTime(48, t2 + 0.1);
    this.pluck(rb.gain, t2, 0.25 * vel, 0.002, t2 + 0.12);
    ro.connect(rb).connect(dest);
    // paper flutter settling
    this.noiseBurst(dest, t + 0.07, 0.18, 'highpass', 3200, 0.6, 0.06, 0.02);
  }

  private buzzerAt(t: number, dur: number): void {
    const ctx = this.ctx!;
    const g = this.gain(0);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1100;
    this.swell(g.gain, t, 0.3, 0.008, dur, 0.04);
    for (const [type, f] of [['sawtooth', 110], ['square', 116.5], ['sawtooth', 220.6]] as Array<[OscillatorType, number]>) {
      this.osc(type, f, t, t + dur + 0.1).connect(lp);
    }
    lp.connect(g).connect(this.sfxBus);
  }

  private tromboneAt(t: number): void {
    const ctx = this.ctx!;
    // wah-wah-wah-waaaah: Bb3 A3 Ab3 G3 (slide down + vibrato)
    const seq: Array<[number, number, number]> = [[58, 0.3, 0.34], [57, 0.3, 0.34], [56, 0.3, 0.34], [55, 1.1, 0]];
    let tt = t;
    seq.forEach(([m, dur], i) => {
      const last = i === seq.length - 1;
      const f = mtof(m);
      const g = this.gain(0);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.Q.value = 3;
      lp.frequency.setValueAtTime(300, tt);
      lp.frequency.linearRampToValueAtTime(1700, tt + 0.1);
      lp.frequency.exponentialRampToValueAtTime(last ? 320 : 600, tt + dur);
      this.swell(g.gain, tt, 0.34, 0.025, dur * 0.85, 0.06);
      const os = [this.osc('sawtooth', f, tt, tt + dur + 0.15, -6), this.osc('sawtooth', f, tt, tt + dur + 0.15, 6)];
      os.forEach((o) => o.connect(lp));
      if (last) {
        for (const o of os) {
          o.frequency.setValueAtTime(f, tt + 0.2);
          o.frequency.exponentialRampToValueAtTime(f * 0.88, tt + dur);
        }
        const lfo = this.osc('sine', 5.5, tt, tt + dur + 0.15);
        const depth = this.gain(f * 0.012);
        lfo.connect(depth);
        for (const o of os) depth.connect(o.frequency);
      }
      lp.connect(g).connect(this.sfxBus);
      tt += dur + 0.04;
    });
  }

  private squeakAt(t: number): void {
    // slide-whistle fall + boing + tiny thud
    const g = this.gain();
    const o = this.osc('sine', 1500, t, t + 0.7);
    o.frequency.exponentialRampToValueAtTime(260, t + 0.6);
    const lfo = this.osc('sine', 14, t, t + 0.7);
    const d = this.gain(30);
    lfo.connect(d).connect(o.frequency);
    this.swell(g.gain, t, 0.3, 0.01, 0.55, 0.1);
    o.connect(g).connect(this.sfxBus);
    const t2 = t + 0.62;
    const th = this.gain();
    const to = this.osc('sine', 120, t2, t2 + 0.2);
    to.frequency.exponentialRampToValueAtTime(50, t2 + 0.15);
    this.pluck(th.gain, t2, 0.6, 0.002, t2 + 0.18);
    to.connect(th).connect(this.sfxBus);
  }

  private asciiAt(t: number, dir: AsciiDirection): void {
    const ctx = this.ctx!;
    const dur = dir === 'glitch' ? 0.35 : 0.55;
    const n = dir === 'glitch' ? 14 : 22;
    const scale = [0, 2, 4, 7, 9]; // C major pentatonic
    // print-head zip
    const zip = this.noiseBurst(this.sfxBus, t, dur, 'bandpass', 600, 3, 0.07, dir === 'out' ? 0.3 : 0.02);
    zip.frequency.setValueAtTime(dir === 'out' ? 5200 : 500, t);
    zip.frequency.exponentialRampToValueAtTime(dir === 'out' ? 450 : 5200, t + dur);
    for (let i = 0; i < n; i++) {
      const bt = t + (i / n) * dur + this.rng() * 0.008;
      let idx = dir === 'in' ? i : dir === 'out' ? n - 1 - i : Math.floor(this.rng() * 12);
      idx = Math.floor((idx * 10) / n) + (dir === 'glitch' ? 0 : Math.floor(this.rng() * 2));
      const m = 72 + scale[idx % 5] + 12 * Math.floor(idx / 5) - (dir === 'glitch' ? 12 : 0);
      const g = this.gain();
      const o = this.osc(i % 3 === 0 ? 'square' : 'triangle', mtof(m), bt, bt + 0.04);
      this.pluck(g.gain, bt, 0.07, 0.001, bt + 0.028);
      o.connect(g).connect(this.sfxBus);
      if (i % 2 === 0) this.noiseBurst(this.sfxBus, bt, 0.01, 'highpass', 6000, 0.7, 0.05);
    }
    if (dir === 'in') this.bellAt(t + dur, this.sfxBus, 2637, 0.2, 0.5); // little "ready" ping
    if (dir === 'out') {
      const g = this.gain();
      const o = this.osc('sine', 600, t + dur, t + dur + 0.2);
      o.frequency.exponentialRampToValueAtTime(110, t + dur + 0.12);
      this.pluck(g.gain, t + dur, 0.18, 0.002, t + dur + 0.12);
      o.connect(g).connect(this.sfxBus);
    }
    void ctx;
  }

  private brassAt(t: number, m: number, dur: number, vel: number, dest: AudioNode): void {
    const ctx = this.ctx!;
    const f = mtof(m);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 1.2;
    lp.frequency.setValueAtTime(f * 1.5, t);
    lp.frequency.linearRampToValueAtTime(Math.min(f * 7, 9000), t + 0.07);
    lp.frequency.linearRampToValueAtTime(f * 4, t + dur);
    const g = this.gain(0);
    this.swell(g.gain, t, 0.16 * vel, 0.025, dur, 0.12);
    for (const dt of [-9, 0, 9]) this.osc('sawtooth', f, t, t + dur + 0.2, dt).connect(lp);
    lp.connect(g).connect(dest);
  }

  private timpAt(t: number, f: number, vel: number): void {
    const g = this.gain();
    const o = this.osc('sine', f * 1.6, t, t + 0.9);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.08);
    this.pluck(g.gain, t, 0.9 * vel, 0.002, t + 0.7);
    o.connect(g).connect(this.sfxBus);
    this.noiseBurst(this.sfxBus, t, 0.05, 'lowpass', 1200, 0.8, 0.35 * vel);
  }

  /** The Fanfare. Intentionally too much. */
  private fanfareAt(t: number): void {
    const beat = 0.24;
    // timpani roll that accelerates, then a hit
    const rollEnd = 0.8;
    let rt = 0;
    let k = 0;
    while (rt < rollEnd) {
      this.timpAt(t + rt, k % 2 ? 98 : 65.4, 0.3 + (rt / rollEnd) * 0.7);
      rt += 0.09 - (rt / rollEnd) * 0.05;
      k++;
    }
    const start = t + rollEnd;
    // "da-da-da DAAA" stated three times, each a whole step higher (the key change is the joke)
    const motif: Array<[number, number, number]> = [[0, 67, 0.5], [0.5, 67, 0.5], [1, 67, 0.5], [1.5, 72, 2.3]];
    for (let s = 0; s < 3; s++) {
      const shift = s * 2;
      const st = start + s * 4 * beat;
      for (const [b, m, d] of motif) {
        const nt = st + b * beat;
        for (const off of [0, -12, -5]) this.brassAt(nt, m + shift + off, d * beat * 0.96, off === 0 ? 1 : 0.7, this.sfxBus);
      }
      this.timpAt(st, 65.4 * Math.pow(2, shift / 12), 0.8);
      this.timpAt(st + 1.5 * beat, 65.4 * Math.pow(2, shift / 12), 1);
    }
    // the run: E major arpeggio up two octaves
    const runStart = start + 12 * beat;
    const run = [64, 68, 71, 76, 80, 83, 88, 92];
    run.forEach((m, i) => {
      const nt = runStart + i * 0.06;
      this.brassAt(nt, m - 12, 0.25, 0.6, this.sfxBus);
      const g = this.gain();
      const o = this.osc('triangle', mtof(m + 12), nt, nt + 0.5);
      this.pluck(g.gain, nt, 0.12, 0.002, nt + 0.4);
      o.connect(g).connect(this.sfxBus);
    });
    // final chord: E major, six brass voices, timpani, crash, sparkle, sub
    const fin = runStart + run.length * 0.06 + 0.04;
    for (const m of [40, 52, 56, 59, 64, 68, 71, 76, 80]) this.brassAt(fin, m, 1.9, 1.0, this.sfxBus);
    this.timpAt(fin, 82.4, 1);
    this.timpAt(fin + 0.12, 82.4, 0.8);
    this.noiseBurst(this.sfxBus, fin, 2.2, 'highpass', 5200, 0.6, 0.22, 0.004); // cymbal crash
    this.noiseBurst(this.sfxBus, fin, 0.8, 'bandpass', 9000, 0.9, 0.12, 0.004);
    const sub = this.gain();
    const so = this.osc('sine', 41.2, fin, fin + 2.4);
    this.swell(sub.gain, fin, 0.5, 0.01, 1.8, 0.5);
    so.connect(sub).connect(this.sfxBus);
    // confetti sparkle
    for (let i = 0; i < 18; i++) {
      const st = fin + 0.05 + i * 0.09 + this.rng() * 0.05;
      const sf = mtof(88 + [0, 4, 7, 11, 12][Math.floor(this.rng() * 5)] + Math.floor(this.rng() * 2) * 12 - 12);
      const g = this.gain();
      const o = this.osc('sine', sf, st, st + 0.3);
      this.pluck(g.gain, st, 0.07, 0.002, st + 0.25);
      o.connect(g).connect(this.sfxBus);
    }
    this.bellAt(fin + 0.05, this.sfxBus, 2637, 0.4, 2.0);
  }

  /* ================================================================== */
  /* internals: the soundtrack                                           */
  /* ================================================================== */

  private haltScheduler(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    this.musicRunning = false;
  }

  private pump(): void {
    const ctx = this.ctx;
    if (!ctx || !this._enabled || !this.musicRunning) return;
    if (ctx.state !== 'running') return;
    if (this.nextTime < ctx.currentTime - 0.4) this.nextTime = ctx.currentTime + 0.05; // tab was throttled
    while (this.nextTime < ctx.currentTime + 0.2) {
      this._chaos += (this.chaosTarget - this._chaos) * 0.06;
      const sixteenth = 60 / (92 + this._chaos * 40) / 4;
      const swing = (this.step & 1 ? sixteenth * (0.16 - this._chaos * 0.1) : 0);
      const drunk = (this.rng() - 0.5) * this._chaos * 0.012;
      this.scheduleStep(this.step, this.nextTime + swing + Math.max(drunk, -swing), sixteenth);
      this.nextTime += sixteenth;
      this.step = (this.step + 1) % TOTAL_STEPS;
    }
  }

  private scheduleStep(step: number, t: number, sixteenth: number): void {
    const bar = Math.floor(step / STEPS_PER_BAR);
    const s = step % STEPS_PER_BAR;
    const c = this._chaos;
    const rng = this.rng;
    const list = BARS[bar];
    const chord = list.length > 1 && s >= 8 ? list[1] : list[0];
    const nextBar = BARS[(bar + 1) % BARS.length];
    const nextChord = nextBar[0];
    const beat = sixteenth * 4;
    const mb = this.musicBus;

    // warmth opens up as things get frantic
    if (s === 0) this.musicFilter.frequency.setTargetAtTime(2300 + c * 4800, t, 0.3);

    // ---- walking bossa bass
    const root = 36 + chord.pc;
    if (s === 0) this.bassAt(t, root, beat * 1.3, 0.9, mb);
    else if (s === 6) this.bassAt(t, root + 7, beat * 0.9, 0.6, mb);
    else if (s === 8) this.bassAt(t, root, beat * 1.0, 0.75, mb);
    else if (s === 14) {
      const target = 36 + nextChord.pc;
      this.bassAt(t, target === root ? root + 7 : target - 1, beat * 0.6, 0.55, mb);
    }

    // ---- electric piano comping
    if (COMP_STEPS.includes(s) || (list.length > 1 && s === 8)) {
      const vel = s === 0 || s === 8 ? 0.8 : 0.55;
      const voicing = [chord.q[1], chord.q[2], chord.q[3], 14].map((iv) => {
        let m = 60 + chord.pc + iv;
        while (m > 71) m -= 12;
        while (m < 56) m += 12;
        return m;
      });
      voicing.forEach((m, i) => this.epianoAt(t + i * 0.006, m, beat * 0.75, vel * (1 - i * 0.08), mb, (rng() - 0.5) * c * 50));
    }

    // ---- vibraphone melody (with escalating mischief)
    for (const [ms, m0, len] of MELODY[bar]) {
      if (ms !== s) continue;
      let m = m0;
      if (c > 0.35 && rng() < (c - 0.35) * 0.5) m += [-2, -1, 1, 2, -1, 1][Math.floor(rng() * 6)];
      const dur = len * sixteenth * 0.95;
      const dt = (rng() - 0.5) * c * 40;
      if (c > 0.7 && rng() < 0.35) this.vibesAt(t - sixteenth * 0.5, m - 1, sixteenth * 0.4, 0.45, dt);
      this.vibesAt(t, m, dur, 0.9, dt);
      if (c > 0.55) this.vibesAt(t + 0.012, m + 12, dur, 0.4, dt + 18); // doubled, detuned: committee melody
    }

    // ---- percussion layers
    if (c > 0.08 && s % 2 === 0) this.hatAt(t, s % 4 === 2 ? 0.5 : 0.3, mb);
    if (c > 0.25) this.shakerAt(t, [0, 2, 4, 6, 8, 10, 12, 14].includes(s) ? 0.5 : 0.28, mb);
    if (c > 0.3 && (s === 0 || s === 6 || s === 8 || s === 14)) this.kickAt(t, s === 0 ? 0.7 : 0.45, mb);
    if (c > 0.45 && CLAVE_STEPS.includes(s)) this.woodAt(t, 0.6 + c * 0.3, mb, s === 0 ? 2300 : 1900);
    if (c > 0.6 && s === 0 && bar % 4 === 0) this.bellAt(t, mb, 1568, 0.35, 0.9); // "NEXT!"
    if (c > 0.75 && rng() < (c - 0.7) * 1.4) this.keyAt(t, mb, 0.35 + rng() * 0.3); // typewriters in the walls
    if (c > 0.85 && s === 8) this.stampAt(t, mb, 0.55, false); // heavy hands on beat 3
  }

  private bassAt(t: number, m: number, dur: number, vel: number, dest: AudioNode): void {
    const ctx = this.ctx!;
    const f = mtof(m);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(700, t);
    lp.frequency.exponentialRampToValueAtTime(200, t + dur);
    const g = this.gain();
    this.pluck(g.gain, t, 0.5 * vel, 0.006, t + dur + 0.1);
    this.osc('triangle', f, t, t + dur + 0.15).connect(lp);
    const sub = this.osc('sine', f, t, t + dur + 0.15);
    sub.connect(lp);
    lp.connect(g).connect(dest);
  }

  private epianoAt(t: number, m: number, dur: number, vel: number, dest: AudioNode, detune: number): void {
    const f = mtof(m);
    const end = t + dur + 0.45;
    const car = this.osc('sine', f, t, end, detune);
    const mod = this.osc('sine', f, t, end, detune);
    const mg = this.gain();
    mg.gain.setValueAtTime(f * (0.7 + vel * 1.4), t);
    mg.gain.exponentialRampToValueAtTime(f * 0.12, t + 0.35);
    mod.connect(mg).connect(car.frequency);
    const tine = this.osc('sine', f * 14, t, t + 0.1, detune);
    const tg = this.gain();
    this.pluck(tg.gain, t, 0.03 * vel, 0.001, t + 0.07);
    tine.connect(tg);
    const g = this.gain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.2 * vel, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.07 * vel, t + 0.3);
    g.gain.setValueAtTime(0.07 * vel, t + dur);
    g.gain.exponentialRampToValueAtTime(SILENT, end);
    car.connect(g);
    tg.connect(g);
    g.connect(dest);
  }

  private vibesAt(t: number, m: number, dur: number, vel: number, detune: number): void {
    const f = mtof(m);
    const ring = Math.max(dur * 1.4, 0.5);
    const end = t + ring + 0.1;
    const g = this.gain();
    this.pluck(g.gain, t, 0.26 * vel, 0.003, t + ring);
    this.osc('sine', f, t, end, detune).connect(g);
    const h = this.gain();
    this.pluck(h.gain, t, 0.07 * vel, 0.002, t + 0.18);
    this.osc('sine', f * 4.02, t, t + 0.25, detune).connect(h);
    h.connect(g);
    g.connect(this.vibesBus);
  }

  private hatAt(t: number, vel: number, dest: AudioNode): void {
    this.noiseBurst(dest, t, 0.04 + vel * 0.04, 'highpass', 7500, 0.7, 0.07 * vel);
  }
  private shakerAt(t: number, vel: number, dest: AudioNode): void {
    this.noiseBurst(dest, t, 0.05, 'bandpass', 5200, 1.1, 0.06 * vel, 0.008);
  }
  private kickAt(t: number, vel: number, dest: AudioNode): void {
    const g = this.gain();
    const o = this.osc('sine', 120, t, t + 0.3);
    o.frequency.exponentialRampToValueAtTime(46, t + 0.1);
    this.pluck(g.gain, t, 0.55 * vel, 0.002, t + 0.22);
    o.connect(g).connect(dest);
  }
  private woodAt(t: number, vel: number, dest: AudioNode, f: number): void {
    const g = this.gain();
    const o = this.osc('sine', f, t, t + 0.08);
    this.pluck(g.gain, t, 0.13 * vel, 0.001, t + 0.055);
    o.connect(g).connect(dest);
    this.noiseBurst(dest, t, 0.012, 'bandpass', f, 4, 0.06 * vel);
  }
}

function getACCtor(): ACCtor | undefined {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as { AudioContext?: ACCtor; webkitAudioContext?: ACCtor };
  return w.AudioContext || w.webkitAudioContext;
}

/** Ready-made singleton (constructing it touches no audio APIs). */
export const commonformAudio = new CommonformAudio();
export default commonformAudio;
