window.KB = window.KB || {};

// Global visible error catcher so silent failures never happen again
window.addEventListener('error', (event) => {
  const banner = document.getElementById('errorBanner');
  const text = document.getElementById('errorText');
  if (banner && text) {
    text.textContent = `Error: ${event.message} (${event.filename.split('/').pop()}:${event.lineno})`;
    banner.classList.remove('hidden');
  }
});

(function () {
  const state = KB.loadState();
  const initialWorkout = KB.getActiveWorkout(state);
  const initialSettings = KB.getWorkoutSettings(state, initialWorkout);

  const app = {
    state,
    activeTab: 'workout',
    session: {
      running: false,
      viewMode: 'overview',
      round: 1,
      elapsedSec: 0,
      targetDurationSec: initialSettings.durationMin * 60,
      restRemainingSec: 0,
      roundLogs: [],
      currentActuals: {}
    },

    startWorkout() {
      KB.Audio.unlock();
      const workout = KB.getActiveWorkout(this.state);
      const settings = KB.getWorkoutSettings(this.state, workout);
      this.session.round = 1;
      this.session.elapsedSec = 0;
      this.session.targetDurationSec = settings.durationMin * 60;
      this.session.roundLogs = [];
      this.session.currentActuals = {};
      this.session.viewMode = 'round';

      KB.Timers.startSession(this.session, () => {
        if (this.session.viewMode === 'round') {
          KB.UI.updateFooterClock(this.session);
        }
      });
      KB.UI.render(this);
    },

    completeRound() {
      KB.Audio.unlock();
      const workout = KB.getActiveWorkout(this.state);
      const settings = KB.getWorkoutSettings(this.state, workout);

      // Default every exercise to target; user adjusts misses during rest
      this.session.currentActuals = {};
      workout.exercises.forEach(id => {
        this.session.currentActuals[id] = settings.targets[id] || 10;
      });
      this.session.viewMode = 'rest';

      KB.Timers.startRest(
        this.session,
        settings.restSec,
        () => {
          const el = document.getElementById('restClockDisplay');
          if (el) el.textContent = KB.Timers.formatMMSS(this.session.restRemainingSec);
        },
        () => this.startNextRound()
      );
      KB.UI.render(this);
    },

    startNextRound() {
      KB.Timers.stopRest();
      const workout = KB.getActiveWorkout(this.state);
      const settings = KB.getWorkoutSettings(this.state, workout);
      const hitAll = workout.exercises.every(id => (this.session.currentActuals[id] ?? 0) >= (settings.targets[id] || 0));
      this.session.roundLogs.push({ round: this.session.round, actuals: { ...this.session.currentActuals }, hitAll });

      this.session.round += 1;
      this.session.viewMode = 'round';
      KB.UI.render(this);
    },

    finishSession() {
      const workout = KB.getActiveWorkout(this.state);
      const settings = KB.getWorkoutSettings(this.state, workout);

      // If finishing during rest, include the current round's log
      if (this.session.viewMode === 'rest') {
        const hitAll = workout.exercises.every(id => (this.session.currentActuals[id] ?? 0) >= (settings.targets[id] || 0));
        this.session.roundLogs.push({ round: this.session.round, actuals: { ...this.session.currentActuals }, hitAll });
      }

      const roundsDone = Math.max(1, this.session.roundLogs.length || this.session.round);
      const hitAllTargets = this.session.roundLogs.length
        ? this.session.roundLogs.every(r => r.hitAll)
        : false;
      const overtimeSec = Math.max(0, this.session.elapsedSec - this.session.targetDurationSec);

      this.state.history.push({
        id: 'sess-' + Date.now(),
        date: new Date().toISOString(),
        workoutId: workout.id,
        workoutName: workout.name,
        weightKg: settings.weightKg,
        rounds: roundsDone,
        elapsedSec: this.session.elapsedSec,
        targetDurationSec: this.session.targetDurationSec,
        overtimeSec,
        hitAllTargets
      });
      KB.saveState(this.state);

      // Guaranteed timer stop & reset
      KB.Timers.stopAndResetAll(this.session, settings.durationMin);
      this.activeTab = 'progress';
      KB.UI.showToast('Session saved!');
      KB.UI.render(this);
    }
  };

  // Wire top navigation tabs
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      app.activeTab = btn.dataset.tab;
      KB.UI.render(app);
    });
  });

  // Wire sticky active round button
  document.getElementById('completeRoundBtn').addEventListener('click', () => app.completeRound());

  // Initial render
  KB.UI.render(app);
})();
