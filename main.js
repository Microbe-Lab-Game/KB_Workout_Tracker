window.KB = window.KB || {};

window.addEventListener('error', (event) => {
  const banner = document.getElementById('errorBanner');
  const text = document.getElementById('errorText');
  if (banner && text) {
    const file = event.filename ? event.filename.split('/').pop() : 'script';
    text.textContent = `Error: ${event.message} (${file}:${event.lineno})`;
    banner.classList.remove('hidden');
  }
});

(function () {
  const initLoad = KB.loadAndMigrateStore();

  const app = {
    appData: initLoad.store,
    viewMode: 'overview',
    sessionRunning: false,
    restRunning: false,
    sessionInterval: null,
    restInterval: null,

    targetDurationSec: 20 * 60,
    elapsedSec: 0,
    overtimeSec: 0,
    defaultRest: 90,
    restRemainingSec: 90,
    bellWeight: 16,
    currentRound: 1,
    roundsCompleted: 0,

    currentTargets: {},
    currentActuals: {},
    currentWizardSuggestion: null,

    editingWorkoutId: null,
    builderSelected: [],
    activePoolFilter: 'All',
    chartMode: 'rounds',

    getAllWorkouts() {
      return [...this.appData.customWorkouts, ...KB.STANDARD_WORKOUTS];
    },

    getActiveWorkout() {
      const all = this.getAllWorkouts();
      const found = all.find(w => w.id === this.appData.activeWorkoutId);
      if (found) return found;
      this.appData.activeWorkoutId = 'full-body-chest-arms';
      KB.saveStore(this.appData);
      return KB.STANDARD_WORKOUTS[0];
    },

    persistCurrentWorkoutState() {
      const w = this.getActiveWorkout();
      this.appData.workoutSettings[w.id] = {
        bellWeight: Number(this.bellWeight),
        durationMin: Math.round(this.targetDurationSec / 60),
        defaultRest: Number(this.defaultRest),
        targets: { ...this.currentTargets },
        actuals: { ...this.currentActuals },
      };
      KB.saveStore(this.appData);
      KB.UI.updateStorageSummary(this.appData);
    },

    stopAndResetAllTimers() {
      if (this.sessionInterval) { clearInterval(this.sessionInterval); this.sessionInterval = null; }
      if (this.restInterval) { clearInterval(this.restInterval); this.restInterval = null; }
      this.sessionRunning = false;
      this.restRunning = false;
      this.elapsedSec = 0;
      this.overtimeSec = 0;
      this.restRemainingSec = this.defaultRest;
      this.currentRound = 1;
      this.roundsCompleted = 0;
      this.viewMode = 'overview';
      KB.UI.renderWorkoutView(this);
    },

    loadActiveWorkout() {
      this.stopAndResetAllTimers();
      const w = this.getActiveWorkout();
      this.appData.activeWorkoutId = w.id;
      KB.saveStore(this.appData);

      const saved = this.appData.workoutSettings[w.id] || {};
      this.bellWeight = saved.bellWeight != null ? Number(saved.bellWeight) : 16;
      const durMin = saved.durationMin != null ? Number(saved.durationMin) : (w.durationMin || 20);
      this.targetDurationSec = Math.max(1, durMin) * 60;
      this.defaultRest = saved.defaultRest != null ? Number(saved.defaultRest) : (w.defaultRest || 90);
      this.restRemainingSec = this.defaultRest;

      this.currentTargets = {};
      this.currentActuals = {};
      w.exercises.forEach(item => {
        const savedTarget = saved.targets && saved.targets[item.id] != null ? Number(saved.targets[item.id]) : null;
        const savedActual = saved.actuals && saved.actuals[item.id] != null ? Number(saved.actuals[item.id]) : item.min;
        const initialTarget = savedTarget != null ? savedTarget : Math.min(item.max, Math.max(item.min, savedActual));
        this.currentTargets[item.id] = Math.min(item.max, Math.max(item.min, initialTarget));
        this.currentActuals[item.id] = this.currentTargets[item.id];
      });

      KB.UI.renderWorkoutDropdown(this);
      KB.UI.renderWizard(this);
      KB.UI.renderSetupControls(this);
      KB.UI.renderWorkoutView(this);
    },

    startSessionInterval() {
      if (this.sessionInterval) clearInterval(this.sessionInterval);
      this.sessionRunning = true;
      this.sessionInterval = setInterval(() => {
        this.elapsedSec++;
        const remaining = this.targetDurationSec - this.elapsedSec;
        if (remaining > 0 && remaining <= 5 && this.appData.soundEnabled) KB.Audio.tick();
        else if (remaining === 0) {
          if (this.appData.soundEnabled) KB.Audio.sessionFinish();
          KB.UI.showToast('Target time reached — overtime started!');
        } else if (remaining < 0) {
          this.overtimeSec = Math.abs(remaining);
        }
        KB.UI.renderLiveTimerDisplays(this);
      }, 1000);
    },

    startRestTimer() {
      if (this.restInterval) clearInterval(this.restInterval);
      this.restRunning = true;
      this.restRemainingSec = this.defaultRest;
      this.viewMode = 'rest';
      KB.UI.renderWorkoutView(this);
      window.scrollTo({ top: 0, behavior: 'smooth' });

      this.restInterval = setInterval(() => {
        this.restRemainingSec--;
        KB.UI.renderLiveTimerDisplays(this);
        if (this.restRemainingSec > 0 && this.restRemainingSec <= 5 && this.appData.soundEnabled) KB.Audio.tick();
        if (this.restRemainingSec <= 0) {
          clearInterval(this.restInterval);
          this.restInterval = null;
          this.restRunning = false;
          if (this.appData.soundEnabled) KB.Audio.restFinish();
          this.viewMode = 'round';
          KB.UI.renderWorkoutView(this);
          KB.UI.showToast(`Round ${this.currentRound} — GO!`);
        }
      }, 1000);
    },

    skipRestToNextRound() {
      if (this.restInterval) { clearInterval(this.restInterval); this.restInterval = null; }
      this.restRunning = false;
      this.restRemainingSec = this.defaultRest;
      this.viewMode = 'round';
      KB.UI.renderWorkoutView(this);
      if (this.appData.soundEnabled) KB.Audio.tick();
      KB.UI.showToast(`Round ${this.currentRound} started!`);
    },

    finishAndSaveSession() {
      const w = this.getActiveWorkout();
      const savedElapsed = this.elapsedSec;
      const savedOvertime = Math.max(0, savedElapsed - this.targetDurationSec);
      const savedRounds = this.roundsCompleted;

      let totalTarget = 0;
      let totalActual = 0;
      const exerciseLogs = w.exercises.map(item => {
        const targetReps = this.currentTargets[item.id] != null ? this.currentTargets[item.id] : item.min;
        const actualReps = this.currentActuals[item.id] != null ? this.currentActuals[item.id] : targetReps;
        totalTarget += targetReps;
        totalActual += actualReps;
        return { id: item.id, targetReps, actualReps };
      });
      const completionPct = totalTarget > 0 ? Math.min(100, Math.round((totalActual / totalTarget) * 100)) : 0;

      this.appData.history.unshift({
        id: Date.now(),
        workoutId: w.id,
        workoutName: w.name,
        date: new Date().toISOString(),
        bellWeight: Number(this.bellWeight),
        roundsCompleted: savedRounds,
        elapsedSec: savedElapsed,
        targetDurationSec: this.targetDurationSec,
        overtimeSec: savedOvertime,
        completionPct,
        exercises: exerciseLogs,
        note: document.getElementById('sessionNotes').value.trim(),
      });
      this.persistCurrentWorkoutState();
      document.getElementById('sessionNotes').value = '';

      this.stopAndResetAllTimers();
      if (this.appData.soundEnabled) KB.Audio.sessionFinish();
      KB.UI.renderWizard(this);
      KB.UI.showToast(`Saved (${completionPct}% target)!`);
      this.switchTab('history');
    },

    switchTab(tabName, fromPopState = false) {
      ['workout', 'builder', 'history'].forEach(t => {
        document.getElementById(`tab-${t}`).classList.toggle('hidden', t !== tabName);
      });
      document.querySelectorAll('.nav-btn').forEach(btn => {
        const active = btn.dataset.tab === tabName;
        btn.classList.toggle('text-amber-400', active);
        btn.classList.toggle('text-slate-400', !active);
      });
      document.getElementById('appHeader').classList.toggle('hidden', tabName === 'workout' && this.viewMode === 'round');
      document.getElementById('stickyRoundActionBar').classList.toggle('hidden', !(tabName === 'workout' && this.viewMode === 'round'));
      if (tabName === 'builder') KB.UI.renderWorkoutLibrary(this);
      if (tabName === 'history') KB.UI.renderHistory(this);

      if (!fromPopState) {
        const stateObj = { tab: tabName, subTab: 'library' };
        if (history.state?.tab !== tabName) {
          history.pushState(stateObj, '');
        }
      }
    },

    switchBuilderSubTab(mode, fromPopState = false) {
      const isLib = mode === 'library';
      document.getElementById('builderLibraryView').classList.toggle('hidden', !isLib);
      document.getElementById('builderCreateView').classList.toggle('hidden', isLib);
      document.getElementById('subTabLibraryBtn').className = isLib
        ? 'py-2.5 rounded-xl text-xs font-extrabold bg-amber-500 text-slate-950 transition'
        : 'py-2.5 rounded-xl text-xs font-extrabold text-slate-400 hover:text-white transition';
      document.getElementById('subTabCreateBtn').className = !isLib
        ? 'py-2.5 rounded-xl text-xs font-extrabold bg-amber-500 text-slate-950 transition'
        : 'py-2.5 rounded-xl text-xs font-extrabold text-slate-400 hover:text-white transition';
      if (isLib) KB.UI.renderWorkoutLibrary(this);
      else { KB.UI.renderBuilderSelected(this); KB.UI.renderExercisePool(this); }

      if (!fromPopState && mode === 'create') {
        history.pushState({ tab: 'builder', subTab: 'create' }, '');
      }
    },
  };

  function bindEvents() {
    document.querySelectorAll('.nav-btn').forEach(btn => { btn.onclick = () => app.switchTab(btn.dataset.tab); });
    document.getElementById('goToBuilderQuickBtn').onclick = () => app.switchTab('builder');
    document.getElementById('dismissMigrationBtn').onclick = () => document.getElementById('migrationBanner').classList.add('hidden');

    document.getElementById('soundToggleBtn').onclick = () => {
      KB.Audio.unlock();
      app.appData.soundEnabled = !app.appData.soundEnabled;
      KB.saveStore(app.appData);
      KB.UI.syncSoundIcon(app.appData.soundEnabled);
      if (app.appData.soundEnabled) KB.Audio.tick();
      KB.UI.showToast(app.appData.soundEnabled ? 'Audio ON' : 'Audio OFF');
    };

    document.getElementById('wizardApplyBtn').onclick = () => {
      if (app.currentWizardSuggestion?.apply) {
        app.currentWizardSuggestion.apply();
        app.currentWizardSuggestion = null;
        document.getElementById('wizardActionRow').classList.add('hidden');
      }
    };

    document.getElementById('activeWorkoutSelect').onchange = (e) => {
      app.appData.activeWorkoutId = e.target.value;
      app.loadActiveWorkout();
      KB.UI.showToast(`Loaded: ${app.getActiveWorkout().name}`);
    };

    document.getElementById('durDecBtn').onclick = () => { app.targetDurationSec = Math.max(60, app.targetDurationSec - 60); app.persistCurrentWorkoutState(); KB.UI.renderSetupControls(app); };
    document.getElementById('durIncBtn').onclick = () => { app.targetDurationSec = Math.min(120 * 60, app.targetDurationSec + 60); app.persistCurrentWorkoutState(); KB.UI.renderSetupControls(app); };
    document.querySelectorAll('.rest-preset-btn').forEach(b => {
      b.onclick = () => { app.defaultRest = Number(b.dataset.restPreset); app.restRemainingSec = app.defaultRest; app.persistCurrentWorkoutState(); KB.UI.renderSetupControls(app); };
    });
    document.getElementById('weightDecBtn').onclick = () => { app.bellWeight = Math.max(8, app.bellWeight - 2); app.persistCurrentWorkoutState(); KB.UI.renderSetupControls(app); };
    document.getElementById('weightIncBtn').onclick = () => { app.bellWeight = Math.min(40, app.bellWeight + 2); app.persistCurrentWorkoutState(); KB.UI.renderSetupControls(app); };

    document.getElementById('startWorkoutBtn').onclick = () => {
      KB.Audio.unlock();
      if (app.appData.soundEnabled) KB.Audio.tick();
      app.viewMode = 'round';
      app.startSessionInterval();
      KB.UI.renderWorkoutView(app);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    document.getElementById('livePauseBtn').onclick = () => {
      if (app.sessionRunning) { clearInterval(app.sessionInterval); app.sessionInterval = null; app.sessionRunning = false; }
      else app.startSessionInterval();
      KB.UI.renderLiveTimerDisplays(app);
    };

    document.getElementById('liveFinishBtn').onclick = () => app.finishAndSaveSession();
    document.getElementById('finishSaveBtn').onclick = () => app.finishAndSaveSession();

    document.getElementById('completeRoundBtn').onclick = () => {
      app.roundsCompleted++;
      app.currentRound++;
      app.persistCurrentWorkoutState();
      if (app.appData.soundEnabled) KB.Audio.tick();
      app.startRestTimer();
      KB.UI.showToast(`Round ${app.roundsCompleted} done! Log any misses.`);
    };

    document.getElementById('skipRestBtn').onclick = () => app.skipRestToNextRound();

    // Builder
    document.getElementById('subTabLibraryBtn').onclick = () => app.switchBuilderSubTab('library');
    document.getElementById('subTabCreateBtn').onclick = () => app.switchBuilderSubTab('create');
    document.getElementById('cancelEditBtn').onclick = () => {
      app.editingWorkoutId = null;
      app.builderSelected = [];
      document.getElementById('cancelEditBtn').classList.add('hidden');
      document.getElementById('builderFormTitle').textContent = 'Create Custom Workout';
      app.switchBuilderSubTab('library');
    };
    document.getElementById('autoOrderBtn').onclick = () => {
      if (app.builderSelected.length <= 1) return KB.UI.showToast('Add 2+ exercises first');
      app.builderSelected = KB.autoOrderExercises(app.builderSelected, app.appData);
      KB.UI.renderBuilderSelected(app);
      KB.UI.showToast('Ordered: Floor → Overhead!');
    };
    document.getElementById('saveCustomWorkoutBtn').onclick = () => {
      const name = document.getElementById('builderNameInput').value.trim();
      if (!name) return KB.UI.showToast('Enter a workout name');
      if (app.builderSelected.length === 0) return KB.UI.showToast('Add at least 1 exercise');
      const wObj = {
        id: app.editingWorkoutId || ('cust_' + Date.now()),
        isStandard: false,
        name,
        description: document.getElementById('builderDescInput').value.trim(),
        durationMin: Number(document.getElementById('builderDurationSelect').value) || 20,
        defaultRest: Number(document.getElementById('builderRestSelect').value) || 90,
        exercises: JSON.parse(JSON.stringify(app.builderSelected)),
      };
      if (app.editingWorkoutId) app.appData.customWorkouts = app.appData.customWorkouts.map(c => (c.id === app.editingWorkoutId ? wObj : c));
      else app.appData.customWorkouts.unshift(wObj);
      app.appData.activeWorkoutId = wObj.id;
      KB.saveStore(app.appData);
      app.editingWorkoutId = null;
      app.builderSelected = [];
      document.getElementById('builderNameInput').value = '';
      document.getElementById('builderDescInput').value = '';
      app.loadActiveWorkout();
      app.switchBuilderSubTab('library');
      KB.UI.showToast('Custom workout saved!');
    };

    // Custom Exercise Form
    document.getElementById('toggleNewExerciseBtn').onclick = (e) => {
      const form = document.getElementById('newExerciseForm');
      const hidden = form.classList.toggle('hidden');
      e.target.textContent = hidden ? 'Show Form' : 'Hide Form';
    };
    document.getElementById('saveNewExerciseBtn').onclick = () => {
      const name = document.getElementById('newExName').value.trim();
      const cue = document.getElementById('newExCue').value.trim();
      const yt = document.getElementById('newExYoutube').value.trim();
      if (!name) return KB.UI.showToast('Enter an exercise name');
      if (yt && !KB.UI.isValidYoutubeUrl(yt)) return KB.UI.showToast('Enter a valid YouTube URL');

      const newEx = {
        id: 'cx_' + Date.now(),
        isCustom: true,
        name,
        muscleGroup: document.getElementById('newExMuscle').value,
        posture: document.getElementById('newExPosture').value,
        unilateral: document.getElementById('newExUnilateral').checked,
        defaultMinReps: 8,
        defaultMaxReps: 12,
        cue: cue || 'Custom movement.',
      };
      app.appData.customExercises = app.appData.customExercises || [];
      app.appData.customExercises.unshift(newEx);
      if (yt) {
        app.appData.exerciseMeta = app.appData.exerciseMeta || {};
        app.appData.exerciseMeta[newEx.id] = { youtubeUrl: KB.UI.normalizeUrl(yt) };
      }
      KB.saveStore(app.appData);
      document.getElementById('newExName').value = '';
      document.getElementById('newExCue').value = '';
      document.getElementById('newExYoutube').value = '';
      document.getElementById('newExUnilateral').checked = false;
      KB.UI.renderExercisePool(app);
      KB.UI.updateStorageSummary(app.appData);
      KB.UI.showToast(`Added "${name}" to pool!`);
    };

    // History & Chart toggles
    document.getElementById('historyFilterSelect').onchange = () => KB.UI.renderHistory(app);
    const setChartBtn = (mode) => {
      app.chartMode = mode;
      const map = { rounds: 'chartRoundsBtn', weight: 'chartWeightBtn', pct: 'chartPctBtn' };
      Object.keys(map).forEach(k => {
        document.getElementById(map[k]).className = k === mode
          ? 'px-2 py-1 rounded-md text-[11px] font-bold bg-amber-500 text-slate-950'
          : 'px-2 py-1 rounded-md text-[11px] font-bold text-slate-400 hover:text-white';
      });
      KB.UI.renderHistory(app);
    };
    document.getElementById('chartRoundsBtn').onclick = () => setChartBtn('rounds');
    document.getElementById('chartWeightBtn').onclick = () => setChartBtn('weight');
    document.getElementById('chartPctBtn').onclick = () => setChartBtn('pct');

    // Backup / Restore
    document.getElementById('exportDataBtn').onclick = () => {
      const blob = new Blob([JSON.stringify(app.appData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kettlebell-superset-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      KB.UI.showToast('Backup exported!');
    };
    document.getElementById('importDataInput').onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(reader.result);
          const resW = KB.mergeCustomWorkouts(app.appData.customWorkouts, data.customWorkouts);
          const resE = KB.mergeCustomExercises(app.appData.customExercises, data.customExercises);
          const resH = KB.mergeHistory(app.appData.history, data.history || data.historyData);
          app.appData.customWorkouts = resW.list;
          app.appData.customExercises = resE.list;
          app.appData.history = resH.list;
          if (data.exerciseMeta && typeof data.exerciseMeta === 'object') {
            app.appData.exerciseMeta = { ...data.exerciseMeta, ...(app.appData.exerciseMeta || {}) };
          }
          if (data.workoutSettings && typeof data.workoutSettings === 'object') {
            Object.keys(data.workoutSettings).forEach(wId => {
              if (!app.appData.workoutSettings[wId]) app.appData.workoutSettings[wId] = data.workoutSettings[wId];
            });
          }
          KB.saveStore(app.appData);
          app.loadActiveWorkout();
          KB.UI.renderWorkoutLibrary(app);
          KB.UI.renderHistory(app);
          KB.UI.showToast(`Imported ${resW.added} workout(s), ${resE.added} move(s), ${resH.added} session(s)!`);
        } catch {
          KB.UI.showToast('Invalid JSON backup file');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    };
    document.getElementById('clearDataBtn').onclick = () => {
      KB.UI.showConfirm('Clear All History?', 'Permanently delete all saved workout sessions? Custom workouts & exercises will remain.', () => {
        app.appData.history = [];
        KB.saveStore(app.appData);
        KB.UI.renderHistory(app);
        KB.UI.renderWizard(app);
        KB.UI.showToast('History cleared');
      });
    };
  }

  document.addEventListener('DOMContentLoaded', () => {
    KB.UI.syncSoundIcon(app.appData.soundEnabled);
    bindEvents();
    app.loadActiveWorkout();
    KB.UI.renderWorkoutLibrary(app);
    KB.UI.renderHistory(app);
    KB.UI.updateStorageSummary(app.appData);

    // Place a root guard behind the opening screenso swiping back never leaves a blank page
    history.replaceState({ root: true }, '');
    history.pushState({ tab: 'workout', subTab: 'library' }, '');
    
    window.addEventListener('popstate', (event) => {
      const st = event.state;
      if (!st || st.root || !st.tab) {
        history.pushState({ tab: 'workout', subTab: 'library' }, '');
        app.switchTab('workout', true);
        return;
      }
      app.switchTab(st.tab, true);
      if (st.tab === 'builder') {
        app.switchBuilderSubTab(st.subTab || 'library', true);
      }
    });

    if (initLoad.migratedAny) {
      const banner = document.getElementById('migrationBanner');
      const text = document.getElementById('migrationBannerText');
      text.textContent = `Recovered & migrated older data: ${initLoad.migratedWorkouts} custom workout${initLoad.migratedWorkouts === 1 ? '' : 's'} & ${initLoad.migratedHistory} session${initLoad.migratedHistory === 1 ? '' : 's'} merged into permanent storage.`;
      banner.classList.remove('hidden');
    }
  });
})();
