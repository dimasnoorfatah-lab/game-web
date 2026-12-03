/**
 * Mesin audio prosedural berbasis Web Audio API untuk musik senja lembut dan efek suara UI.
 * Tidak membutuhkan aset eksternal dan selalu mulai dalam keadaan nonaktif hingga diaktifkan pemain.
 */
export class StoryAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicTimer = null;
    this.enabled = false;
    this.volume = 0.55;
    this.stepIndex = 0;
    this.scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
    this.melodyPattern = [0, 2, 4, 3, 2, 1, 2, 4, 5, 4, 2, 0];
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? this.volume * 0.4 : 0;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  setEnabled(nextEnabled) {
    this.enabled = Boolean(nextEnabled);
    if (this.enabled) {
      const ok = this.ensureContext();
      if (!ok) return false;
      this.masterGain.gain.setTargetAtTime(this.volume * 0.4, this.ctx.currentTime, 0.08);
      this.startAmbientLoop();
    } else {
      if (this.ctx && this.masterGain) {
        this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      }
      this.stopAmbientLoop();
    }
    return this.enabled;
  }

  setVolume(normalized) {
    this.volume = Math.max(0, Math.min(1, normalized));
    if (this.ctx && this.masterGain && this.enabled) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.4, this.ctx.currentTime, 0.05);
    }
  }

  startAmbientLoop() {
    if (this.musicTimer || !this.enabled) return;
    this.playWarmNote();
    this.musicTimer = window.setInterval(() => {
      if (this.enabled) this.playWarmNote();
    }, 1700);
  }

  stopAmbientLoop() {
    if (this.musicTimer) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  playWarmNote() {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const noteIdx = this.melodyPattern[this.stepIndex % this.melodyPattern.length];
    const freq = this.scale[noteIdx];
    this.stepIndex += 1;

    const osc = this.ctx.createOscillator();
    const noteGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    noteGain.gain.setValueAtTime(0.0001, now);
    noteGain.gain.exponentialRampToValueAtTime(0.14, now + 0.12);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);

    osc.connect(noteGain);
    noteGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.6);
  }

  playBlip() {
    if (!this.enabled || !this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.035);
    g.gain.setValueAtTime(0.05, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  playSelect() {
    if (!this.enabled || !this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(587.33, now + 0.08);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  playClueChime() {
    if (!this.enabled || !this.ensureContext()) return;
    const notes = [523.25, 659.25, 783.99];
    const base = this.ctx.currentTime;
    notes.forEach((freq, idx) => {
      const start = base + idx * 0.09;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.15, start);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.35);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  }

  playStationBell() {
    if (!this.enabled || !this.ensureContext()) return;
    const base = this.ctx.currentTime;
    [659.25, 523.25].forEach((freq, idx) => {
      const start = base + idx * 0.34;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.18, start);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.9);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.92);
    });
  }
}
