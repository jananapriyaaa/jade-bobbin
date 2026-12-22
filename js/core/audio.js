/**
 * Lightweight Web Audio synthesizer for Jade Bobbin.
 * Plays soft traditional pentatonic ambient notes and crisp interaction SFX
 * without requiring external audio files.
 */
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambientTimer = 0;
    this.pentatonic = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  update(dt) {
    if (this.muted || !this.ctx || this.ctx.state !== "running") return;
    this.ambientTimer += dt;
    if (this.ambientTimer >= 2.8) {
      this.ambientTimer = 0;
      const freq = this.pentatonic[Math.floor(Math.random() * this.pentatonic.length)];
      this._tone(freq, 0.9, "sine", 0.025);
    }
  }

  playWind() {
    this._tone(523.25, 0.14, "triangle", 0.07);
    setTimeout(() => this._tone(659.25, 0.16, "sine", 0.05), 45);
  }

  playUndo() {
    this._tone(349.23, 0.12, "sine", 0.05);
  }

  playWarning() {
    this._tone(196.0, 0.22, "sawtooth", 0.045);
  }

  playComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      setTimeout(() => this._tone(f, 0.35, "sine", 0.07), i * 95);
    });
  }

  _tone(freq, duration, type = "sine", volume = 0.05) {
    if (this.muted || !this.ctx || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }
}
