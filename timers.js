window.KB = window.KB || {};

KB.Timers = {
  sessionInterval: null,
  restInterval: null,

  formatMMSS(totalSec) {
    const s = Math.max(0, Math.floor(Math.abs(totalSec)));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  },

  startSession(session, onTick) {
    this.stopSession();
    session.running = true;
    this.sessionInterval = setInterval(() => {
      session.elapsedSec += 1;
      const remaining = session.targetDurationSec - session.elapsedSec;
      if (remaining > 0 && remaining <= 5) KB.Audio.tick();
      if (remaining === 0) KB.Audio.sessionFinish();
      onTick();
    }, 1000);
  },

  stopSession() {
    if (this.sessionInterval) {
      clearInterval(this.sessionInterval);
      this.sessionInterval = null;
    }
  },

  startRest(session, restSec, onTick, onFinish) {
    this.stopRest();
    session.restRemainingSec = restSec;
    onTick();
    this.restInterval = setInterval(() => {
      session.restRemainingSec -= 1;
      if (session.restRemainingSec > 0 && session.restRemainingSec <= 5) {
        KB.Audio.tick();
      }
      if (session.restRemainingSec <= 0) {
        this.stopRest();
        KB.Audio.restFinish();
        onFinish();
        return;
      }
      onTick();
    }, 1000);
  },

  stopRest() {
    if (this.restInterval) {
      clearInterval(this.restInterval);
      this.restInterval = null;
    }
  },

  stopAndResetAll(session, defaultDurationMin) {
    this.stopSession();
    this.stopRest();
    session.running = false;
    session.viewMode = 'overview'; // overview | round | rest
    session.round = 1;
    session.elapsedSec = 0;
    session.targetDurationSec = defaultDurationMin * 60;
    session.restRemainingSec = 0;
    session.roundLogs = [];
    session.currentActuals = {};
  }
};
