import { WeaponType } from '../types/combat';

export class AshSteamAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.28, this.ctx.currentTime, 0.015);
    }
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    if (!this.muted) this.playUiClick(520);
    return this.muted;
  }

  unlock(): void {
    this.ensureContext();
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      try {
        this.ctx = new Ctor();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.28;
        this.masterGain.connect(this.ctx.destination);
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.5);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buf;
    return buf;
  }

  private tone(
    f0: number,
    f1: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    try {
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const jitter = 0.96 + Math.random() * 0.08;
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(24, f0 * jitter), t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, f1 * jitter), t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.012, dur * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + dur + 0.01);
    } catch {
      /* ignore headless audio failures */
    }
  }

  private noise(
    filterType: BiquadFilterType,
    freq0: number,
    freq1: number,
    q: number,
    dur: number,
    vol: number,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    try {
      const t0 = ctx.currentTime + delay;
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.Q.value = q;
      filter.frequency.setValueAtTime(freq0, t0);
      filter.frequency.exponentialRampToValueAtTime(Math.max(60, freq1), t0 + dur);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.012, dur * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(t0);
      src.stop(t0 + dur + 0.01);
    } catch {
      /* ignore headless audio failures */
    }
  }

  playRaw(f0: number, f1: number, dur: number, osc: OscillatorType, vol: number): void {
    this.tone(f0, f1, dur, osc, Math.min(0.65, vol * 2.2));
  }

  playWeaponSwing(weapon: WeaponType, heavy: boolean, isUpSlash = false, isFinisher = false): void {
    const pitchBoost = isUpSlash ? 1.18 : isFinisher ? 0.82 : 1.06;
    const durMult = isFinisher ? 1.38 : 1;
    const volBoost = isFinisher ? 1.24 : 1;
    if (weapon === 'katana') {
      this.noise('bandpass', 2400 * pitchBoost, isFinisher ? 620 : 950, 2.2, (heavy ? 0.13 : 0.095) * durMult, 0.42 * volBoost);
      this.tone(920 * pitchBoost, isFinisher ? 240 : 380, 0.09 * durMult, 'triangle', 0.2 * volBoost);
      if (isFinisher) this.tone(320, 118, 0.19, 'sawtooth', 0.22);
    } else if (weapon === 'greatsword') {
      this.noise('lowpass', 720 * pitchBoost, isFinisher ? 120 : 190, 1.2, 0.2 * durMult, 0.58 * volBoost);
      this.tone(175 * pitchBoost, isFinisher ? 44 : 68, 0.18 * durMult, 'sawtooth', 0.34 * volBoost);
      this.tone(110 * (isFinisher ? 0.85 : 1), 40, 0.2 * durMult, 'triangle', 0.3 * volBoost);
    } else if (weapon === 'dualblades') {
      this.noise('highpass', 2600 * pitchBoost, 1400, 1.8, 0.06 * durMult, 0.34 * volBoost, 0);
      this.tone(1180 * pitchBoost, 540, 0.055 * durMult, 'triangle', 0.18 * volBoost, 0);
      this.noise('highpass', 3000 * pitchBoost, 1600, 1.8, 0.055 * durMult, 0.3 * volBoost, 0.045);
      this.tone(1340 * pitchBoost, 620, 0.05 * durMult, 'triangle', 0.16 * volBoost, 0.045);
      if (isFinisher) this.tone(290, 125, 0.2, 'sawtooth', 0.24, 0.02);
    } else {
      this.noise('highpass', 3600, isFinisher ? 1500 : 2100, 1.4, 0.09 * durMult, 0.34 * volBoost);
      this.tone(680 * pitchBoost, isFinisher ? 185 : 270, 0.1 * durMult, 'sine', 0.24 * volBoost);
      this.noise('bandpass', 1800, 760, 2.6, 0.08 * durMult, 0.28 * volBoost, 0.02);
      if (isFinisher) this.tone(240, 96, 0.18, 'triangle', 0.26);
    }
  }

  playHit(heavy: boolean): void {
    this.tone(heavy ? 145 : 195, 48, heavy ? 0.13 : 0.085, 'triangle', heavy ? 0.52 : 0.38);
    this.noise('bandpass', heavy ? 1100 : 1550, 320, 1.4, heavy ? 0.085 : 0.055, heavy ? 0.4 : 0.26);
  }

  playCritOrSweetSpot(): void {
    // Sharp metallic "keng!" ring
    this.tone(1480, 1180, 0.16, 'triangle', 0.34);
    this.tone(2210, 1920, 0.22, 'sine', 0.26);
    this.tone(3120, 2780, 0.14, 'sine', 0.14);
  }

  playPlunge(): void {
    this.tone(135, 34, 0.28, 'sawtooth', 0.48);
    this.tone(92, 28, 0.3, 'triangle', 0.52);
    this.noise('lowpass', 620, 110, 1.0, 0.24, 0.5);
  }

  playStaggerBreak(): void {
    // Shattered bronze bell chord
    this.tone(520, 290, 0.42, 'triangle', 0.36);
    this.tone(785, 610, 0.38, 'sine', 0.28);
    this.tone(1140, 880, 0.32, 'sine', 0.2);
    this.noise('bandpass', 1900, 520, 2.0, 0.16, 0.32);
  }

  playPerfectDash(): void {
    // Crystalline slowed glass chime
    this.tone(660, 990, 0.24, 'sine', 0.28);
    this.tone(1320, 1760, 0.32, 'triangle', 0.22, 0.03);
    this.noise('highpass', 3200, 1600, 2.5, 0.14, 0.18);
  }

  playBloodBurst(): void {
    this.tone(180, 44, 0.24, 'sawtooth', 0.44);
    this.noise('bandpass', 1400, 240, 1.2, 0.2, 0.46);
    this.tone(540, 160, 0.15, 'triangle', 0.24, 0.02);
  }

  playUltimate(): void {
    // Deep Ash-Steam bronze gong + spirit surge
    this.tone(140, 62, 0.52, 'sawtooth', 0.42);
    this.tone(280, 560, 0.38, 'triangle', 0.32);
    this.tone(560, 1120, 0.44, 'sine', 0.24, 0.05);
    this.noise('bandpass', 1600, 420, 1.6, 0.32, 0.36);
  }

  playLostControl(): void {
    // Cracked ominous dark bronze bell
    this.tone(155, 66, 0.55, 'sawtooth', 0.44);
    this.tone(223, 184, 0.52, 'triangle', 0.32);
    this.tone(311, 248, 0.42, 'sine', 0.22);
    this.noise('lowpass', 480, 120, 1.4, 0.35, 0.34);
  }

  playJump(): void {
    this.tone(200, 410, 0.1, 'triangle', 0.22);
    this.noise('bandpass', 1200, 2000, 1.4, 0.06, 0.12);
  }

  playLand(speed: number): void {
    const power = Math.max(0.18, Math.min(0.45, speed / 1900));
    this.tone(120, 52, 0.08, 'sine', power);
    this.noise('lowpass', 420, 140, 1.0, 0.065, power * 0.6);
  }

  playDash(): void {
    this.noise('bandpass', 2200, 680, 1.8, 0.12, 0.34);
    this.tone(420, 165, 0.12, 'sawtooth', 0.18);
  }

  playDashReady(): void {
    this.tone(980, 1340, 0.09, 'sine', 0.14);
  }

  playResolveFull(): void {
    this.tone(587, 880, 0.18, 'triangle', 0.24);
    this.tone(880, 1175, 0.26, 'sine', 0.22, 0.07);
  }

  playEnemySlash(): void {
    this.noise('bandpass', 1300, 420, 1.6, 0.1, 0.26);
    this.tone(250, 95, 0.11, 'sawtooth', 0.2);
  }

  playEnemyOrb(): void {
    this.tone(310, 155, 0.16, 'sine', 0.22);
    this.tone(460, 240, 0.14, 'triangle', 0.14);
  }

  playPlayerHurt(fortified: boolean): void {
    if (fortified) {
      this.tone(380, 220, 0.12, 'triangle', 0.28);
      this.tone(620, 480, 0.1, 'sine', 0.2);
    } else {
      this.tone(140, 52, 0.17, 'sawtooth', 0.42);
      this.noise('lowpass', 640, 160, 1.2, 0.12, 0.32);
    }
  }

  playTelegraphGlint(kind: 'damage' | 'corruption'): void {
    // Ultra-short crisp reflex ping 0.12s before active telegraph damage
    if (kind === 'corruption') {
      this.tone(1420, 1860, 0.065, 'sine', 0.16);
      this.tone(2120, 2480, 0.05, 'triangle', 0.09);
    } else {
      this.tone(1850, 2420, 0.055, 'triangle', 0.17);
      this.tone(2760, 2240, 0.045, 'sine', 0.1);
    }
  }

  playUiClick(freq = 440): void {
    this.tone(freq, freq * 1.28, 0.07, 'sine', 0.16);
  }
}
