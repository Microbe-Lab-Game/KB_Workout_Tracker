window.KB = window.KB || {};

KB.STORAGE_KEY = 'kb_giant_set_data';

KB.createDefaultStore = function () {
  return {
    version: 1,
    migrationComplete: false,
    activeWorkoutId: 'full-body-chest-arms',
    soundEnabled: true,
    customWorkouts: [],
    customExercises: [],
    exerciseMeta: {},
    workoutSettings: {},
    history: [],
  };
};

KB.historyDedupKey = function (entry) {
  if (!entry || typeof entry !== 'object') return null;
  if (entry.id != null) return `id:${entry.id}`;
  if (entry.date && entry.workoutId) return `dw:${entry.date}|${entry.workoutId}`;
  return null;
};

KB.mergeCustomWorkouts = function (existing, incoming) {
  const map = new Map();
  (Array.isArray(existing) ? existing : []).forEach(w => {
    if (w && w.id && w.name && Array.isArray(w.exercises) && w.exercises.length > 0) map.set(w.id, w);
  });
  let added = 0;
  (Array.isArray(incoming) ? incoming : []).forEach(w => {
    if (w && w.id && w.name && Array.isArray(w.exercises) && w.exercises.length > 0 && !map.has(w.id)) {
      map.set(w.id, { ...w, isStandard: false });
      added++;
    }
  });
  return { list: Array.from(map.values()), added };
};

KB.mergeCustomExercises = function (existing, incoming) {
  const map = new Map();
  (Array.isArray(existing) ? existing : []).forEach(e => {
    if (e && e.id && e.name) map.set(e.id, e);
  });
  let added = 0;
  (Array.isArray(incoming) ? incoming : []).forEach(e => {
    if (e && e.id && e.name && !map.has(e.id)) {
      map.set(e.id, { ...e, isCustom: true });
      added++;
    }
  });
  return { list: Array.from(map.values()), added };
};

KB.mergeHistory = function (existing, incoming) {
  const map = new Map();
  (Array.isArray(existing) ? existing : []).forEach(h => {
    const k = KB.historyDedupKey(h);
    if (k) map.set(k, h);
  });
  let added = 0;
  (Array.isArray(incoming) ? incoming : []).forEach(h => {
    const k = KB.historyDedupKey(h);
    if (k && !map.has(k)) {
      map.set(k, h);
      added++;
    }
  });
  const sorted = Array.from(map.values()).sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  return { list: sorted, added };
};

KB.loadAndMigrateStore = function () {
  let store = KB.createDefaultStore();
  let migratedWorkouts = 0;
  let migratedHistory = 0;
  let migratedAny = false;
  let hasExistingPrimary = false;

  try {
    const rawMain = localStorage.getItem(KB.STORAGE_KEY);
    if (rawMain) {
      const parsed = JSON.parse(rawMain);
      if (parsed && typeof parsed === 'object') {
        hasExistingPrimary = true;
        store.version = 1;
        store.migrationComplete = Boolean(parsed.migrationComplete);
        if (parsed.activeWorkoutId) store.activeWorkoutId = parsed.activeWorkoutId;
        if (typeof parsed.soundEnabled === 'boolean') store.soundEnabled = parsed.soundEnabled;
        if (Array.isArray(parsed.customWorkouts)) store.customWorkouts = KB.mergeCustomWorkouts([], parsed.customWorkouts).list;
        if (Array.isArray(parsed.customExercises)) store.customExercises = KB.mergeCustomExercises([], parsed.customExercises).list;
        if (parsed.exerciseMeta && typeof parsed.exerciseMeta === 'object' && !Array.isArray(parsed.exerciseMeta)) {
          store.exerciseMeta = { ...parsed.exerciseMeta };
        }
        if (parsed.workoutSettings && typeof parsed.workoutSettings === 'object' && !Array.isArray(parsed.workoutSettings)) {
          store.workoutSettings = { ...parsed.workoutSettings };
        }
        if (Array.isArray(parsed.history)) store.history = KB.mergeHistory([], parsed.history).list;
      }
    }
  } catch (e) {
    console.warn('Failed to parse permanent store:', e);
  }

  // Only scan legacy keys ONCE ever. Once migrationComplete is true, deletes stay permanent.
  if (!store.migrationComplete && !hasExistingPrimary) {
    const legacyPrefixes = ['kb_', 'giant_set', 'kettlebell', 'kbg_', 'workout_'];
    try {
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || k === KB.STORAGE_KEY) continue;
        if (legacyPrefixes.some(p => k.toLowerCase().startsWith(p))) keys.push(k);
      }
      keys.forEach(k => {
        try {
          const val = JSON.parse(localStorage.getItem(k));
          if (!val || typeof val !== 'object') return;
          const lower = k.toLowerCase();
          if (Array.isArray(val) && lower.includes('custom')) {
            const res = KB.mergeCustomWorkouts(store.customWorkouts, val);
            store.customWorkouts = res.list;
            migratedWorkouts += res.added;
            if (res.added > 0) migratedAny = true;
          } else if (Array.isArray(val) && lower.includes('history')) {
            const res = KB.mergeHistory(store.history, val);
            store.history = res.list;
            migratedHistory += res.added;
            if (res.added > 0) migratedAny = true;
          } else if (!Array.isArray(val) && (val.customWorkouts || val.history || val.historyData)) {
            if (Array.isArray(val.customWorkouts)) {
              const resW = KB.mergeCustomWorkouts(store.customWorkouts, val.customWorkouts);
              store.customWorkouts = resW.list;
              migratedWorkouts += resW.added;
              if (resW.added > 0) migratedAny = true;
            }
            const incHist = Array.isArray(val.history) ? val.history : (Array.isArray(val.historyData) ? val.historyData : []);
            if (incHist.length > 0) {
              const resH = KB.mergeHistory(store.history, incHist);
              store.history = resH.list;
              migratedHistory += resH.added;
              if (resH.added > 0) migratedAny = true;
            }
          }
        } catch (err) {}
      });
    } catch (e) {}
  }

  store.migrationComplete = true;
  KB.saveStore(store);
  return { store, migratedAny, migratedWorkouts, migratedHistory };
};

KB.saveStore = function (obj) {
  try {
    obj.version = 1;
    localStorage.setItem(KB.STORAGE_KEY, JSON.stringify(obj));
  } catch (e) {
    console.warn('localStorage save failed:', e);
  }
};
