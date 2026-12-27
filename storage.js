window.KB = window.KB || {};

KB.STORAGE_KEY = 'kb_giant_set_data';

KB.defaultState = function () {
  return {
    version: 1,
    activeWorkoutId: 'full-body-chest-arms',
    customWorkouts: [],
    workoutSettings: {},
    history: []
  };
};

KB.loadState = function () {
  let state = KB.defaultState();
  try {
    const raw = localStorage.getItem(KB.STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        state = Object.assign(state, parsed);
      }
    }
  } catch (e) {
    console.warn('Could not read primary state:', e);
  }

  state.customWorkouts = Array.isArray(state.customWorkouts) ? state.customWorkouts : [];
  state.history = Array.isArray(state.history) ? state.history : [];
  state.workoutSettings = (state.workoutSettings && typeof state.workoutSettings === 'object') ? state.workoutSettings : {};

  // Automatic legacy key migration
  const migratedCount = KB.migrateLegacyKeys(state);
  state._migratedNotice = migratedCount > 0 ? `Recovered ${migratedCount} saved item(s) from an older version.` : '';

  // Ensure activeWorkoutId is valid
  if (!KB.getAllWorkouts(state).some(w => w.id === state.activeWorkoutId)) {
    state.activeWorkoutId = KB.STANDARD_WORKOUTS[0].id;
  }

  KB.saveState(state);
  return state;
};

KB.migrateLegacyKeys = function (state) {
  let recovered = 0;
  try {
    const legacyPrefixes = ['kb_', 'giant_set', 'kettlebell', 'kbg_', 'workout_'];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || key === KB.STORAGE_KEY) continue;
      if (!legacyPrefixes.some(p => key.toLowerCase().includes(p))) continue;

      const raw = localStorage.getItem(key);
      if (!raw || (!raw.startsWith('{') && !raw.startsWith('['))) continue;

      const data = JSON.parse(raw);
      const customList = Array.isArray(data.customWorkouts) ? data.customWorkouts : [];
      customList.forEach(cw => {
        if (cw && cw.id && !state.customWorkouts.some(x => x.id === cw.id)) {
          state.customWorkouts.push(cw);
          recovered++;
        }
      });

      const histList = Array.isArray(data.history) ? data.history : (Array.isArray(data) ? data : []);
      histList.forEach(h => {
        if (!h || !h.date) return;
        const dup = state.history.some(x => (h.id && x.id === h.id) || (x.date === h.date && x.workoutId === h.workoutId));
        if (!dup) {
          state.history.push(h);
          recovered++;
        }
      });
    }
  } catch (e) {
    console.warn('Legacy migration skipped:', e);
  }
  return recovered;
};

KB.saveState = function (state) {
  try {
    const copy = Object.assign({}, state);
    delete copy._migratedNotice;
    localStorage.setItem(KB.STORAGE_KEY, JSON.stringify(copy));
  } catch (e) {
    console.error('Failed to save state:', e);
  }
};

KB.getAllWorkouts = function (state) {
  return [...KB.STANDARD_WORKOUTS, ...(state.customWorkouts || [])];
};

KB.getActiveWorkout = function (state) {
  const all = KB.getAllWorkouts(state);
  return all.find(w => w.id === state.activeWorkoutId) || all[0];
};

KB.getWorkoutSettings = function (state, workout) {
  const saved = state.workoutSettings[workout.id] || {};
  const targets = saved.targets || {};
  workout.exercises.forEach(id => {
    if (typeof targets[id] !== 'number') {
      const ex = KB.getExercise(id);
      targets[id] = ex ? ex.defaultReps : 10;
    }
  });
  return {
    weightKg: typeof saved.weightKg === 'number' ? saved.weightKg : (workout.defaultWeightKg || 16),
    restSec: typeof saved.restSec === 'number' ? saved.restSec : (workout.defaultRestSec || 90),
    durationMin: typeof saved.durationMin === 'number' ? saved.durationMin : (workout.defaultDurationMin || 20),
    targets
  };
};

KB.exportBackup = function (state) {
  const copy = Object.assign({}, state);
  delete copy._migratedNotice;
  const blob = new Blob([JSON.stringify(copy, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kb-giant-set-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

KB.importBackup = function (state, file, onDone) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      let addedWorkouts = 0;
      let addedSessions = 0;

      if (Array.isArray(data.customWorkouts)) {
        data.customWorkouts.forEach(cw => {
          if (cw && cw.id && !state.customWorkouts.some(x => x.id === cw.id)) {
            state.customWorkouts.push(cw);
            addedWorkouts++;
          }
        });
      }
      if (Array.isArray(data.history)) {
        data.history.forEach(h => {
          if (!h || !h.date) return;
          const dup = state.history.some(x => (h.id && x.id === h.id) || (x.date === h.date && x.workoutId === h.workoutId));
          if (!dup) {
            state.history.push(h);
            addedSessions++;
          }
        });
      }
      if (data.workoutSettings && typeof data.workoutSettings === 'object') {
        state.workoutSettings = Object.assign({}, data.workoutSettings, state.workoutSettings);
      }
      KB.saveState(state);
      onDone(null, `Imported ${addedWorkouts} workout(s) & ${addedSessions} session(s).`);
    } catch (err) {
      onDone(err);
    }
  };
  reader.readAsText(file);
};
