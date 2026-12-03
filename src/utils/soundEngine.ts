/**
 * High-craft tactile Web Audio API engine for Nova Blaze HUD.
 * Uses filtered noise transients, resonant low-pass filtering, warm sub-body
 * thocks, and soft harmonic chords — zero harsh raw beeps, zero external files.
 */

const STORAGE_KEY = 'nb_sfx_muted';

type Listener = (muted: boolean) => void;

class TacticalSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private lastHoverAt = 0;
  private lastClickAt = 0;
  private lastTickAt = 0;
  private listeners = new Set<Listener>();

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        this.muted = window.localStorage.getItem(STORAGE_KEY) === '1';
      } catch {
        this.muted = false;
      }
    }
  }

  private ensureGraph(): { ctx: AudioContext; out: AudioNode } | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    try {
      if (!this.ctx) {
        const ctx = new AudioCtx();
        const master = ctx.createGain();
        master.gain.value = 0.72;

        // Warm top-end shelf prevents any brittle harshness
        const lpf = ctx.createBiquadFilter();
        lpf.type = 'lowpass';
        lpf.frequency.value = 5400;
        lpf.Q.value = 0.7;

        master.connect(lpf);
        lpf.connect(ctx.destination);

        this.ctx = ctx;
        this.masterGain = master;
      }

      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => undefined);
      }

      if (!this.noiseBuffer && this.ctx) {
        const len = Math.floor(this.ctx.sampleRate * 0.12);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i += 1) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
        }
        this.noiseBuffer = buf;
      }

      return this.ctx && this.masterGain
        ? { ctx: this.ctx, out: this.masterGain }
        : null;
    } catch {
      return null;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY, this.muted ? '1' : '0');
      } catch {
        // ignore storage errors
      }
    }
    for (const listener of this.listeners) {
      listener(this.muted);
    }
    if (!this.muted) {
      this.playTab();
    }
    return this.muted;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Plays a short bandpass-filtered physical click/transient */
  private noiseTransient(
    centerFreq: number,
    q: number,
    durationSec: number,
    peakGain: number,
    delaySec = 0,
  ) {
    const graph = this.ensureGraph();
    if (!graph || !this.noiseBuffer) return;
    const { ctx, out } = graph;
    try {
      const now = ctx.currentTime + delaySec;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(centerFreq, now);
      filter.Q.setValueAtTime(q, now);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peakGain, now + 0.002);
      env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      src.connect(filter);
      filter.connect(env);
      env.connect(out);

      src.start(now);
      src.stop(now + durationSec + 0.005);
    } catch {
      // ignore if audio locked
    }
  }

  /** Plays a warm filtered tonal body or Rhodes-like harmonic note */
  private warmTone(
    startFreq: number,
    endFreq: number,
    durationSec: number,
    peakGain: number,
    options?: {
      type?: OscillatorType;
      cutoff?: number;
      attack?: number;
      delay?: number;
    },
  ) {
    const graph = this.ensureGraph();
    if (!graph) return;
    const { ctx, out } = graph;
    const type = options?.type ?? 'sine';
    const cutoff = options?.cutoff ?? 1800;
    const attack = options?.attack ?? 0.006;
    const delay = options?.delay ?? 0;

    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const env = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(startFreq, now);
      if (endFreq !== startFreq) {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(24, endFreq),
          now + durationSec,
        );
      }

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoff, now);
      filter.Q.setValueAtTime(0.9, now);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peakGain, now + attack);
      env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc.connect(filter);
      filter.connect(env);
      env.connect(out);

      osc.start(now);
      osc.stop(now + durationSec + 0.01);
    } catch {
      // ignore if audio locked
    }
  }

  /** Ultra-subtle tactile brush tick on mouse hover (feels like anodized glass, never a beep) */
  public playHover() {
    const now = performance.now();
    if (now - this.lastHoverAt < 75) return;
    this.lastHoverAt = now;
    this.noiseTransient(2200, 2.8, 0.012, 0.018);
  }

  /** Machined mechanical keycap thock on button / control click */
  public playClick() {
    const now = performance.now();
    if (now - this.lastClickAt < 45) return;
    this.lastClickAt = now;
    this.noiseTransient(1650, 2.2, 0.014, 0.042);
    this.warmTone(175, 72, 0.038, 0.048, { type: 'sine', cutoff: 680, attack: 0.002 });
  }

  /** Silky subtle air-snap on page / tab navigation */
  public playTab() {
    this.noiseTransient(1350, 1.6, 0.022, 0.03);
    this.warmTone(240, 340, 0.055, 0.03, { type: 'triangle', cutoff: 950, attack: 0.004 });
  }

  /** Authentic crisp wheel peg clack fired dynamically as each slice passes the pointer */
  public playWheelTick(speedRatio = 1) {
    const now = performance.now();
    if (now - this.lastTickAt < 28) return;
    this.lastTickAt = now;
    const freq = 1550 + Math.min(1, Math.max(0, speedRatio)) * 750;
    this.noiseTransient(freq, 4.2, 0.016, 0.065);
    this.warmTone(310 + speedRatio * 90, 120, 0.026, 0.042, {
      type: 'triangle',
      cutoff: 1200,
      attack: 0.001,
    });
  }

  /** Crisp tactical lock-in sound when advancing a match winner in the bracket */
  public playBracketAdvance() {
    this.noiseTransient(1800, 2.6, 0.014, 0.045, 0);
    this.warmTone(293.66, 293.66, 0.08, 0.036, { type: 'triangle', cutoff: 1400, delay: 0 });
    this.warmTone(440, 440, 0.13, 0.042, { type: 'sine', cutoff: 1800, delay: 0.055 });
  }

  /** Clean subtle receipt/voucher print zip when generating a claim ticket */
  public playTicket() {
    this.noiseTransient(2400, 3.0, 0.016, 0.035, 0);
    this.noiseTransient(2800, 3.0, 0.016, 0.035, 0.032);
    this.warmTone(523.25, 523.25, 0.12, 0.032, { type: 'sine', cutoff: 1800, delay: 0.06 });
    this.warmTone(783.99, 783.99, 0.18, 0.036, { type: 'sine', cutoff: 2000, delay: 0.11 });
  }

  /** Warm premium major triad confirmation chime on claim / vote / submit / apply */
  public playSuccess() {
    this.warmTone(369.99, 369.99, 0.18, 0.034, { type: 'sine', cutoff: 1600, attack: 0.008, delay: 0 });
    this.warmTone(466.16, 466.16, 0.22, 0.032, { type: 'triangle', cutoff: 1600, attack: 0.008, delay: 0.055 });
    this.warmTone(554.37, 554.37, 0.28, 0.038, { type: 'sine', cutoff: 1900, attack: 0.01, delay: 0.11 });
  }

  /** Classy lush major-9th arpeggio fanfare when a Spin or Bracket Champion wins */
  public playWheelWin() {
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
    notes.forEach((freq, idx) => {
      this.warmTone(freq, freq * 1.004, 0.42, 0.036, {
        type: idx % 2 === 0 ? 'sine' : 'triangle',
        cutoff: 2400,
        attack: 0.01,
        delay: idx * 0.068,
      });
    });
    // Warm sub foundation
    this.warmTone(130.81, 130.81, 0.55, 0.045, {
      type: 'sine',
      cutoff: 400,
      attack: 0.015,
      delay: 0.06,
    });
  }

  /** Soft muted double wood-tap on validation error */
  public playError() {
    this.warmTone(155, 118, 0.065, 0.045, { type: 'triangle', cutoff: 520, attack: 0.003, delay: 0 });
    this.warmTone(132, 98, 0.085, 0.042, { type: 'triangle', cutoff: 480, attack: 0.003, delay: 0.085 });
  }
}

export const soundEngine = new TacticalSoundEngine();
