window.KB = window.KB || {};

KB.Audio = {
  ctx: null,

  unlock() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.ctx) this.ctx = new AudioCtx();
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch (e) {}
  },

  playTone(freq, durationMs, gainPeak) {
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = durationMs / 1000;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    // Smooth envelope to eliminate clicks
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.setValueAtTime(gainPeak, Math.max(now + 0.02, now + dur - 0.04));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  },

  tick() {
    // 5, 4, 3, 2, 1 countdown tick: pure 880 Hz (A5), 100 ms
    this.playTone(880, 100, 0.55);
  },

  restFinish() {
    // Rest done: bright 1,760 Hz (A6), 400 ms
    this.playTone(1760, 400, 0.7);
  },

  sessionFinish() {
    // Session target hit: bright 1,760 Hz (A6), 500 ms
    this.playTone(1760, 500, 0.75);
  }
};
