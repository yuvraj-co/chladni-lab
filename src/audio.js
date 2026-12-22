/**
 * Web Audio API synthesizer that voices the active Chladni plate resonance.
 * Combines a fundamental sine/triangle plate tone with subtle metallic overtones
 * and smooth pitch glides when switching harmonic modes.
 */

export class ChladniAudio {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.master = null;
    this.filter = null;
    this.oscFundamental = null;
    this.oscOvertone = null;
    this.oscSub = null;
    this.gainOver = null;
    this.gainSub = null;
  }

  _ensureGraph() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      throw new Error("Web Audio API is not supported in this browser.");
    }

    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = 0;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1800;
    filter.Q.value = 2.2;

    const oscFundamental = ctx.createOscillator();
    oscFundamental.type = "sine";

    const oscOvertone = ctx.createOscillator();
    oscOvertone.type = "triangle";

    const oscSub = ctx.createOscillator();
    oscSub.type = "sine";

    const gainFund = ctx.createGain();
    gainFund.gain.value = 0.65;

    const gainOver = ctx.createGain();
    gainOver.gain.value = 0.14;

    const gainSub = ctx.createGain();
    gainSub.gain.value = 0.16;

    oscFundamental.connect(gainFund);
    oscOvertone.connect(gainOver);
    oscSub.connect(gainSub);

    gainFund.connect(filter);
    gainOver.connect(filter);
    gainSub.connect(filter);

    filter.connect(master);
    master.connect(ctx.destination);

    oscFundamental.start();
    oscOvertone.start();
    oscSub.start();

    this.ctx = ctx;
    this.master = master;
    this.filter = filter;
    this.oscFundamental = oscFundamental;
    this.oscOvertone = oscOvertone;
    this.oscSub = oscSub;
    this.gainOver = gainOver;
    this.gainSub = gainSub;
  }

  async toggle(freqHz, drive = 0.7) {
    this._ensureGraph();
    if (this.ctx.state === "suspended") {
      await this.ctx.resume();
    }
    this.enabled = !this.enabled;
    this.update(freqHz, drive);
    return this.enabled;
  }

  update(freqHz, drive = 0.7, mix = 0.5) {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const targetGain = this.enabled ? Math.min(0.24, 0.06 + drive * 0.16) : 0;

    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(targetGain, now, 0.08);

    // Metallic inharmonic shimmer ratio slightly shifted by mix.
    const overtoneRatio = 2.0 + (mix - 0.5) * 0.18;
    const clampedFreq = Math.min(Math.max(freqHz, 65), 1760);

    this.oscFundamental.frequency.setTargetAtTime(clampedFreq, now, 0.06);
    this.oscOvertone.frequency.setTargetAtTime(clampedFreq * overtoneRatio, now, 0.06);
    this.oscSub.frequency.setTargetAtTime(clampedFreq * 0.5, now, 0.08);

    this.filter.frequency.setTargetAtTime(
      Math.min(4800, 600 + clampedFreq * (2.2 + drive)),
      now,
      0.08
    );
    this.gainOver.gain.setTargetAtTime(0.06 + drive * 0.14, now, 0.08);
  }

  /**
   * Plays a brief resonant ping when the user clicks or plucks the plate.
   */
  pluck(freqHz) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(Math.min(2200, freqHz * 1.5), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(65, freqHz), now + 0.18);

    env.gain.setValueAtTime(0.09, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

    osc.connect(env);
    env.connect(this.filter);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  dispose() {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.enabled = false;
  }
}
