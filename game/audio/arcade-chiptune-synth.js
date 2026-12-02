// VOLT BREAKER // PRISM ARENA — 100% Offline Procedural Web Audio Arcade Synth
// Synthesizes pulse-wave bolts, rising-harmonic Graze zaps, tether-snap crackles,
// telegraph charge sirens, crunchy explosions, Overdrive EMP drops, and dynamic wave bass.

const SYNTH_SCALES = Object.freeze({
  graze: [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51],
  bassNormal: [55.0, 55.0, 65.41, 55.0, 73.42, 65.41, 82.41, 65.41],
  bassBoss: [49.0, 49.0, 61.74, 49.0, 65.41, 61.74, 73.42, 46.25],
  arpLoop: [220.0, 261.63, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66],
});

export class ArcadeChiptuneSynth {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.noiseBuffer = null;
    this.muted = false;
    this.musicStepTimer = 0;
    this.musicStepIndex = 0;
    this.lastShotAt = 0;
    this.lastGrazeAt = 0;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.24;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this.buildNoiseBuffer(0.6);
    } catch {
      this.ctx = null;
    }
  }

  buildNoiseBuffer(durationSec) {
    if (!this.ctx) return null;
    const sampleCount = Math.floor(this.ctx.sampleRate * durationSec);
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let seed = 0x12345678;
    for (let i = 0; i < sampleCount; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      data[i] = (seed / 4294967296) * 2 - 1;
    }
    return buffer;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.24, this.ctx.currentTime, 0.02);
    }
    return this.muted;
  }

  isReady() {
    return Boolean(this.ctx && this.masterGain && !this.muted && this.ctx.state === 'running');
  }

  tone(type, startHz, endHz, duration, gainPeak = 0.22, delay = 0) {
    if (!this.isReady()) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(24, startHz), now);
    if (endHz !== startHz) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, endHz), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  noise(duration, filterHz, gainPeak = 0.22, delay = 0) {
    if (!this.isReady() || !this.noiseBuffer) return;
    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterHz, now);
    filter.Q.value = 1.4;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  playPlayerShot(multiplier = 1) {
    if (!this.isReady()) return;
    const now = this.ctx.currentTime;
    if (now - this.lastShotAt < 0.065) return;
    this.lastShotAt = now;
    const base = 760 + Math.min(8, multiplier) * 42;
    this.tone('square', base, base * 0.42, 0.055, 0.09);
  }

  playDash() {
    this.tone('sawtooth', 320, 980, 0.14, 0.18);
    this.noise(0.14, 2400, 0.14);
  }

  playGraze(multiplier = 1) {
    if (!this.isReady()) return;
    const now = this.ctx.currentTime;
    if (now - this.lastGrazeAt < 0.045) return;
    this.lastGrazeAt = now;
    const idx = Math.max(0, Math.min(SYNTH_SCALES.graze.length - 1, multiplier - 1));
    const hz = SYNTH_SCALES.graze[idx];
    this.tone('triangle', hz, hz * 1.24, 0.085, 0.22);
    this.noise(0.045, 4200, 0.08);
  }

  playTetherSnap() {
    this.noise(0.2, 3200, 0.28);
    this.tone('sawtooth', 1180, 320, 0.16, 0.24);
    this.tone('triangle', 660, 1320, 0.18, 0.22, 0.05);
  }

  playCloseKill() {
    this.noise(0.18, 900, 0.26);
    this.tone('square', 440, 880, 0.11, 0.18);
    this.tone('square', 659, 1318, 0.13, 0.18, 0.06);
  }

  playShieldPing() {
    this.tone('triangle', 1480, 920, 0.06, 0.12);
  }

  playCrystalPickup() {
    this.tone('sine', 980, 1480, 0.055, 0.09);
  }

  playTelegraphCharge(pitchScale = 1.0) {
    this.tone('sawtooth', 260 * pitchScale, 590 * pitchScale, 0.24, 0.1);
  }

  playEnemyFire(kind) {
    if (kind === 'lance') {
      this.tone('sawtooth', 620, 190, 0.16, 0.16);
    } else if (kind === 'nova') {
      this.tone('triangle', 380, 130, 0.22, 0.18);
      this.noise(0.14, 1400, 0.14);
    } else if (kind === 'boss_spiral') {
      this.tone('square', 340, 210, 0.06, 0.07);
    } else {
      this.tone('triangle', 420, 220, 0.08, 0.09);
    }
  }

  playExplosion(size = 'medium') {
    if (size === 'large') {
      this.noise(0.36, 480, 0.32);
      this.tone('sawtooth', 160, 42, 0.34, 0.28);
    } else {
      this.noise(0.18, 820, 0.22);
      this.tone('sawtooth', 210, 62, 0.16, 0.18);
    }
  }

  playOverdriveReady() {
    this.tone('triangle', 659.25, 880.0, 0.1, 0.18, 0);
    this.tone('triangle', 880.0, 1318.51, 0.16, 0.2, 0.08);
  }

  playOverdrivePulse() {
    this.tone('sine', 220, 48, 0.44, 0.36);
    this.tone('sawtooth', 440, 1320, 0.34, 0.22, 0.04);
    this.noise(0.28, 1800, 0.2);
  }

  playBossAlert() {
    this.tone('sawtooth', 220, 165, 0.22, 0.24, 0);
    this.tone('sawtooth', 220, 165, 0.22, 0.24, 0.26);
    this.tone('square', 330, 110, 0.34, 0.22, 0.52);
  }

  playBossPhaseShift() {
    this.tone('sawtooth', 180, 720, 0.32, 0.25);
    this.noise(0.25, 1600, 0.22);
  }

  playBossBeamFire() {
    this.tone('sawtooth', 130, 88, 0.45, 0.26);
    this.noise(0.4, 2100, 0.22);
  }

  playBossDefeat() {
    this.noise(0.55, 500, 0.35);
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((hz, idx) => {
      this.tone('square', hz, hz * 1.02, 0.16, 0.2, idx * 0.075);
    });
  }

  playWaveClear() {
    const arpeggio = [440, 554.37, 659.25, 880];
    arpeggio.forEach((hz, idx) => {
      this.tone('triangle', hz, hz, 0.12, 0.18, idx * 0.065);
    });
  }

  playPlayerHit() {
    this.noise(0.32, 620, 0.35);
    this.tone('sawtooth', 320, 58, 0.38, 0.32);
    this.tone('square', 180, 44, 0.34, 0.22, 0.08);
  }

  playStartCoin() {
    this.tone('square', 987.77, 987.77, 0.08, 0.2, 0);
    this.tone('square', 1318.51, 1318.51, 0.24, 0.22, 0.08);
  }

  updateMusic(dt, waveNumber, active, isBoss) {
    if (!active || !this.isReady()) return;
    const bpm = Math.min(168, 114 + waveNumber * 3 + (isBoss ? 14 : 0));
    const eighthNoteSec = 60 / bpm / 2;
    this.musicStepTimer -= dt;
    if (this.musicStepTimer <= 0) {
      this.musicStepTimer = eighthNoteSec;
      const riff = isBoss ? SYNTH_SCALES.bassBoss : SYNTH_SCALES.bassNormal;
      const hz = riff[this.musicStepIndex % riff.length];
      this.tone('sawtooth', hz, hz * 0.98, eighthNoteSec * 0.72, 0.085);
      if (this.musicStepIndex % 4 === 0) {
        this.tone('sine', 110, 42, 0.09, 0.12);
      } else if (this.musicStepIndex % 2 === 1) {
        this.noise(0.03, 5200, 0.035);
      }
      if (waveNumber >= 5 || isBoss) {
        const arpHz = SYNTH_SCALES.arpLoop[this.musicStepIndex % SYNTH_SCALES.arpLoop.length] * (isBoss ? 1.12 : 1.0);
        this.tone('triangle', arpHz, arpHz, eighthNoteSec * 0.48, 0.04);
      }
      this.musicStepIndex++;
    }
  }
}
