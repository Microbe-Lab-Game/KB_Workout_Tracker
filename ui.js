window.KB = window.KB || {};

KB.UI = {
  chart: null,
  builderMuscleFilter: 'All',
  builderSelected: [],
  progressFilter: 'all',
  expandedCueId: null,

  showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
  },

  getProgressionSuggestion(state, workout, settings) {
    const recent = state.history.filter(h => h.workoutId === workout.id).slice(-2);
    if (!recent.length) return null;
    const last = recent[recent.length - 1];
    if (last.hitAllTargets) {
      const avgTarget = workout.exercises.reduce((sum, id) => sum + (settings.targets[id] || 10), 0) / workout.exercises.length;
      if (avgTarget < 12) {
        return {
          text: 'You hit all targets last session! Ready to add +1 rep across all moves.',
          actionLabel: 'Apply +1 Rep',
          apply: () => {
            workout.exercises.forEach(id => { settings.targets[id] = (settings.targets[id] || 10) + 1; });
            state.workoutSettings[workout.id] = settings;
            KB.saveState(state);
          }
        };
      }
      if (settings.restSec > 45) {
        return {
          text: 'Strong volume at 12+ reps! Ready to trim rest by 15 seconds.',
          actionLabel: 'Apply -15s Rest',
          apply: () => {
            settings.restSec = Math.max(30, settings.restSec - 15);
            state.workoutSettings[workout.id] = settings;
            KB.saveState(state);
          }
        };
      }
      return {
        text: 'Crushing reps and rest! Ready to move up +4kg and reset reps to 8.',
        actionLabel: 'Apply +4kg Bell',
        apply: () => {
          settings.weightKg = settings.weightKg + 4;
          workout.exercises.forEach(id => { settings.targets[id] = 8; });
          state.workoutSettings[workout.id] = settings;
          KB.saveState(state);
        }
      };
    }
    return null;
  },

  render(app) {
    const { state, session, activeTab } = app;
    const header = document.getElementById('appHeader');
    const footer = document.getElementById('stickyRoundFooter');
    const main = document.getElementById('appMain');

    document.querySelectorAll('.tab-btn').forEach(btn => {
      const active = btn.dataset.tab === activeTab;
      btn.className = `tab-btn px-3 py-1.5 rounded-lg text-xs font-bold transition ${
        active ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-slate-100'
      }`;
    });

    const isRoundView = activeTab === 'workout' && session.viewMode === 'round';
    header.classList.toggle('hidden', isRoundView);
    footer.classList.toggle('hidden', !isRoundView);
    main.classList.toggle('pb-36', isRoundView);

    if (isRoundView) this.updateFooterClock(session);

    if (activeTab === 'workout') this.renderWorkoutTab(main, app);
    else if (activeTab === 'workouts') this.renderPlansTab(main, app);
    else this.renderProgressTab(main, app);
  },

  updateFooterClock(session) {
    const el = document.getElementById('footerSessionTime');
    if (!el) return;
    const remaining = session.targetDurationSec - session.elapsedSec;
    if (remaining >= 0) {
      el.textContent = KB.Timers.formatMMSS(remaining);
      el.className = 'text-base font-extrabold tabular-nums text-amber-400';
    } else {
      el.textContent = '+' + KB.Timers.formatMMSS(Math.abs(remaining));
      el.className = 'text-base font-extrabold tabular-nums text-rose-400';
    }
  },

  renderWorkoutTab(main, app) {
    const { state, session } = app;
    const workout = KB.getActiveWorkout(state);
    const settings = KB.getWorkoutSettings(state, workout);

    if (session.viewMode === 'round') {
      const rows = workout.exercises.map((id, idx) => {
        const ex = KB.getExercise(id);
        if (!ex) return '';
        const target = settings.targets[id] || ex.defaultReps;
        const isOpen = this.expandedCueId === id;
        return `
          <div data-cue-toggle="${id}" class="cursor-pointer bg-slate-900 border ${isOpen ? 'border-amber-500/50' : 'border-slate-800'} rounded-xl px-3.5 py-2 transition">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-3 min-w-0">
                <span class="w-6 h-6 rounded-full bg-slate-800 text-amber-400 text-xs font-extrabold flex items-center justify-center shrink-0">${idx + 1}</span>
                <div class="min-w-0">
                  <div class="text-base sm:text-lg font-bold text-slate-100 leading-tight truncate">${ex.name}</div>
                  <div class="text-[11px] text-slate-400">${KB.POSTURE_LABELS[ex.posture] || ''}${ex.unilateral ? ' • /side' : ''}</div>
                </div>
              </div>
              <div class="bg-amber-500/15 text-amber-300 border border-amber-500/30 px-2.5 py-1 rounded-lg text-sm sm:text-base font-extrabold tabular-nums shrink-0">${target}</div>
            </div>
            ${isOpen ? `<div class="mt-2 pt-2 border-t border-slate-800 text-xs text-slate-300">${ex.cue}</div>` : ''}
          </div>`;
      }).join('');

      document.getElementById('completeRoundBtn').textContent = `Complete Round ${session.round} & Start Rest`;

      main.innerHTML = `
        <div class="flex items-center justify-between px-1 pb-1">
          <div class="text-sm font-extrabold text-amber-400 uppercase tracking-wider">Round ${session.round} • ${settings.weightKg}kg</div>
          <button id="finishWorkoutEarlyBtn" class="text-xs font-bold text-slate-400 hover:text-rose-400">Finish &amp; Save</button>
        </div>
        <div class="space-y-2">${rows}</div>
      `;
      document.getElementById('finishWorkoutEarlyBtn').onclick = () => app.finishSession();
      main.querySelectorAll('[data-cue-toggle]').forEach(el => {
        el.onclick = () => {
          const id = el.dataset.cueToggle;
          this.expandedCueId = this.expandedCueId === id ? null : id;
          this.render(app);
        };
      });
      return;
    }

    if (session.viewMode === 'rest') {
      const remaining = session.targetDurationSec - session.elapsedSec;
      const rows = workout.exercises.map((id, idx) => {
        const ex = KB.getExercise(id);
        if (!ex) return '';
        const target = settings.targets[id] || ex.defaultReps;
        const actual = typeof session.currentActuals[id] === 'number' ? session.currentActuals[id] : target;
        const missed = actual < target;
        return `
          <div class="bg-slate-900 border ${missed ? 'border-amber-500/50' : 'border-slate-800'} rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div class="min-w-0">
              <div class="text-sm font-bold text-slate-100 truncate">${idx + 1}. ${ex.name}</div>
              <div class="text-[11px] text-slate-400">Target: ${target}${ex.unilateral ? '/side' : ''}</div>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <button data-step="${id}" data-delta="-1" class="w-9 h-9 rounded-lg bg-slate-800 text-slate-100 text-lg font-bold active:bg-slate-700">−</button>
              <span class="w-7 text-center text-base font-extrabold tabular-nums ${missed ? 'text-amber-400' : 'text-emerald-400'}">${actual}</span>
              <button data-step="${id}" data-delta="1" class="w-9 h-9 rounded-lg bg-slate-800 text-slate-100 text-lg font-bold active:bg-slate-700">+</button>
            </div>
          </div>`;
      }).join('');

      main.innerHTML = `
        <div class="bg-slate-900 border border-amber-500/40 rounded-2xl p-4 text-center space-y-2 shadow-lg">
          <div class="flex items-center justify-between text-xs font-bold text-slate-400">
            <span>REST • ROUND ${session.round} DONE</span>
            <span class="${remaining < 0 ? 'text-rose-400' : 'text-slate-300'} tabular-nums">
              ${remaining < 0 ? '+' + KB.Timers.formatMMSS(Math.abs(remaining)) + ' OT' : KB.Timers.formatMMSS(remaining) + ' left'}
            </span>
          </div>
          <div id="restClockDisplay" class="text-5xl font-extrabold tabular-nums text-amber-400">${KB.Timers.formatMMSS(session.restRemainingSec)}</div>
          <div class="flex gap-2 pt-1">
            <button id="skipRestBtn" class="flex-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold py-2.5 rounded-xl text-sm">Start Round ${session.round + 1}</button>
            <button id="finishInRestBtn" class="px-4 bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold py-2.5 rounded-xl text-sm">Finish &amp; Save</button>
          </div>
        </div>
        <div class="text-xs font-bold text-slate-400 px-1 pt-1">Log any missed reps during rest (untouched = hit target):</div>
        <div class="space-y-2">${rows}</div>
      `;

      document.getElementById('skipRestBtn').onclick = () => app.startNextRound();
      document.getElementById('finishInRestBtn').onclick = () => app.finishSession();
      main.querySelectorAll('[data-step]').forEach(btn => {
        btn.onclick = () => {
          const id = btn.dataset.step;
          const delta = parseInt(btn.dataset.delta, 10);
          const target = settings.targets[id] || 10;
          const cur = typeof session.currentActuals[id] === 'number' ? session.currentActuals[id] : target;
          session.currentActuals[id] = Math.max(0, cur + delta);
          this.render(app);
        };
      });
      return;
    }

    // OVERVIEW MODE
    const allWorkouts = KB.getAllWorkouts(state);
    const options = allWorkouts.map(w => `<option value="${w.id}" ${w.id === workout.id ? 'selected' : ''}>${w.name}</option>`).join('');
    const suggestion = this.getProgressionSuggestion(state, workout, settings);
    const presets = [10, 15, 20, 25, 30, 40];
    const presetPills = presets.map(m => `
      <button data-dur-preset="${m}" class="px-2.5 py-1 rounded-lg text-xs font-bold border transition ${
        settings.durationMin === m
          ? 'bg-amber-500 text-slate-950 border-amber-500'
          : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600'
      }">${m}m</button>`).join('');

    const previewRows = workout.exercises.map((id, idx) => {
      const ex = KB.getExercise(id);
      if (!ex) return '';
      const target = settings.targets[id] || ex.defaultReps;
      const isOpen = this.expandedCueId === id;
      return `
        <div data-cue-toggle="${id}" class="cursor-pointer py-2.5 border-b border-slate-800/70 last:border-0">
          <div class="flex items-center justify-between">
            <div class="min-w-0 pr-2">
              <div class="text-sm font-semibold text-slate-100 truncate">${idx + 1}. ${ex.name}</div>
              <div class="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                <span>${ex.muscle}</span>
                <span class="px-1.5 py-0.2 bg-slate-800 text-slate-300 rounded text-[10px]">${KB.POSTURE_LABELS[ex.posture]}</span>
                ${ex.unilateral ? '<span class="px-1.5 py-0.2 bg-sky-500/15 text-sky-300 rounded text-[10px]">/side</span>' : ''}
              </div>
            </div>
            <div class="text-sm font-bold text-amber-400 tabular-nums shrink-0">${target}</div>
          </div>
          ${isOpen ? `<div class="mt-1.5 text-xs text-slate-300 bg-slate-950/70 rounded-lg px-2.5 py-1.5">${ex.cue}</div>` : ''}
        </div>`;
    }).join('');

    main.innerHTML = `
      ${state._migratedNotice ? `
        <div class="bg-emerald-950/70 border border-emerald-500/40 rounded-xl px-3 py-2 flex items-center justify-between text-xs text-emerald-200">
          <span>${state._migratedNotice}</span>
          <button id="dismissMigrateBtn" class="font-bold text-emerald-400 ml-2">OK</button>
        </div>` : ''}

      <div class="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-lg">
        <div class="space-y-1">
          <label class="block text-[11px] uppercase tracking-wider text-slate-400 font-bold">Active Workout</label>
          <select id="activeWorkoutSelect" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-100 focus:outline-none focus:border-amber-500">
            ${options}
          </select>
        </div>

        <div class="grid grid-cols-3 gap-2 pt-1">
          <div class="bg-slate-950 border border-slate-800 rounded-xl p-2 text-center">
            <div class="text-[10px] uppercase text-slate-400 font-bold">Weight</div>
            <div class="flex items-center justify-center gap-1.5 mt-1">
              <button id="wtDec" class="w-6 h-6 bg-slate-800 rounded text-xs font-bold">−</button>
              <span class="text-sm font-extrabold tabular-nums">${settings.weightKg}kg</span>
              <button id="wtInc" class="w-6 h-6 bg-slate-800 rounded text-xs font-bold">+</button>
            </div>
          </div>
          <div class="bg-slate-950 border border-slate-800 rounded-xl p-2 text-center">
            <div class="text-[10px] uppercase text-slate-400 font-bold">Rest</div>
            <div class="flex items-center justify-center gap-1.5 mt-1">
              <button id="restDec" class="w-6 h-6 bg-slate-800 rounded text-xs font-bold">−</button>
              <span class="text-sm font-extrabold tabular-nums">${settings.restSec}s</span>
              <button id="restInc" class="w-6 h-6 bg-slate-800 rounded text-xs font-bold">+</button>
            </div>
          </div>
          <div class="bg-slate-950 border border-slate-800 rounded-xl p-2 text-center">
            <div class="text-[10px] uppercase text-slate-400 font-bold">Length</div>
            <div class="flex items-center justify-center gap-1.5 mt-1">
              <button id="durDec" class="w-6 h-6 bg-slate-800 rounded text-xs font-bold">−</button>
              <span class="text-sm font-extrabold tabular-nums">${settings.durationMin}m</span>
              <button id="durInc" class="w-6 h-6 bg-slate-800 rounded text-xs font-bold">+</button>
            </div>
          </div>
        </div>

        <div class="flex flex-wrap gap-1.5 justify-center">${presetPills}</div>

        ${suggestion ? `
          <div class="bg-amber-500/10 border border-amber-500/40 rounded-xl p-3 flex items-center justify-between gap-3">
            <div class="text-xs text-amber-200 leading-snug"><strong class="text-amber-400">Progression Wizard:</strong> ${suggestion.text}</div>
            <button id="applySuggestionBtn" class="shrink-0 bg-amber-500 text-slate-950 font-extrabold text-xs px-3 py-2 rounded-lg">${suggestion.actionLabel}</button>
          </div>` : ''}

        <button id="startWorkoutBtn" class="w-full bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-slate-950 font-extrabold py-3.5 rounded-xl text-base shadow-lg transition">
          Start Round 1 (${settings.durationMin}:00)
        </button>
      </div>

      <div class="bg-slate-900 border border-slate-800 rounded-2xl p-4">
        <div class="flex items-center justify-between mb-2">
          <div class="text-xs uppercase tracking-wider text-slate-400 font-bold">Exercises (${workout.exercises.length})</div>
          <div class="text-[10px] text-slate-500">Tap any row for form cue</div>
        </div>
        <div>${previewRows}</div>
      </div>
    `;

    const dismissBtn = document.getElementById('dismissMigrateBtn');
    if (dismissBtn) dismissBtn.onclick = () => { state._migratedNotice = ''; this.render(app); };

    document.getElementById('activeWorkoutSelect').onchange = e => {
      state.activeWorkoutId = e.target.value;
      KB.saveState(state);
      const nw = KB.getActiveWorkout(state);
      const ns = KB.getWorkoutSettings(state, nw);
      session.targetDurationSec = ns.durationMin * 60;
      this.render(app);
    };

    const updateSetting = (fn) => {
      fn();
      state.workoutSettings[workout.id] = settings;
      KB.saveState(state);
      session.targetDurationSec = settings.durationMin * 60;
      this.render(app);
    };
    document.getElementById('wtDec').onclick = () => updateSetting(() => settings.weightKg = Math.max(4, settings.weightKg - 2));
    document.getElementById('wtInc').onclick = () => updateSetting(() => settings.weightKg += 2);
    document.getElementById('restDec').onclick = () => updateSetting(() => settings.restSec = Math.max(15, settings.restSec - 15));
    document.getElementById('restInc').onclick = () => updateSetting(() => settings.restSec += 15);
    document.getElementById('durDec').onclick = () => updateSetting(() => settings.durationMin = Math.max(5, settings.durationMin - 1));
    document.getElementById('durInc').onclick = () => updateSetting(() => settings.durationMin += 1);

    main.querySelectorAll('[data-dur-preset]').forEach(btn => {
      btn.onclick = () => updateSetting(() => settings.durationMin = parseInt(btn.dataset.durPreset, 10));
    });

    main.querySelectorAll('[data-cue-toggle]').forEach(el => {
      el.onclick = () => {
        const id = el.dataset.cueToggle;
        this.expandedCueId = this.expandedCueId === id ? null : id;
        this.render(app);
      };
    });

    const applyBtn = document.getElementById('applySuggestionBtn');
    if (applyBtn && suggestion) {
      applyBtn.onclick = () => {
        suggestion.apply();
        this.showToast('Progression applied!');
        this.render(app);
      };
    }

    document.getElementById('startWorkoutBtn').onclick = () => app.startWorkout();
  },

  renderPlansTab(main, app) {
    const { state } = app;
    const allWorkouts = KB.getAllWorkouts(state);
    const muscles = ['All', ...Array.from(new Set(KB.EXERCISES.map(e => e.muscle)))];

    const cards = allWorkouts.map(w => {
      const isActive = w.id === state.activeWorkoutId;
      const isCustom = state.customWorkouts.some(cw => cw.id === w.id);
      return `
        <div data-select-workout="${w.id}" class="cursor-pointer bg-slate-900 border ${isActive ? 'border-amber-500' : 'border-slate-800 hover:border-slate-600'} rounded-2xl p-4 flex items-center justify-between gap-3 transition">
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <span class="font-bold text-slate-100 truncate">${w.name}</span>
              ${isActive ? '<span class="text-[10px] bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full font-bold">Active</span>' : ''}
              ${isCustom ? '<span class="text-[10px] bg-sky-500/20 text-sky-300 px-2 py-0.5 rounded-full font-bold">Custom</span>' : ''}
            </div>
            <div class="text-xs text-slate-400 mt-0.5">${w.exercises.length} moves • ${w.defaultWeightKg || 16}kg • ${w.defaultDurationMin || 20} min</div>
          </div>
          ${isCustom ? `<button data-delete-workout="${w.id}" class="text-xs text-rose-400 font-bold px-2 py-1 hover:bg-rose-500/10 rounded">Delete</button>` : ''}
        </div>`;
    }).join('');

    const filterPills = muscles.map(m => `
      <button data-muscle-filter="${m}" class="px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${
        this.builderMuscleFilter === m
          ? 'bg-amber-500 text-slate-950 border-amber-500'
          : 'bg-slate-950 text-slate-300 border-slate-800'
      }">${m}</button>`).join('');

    const filteredPool = KB.EXERCISES.filter(ex => this.builderMuscleFilter === 'All' || ex.muscle === this.builderMuscleFilter);
    const poolItems = filteredPool.map(ex => {
      const checked = this.builderSelected.includes(ex.id);
      return `
        <label class="flex items-center justify-between bg-slate-950 border ${checked ? 'border-amber-500/50' : 'border-slate-800'} rounded-lg px-3 py-2 text-xs cursor-pointer">
          <span class="flex items-center gap-2 min-w-0">
            <input type="checkbox" value="${ex.id}" ${checked ? 'checked' : ''} class="builder-check accent-amber-500 shrink-0" />
            <span class="font-semibold text-slate-100 truncate">${ex.name}</span>
          </span>
          <span class="flex items-center gap-1.5 shrink-0 ml-2">
            <span class="text-[10px] text-slate-400">${ex.muscle}</span>
            <span class="px-1.5 py-0.5 bg-slate-800 text-slate-300 rounded text-[10px]">${KB.POSTURE_LABELS[ex.posture]}</span>
          </span>
        </label>`;
    }).join('');

    main.innerHTML = `
      <div class="space-y-2">${cards}</div>

      <div class="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 mt-4">
        <div class="flex items-center justify-between">
          <h2 class="text-sm font-extrabold text-amber-400">Create Custom Workout</h2>
          <button id="autoOrderBtn" class="text-xs font-bold bg-sky-500/15 text-sky-300 border border-sky-500/30 px-2.5 py-1 rounded-lg hover:bg-sky-500/25">Auto-Order for Flow</button>
        </div>
        <input id="customNameInput" type="text" placeholder="Workout name (e.g. Morning Armor)" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500" />
        <div class="flex flex-wrap gap-1.5">${filterPills}</div>
        <div class="max-h-56 overflow-y-auto space-y-1.5 pr-1">${poolItems}</div>
        <div class="text-[11px] text-slate-400">${this.builderSelected.length} exercise(s) selected</div>
        <button id="saveCustomBtn" class="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold py-2.5 rounded-xl text-sm">Save Custom Workout</button>
      </div>
    `;

    main.querySelectorAll('[data-select-workout]').forEach(el => {
      el.onclick = e => {
        if (e.target.dataset.deleteWorkout) return;
        state.activeWorkoutId = el.dataset.selectWorkout;
        KB.saveState(state);
        app.activeTab = 'workout';
        this.showToast('Workout selected');
        this.render(app);
      };
    });

    main.querySelectorAll('[data-delete-workout]').forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        const id = btn.dataset.deleteWorkout;
        state.customWorkouts = state.customWorkouts.filter(w => w.id !== id);
        if (state.activeWorkoutId === id) state.activeWorkoutId = KB.STANDARD_WORKOUTS[0].id;
        KB.saveState(state);
        this.showToast('Custom workout deleted');
        this.render(app);
      };
    });

    main.querySelectorAll('[data-muscle-filter]').forEach(btn => {
      btn.onclick = () => {
        this.builderMuscleFilter = btn.dataset.muscleFilter;
        this.render(app);
      };
    });

    main.querySelectorAll('.builder-check').forEach(cb => {
      cb.onchange = () => {
        if (cb.checked) {
          if (!this.builderSelected.includes(cb.value)) this.builderSelected.push(cb.value);
        } else {
          this.builderSelected = this.builderSelected.filter(id => id !== cb.value);
        }
        this.render(app);
      };
    });

    document.getElementById('autoOrderBtn').onclick = () => {
      this.builderSelected = KB.autoOrderExercises(this.builderSelected);
      this.showToast('Ordered: Floor → Hinge → Standing → Overhead');
    };

    document.getElementById('saveCustomBtn').onclick = () => {
      const name = (document.getElementById('customNameInput').value || '').trim();
      if (!name || this.builderSelected.length < 2) {
        this.showToast('Enter a name and pick at least 2 exercises');
        return;
      }
      const ordered = KB.autoOrderExercises(this.builderSelected);
      const nw = {
        id: 'custom-' + Date.now(),
        name,
        description: 'Custom superset',
        defaultWeightKg: 16,
        defaultRestSec: 90,
        defaultDurationMin: 20,
        exercises: ordered
      };
      state.customWorkouts.push(nw);
      state.activeWorkoutId = nw.id;
      this.builderSelected = [];
      KB.saveState(state);
      this.showToast('Custom workout saved!');
      app.activeTab = 'workout';
      this.render(app);
    };
  },

  renderProgressTab(main, app) {
    const { state } = app;
    const allWorkouts = KB.getAllWorkouts(state);
    const filterOptions = [
      `<option value="all" ${this.progressFilter === 'all' ? 'selected' : ''}>All Workouts</option>`,
      ...allWorkouts.map(w => `<option value="${w.id}" ${this.progressFilter === w.id ? 'selected' : ''}>${w.name}</option>`)
    ].join('');

    const filtered = state.history.filter(h => this.progressFilter === 'all' || h.workoutId === this.progressFilter);

    const histRows = [...filtered].reverse().map(h => {
      const elapsed = KB.Timers.formatMMSS(h.elapsedSec || 0);
      const target = KB.Timers.formatMMSS(h.targetDurationSec || 1200);
      const ot = h.overtimeSec > 0 ? ` (+${KB.Timers.formatMMSS(h.overtimeSec)} OT)` : '';
      return `
        <div class="bg-slate-900 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="text-sm font-bold text-slate-100 truncate">${h.workoutName}</div>
            <div class="text-[11px] text-slate-400">${new Date(h.date).toLocaleDateString()} • ${h.rounds} round(s) • ${h.weightKg}kg</div>
          </div>
          <div class="text-right shrink-0">
            <div class="text-xs font-extrabold tabular-nums ${h.overtimeSec > 0 ? 'text-amber-400' : 'text-emerald-400'}">${elapsed} / ${target}${ot}</div>
            <div class="text-[10px] text-slate-400">${h.hitAllTargets ? 'All targets hit' : 'Missed some reps'}</div>
          </div>
        </div>`;
    }).join('');

    main.innerHTML = `
      <!-- Backup & Restore Card -->
      <div class="bg-slate-900 border border-slate-700 rounded-2xl p-4 space-y-2.5">
        <div class="flex items-center justify-between">
          <h2 class="text-sm font-extrabold text-amber-400">Backup &amp; Restore</h2>
          <span class="text-[11px] text-slate-400">${state.customWorkouts.length} custom • ${state.history.length} sessions</span>
        </div>
        <div class="flex gap-2">
          <button id="exportJsonBtn" class="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold py-2 rounded-xl text-xs">Export Backup (.json)</button>
          <label class="flex-1 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 font-bold py-2 rounded-xl text-xs text-center cursor-pointer">
            Import Backup (.json)
            <input id="importJsonInput" type="file" accept=".json" class="hidden" />
          </label>
        </div>
      </div>

      <!-- Progress Chart Card -->
      <div class="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-sm font-extrabold text-slate-100">Progress Trend</h2>
          <select id="progressFilterSelect" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs font-semibold text-slate-200 focus:outline-none focus:border-amber-500">
            ${filterOptions}
          </select>
        </div>
        ${filtered.length ? '<div class="h-48"><canvas id="progressChart"></canvas></div>' : '<div class="text-xs text-slate-500 text-center py-6">Complete a session to plot your rounds &amp; weight trend.</div>'}
      </div>

      <!-- History List -->
      <div class="space-y-2">
        <h2 class="text-xs uppercase tracking-wider text-slate-400 font-bold px-1">Session History</h2>
        ${histRows || '<div class="text-sm text-slate-500 text-center py-8 bg-slate-900 border border-slate-800 rounded-2xl">No sessions logged yet. Finish a workout to start tracking!</div>'}
      </div>
    `;

    document.getElementById('exportJsonBtn').onclick = () => {
      KB.exportBackup(state);
      this.showToast('Backup downloaded');
    };

    document.getElementById('importJsonInput').onchange = e => {
      const file = e.target.files[0];
      if (!file) return;
      KB.importBackup(state, file, (err, msg) => {
        if (err) this.showToast('Invalid backup file');
        else {
          this.showToast(msg);
          this.render(app);
        }
      });
    };

    document.getElementById('progressFilterSelect').onchange = e => {
      this.progressFilter = e.target.value;
      this.render(app);
    };

    if (filtered.length && window.Chart) {
      const canvas = document.getElementById('progressChart');
      if (canvas) {
        if (this.chart) this.chart.destroy();
        this.chart = new Chart(canvas, {
          type: 'line',
          data: {
            labels: filtered.map(h => new Date(h.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })),
            datasets: [
              {
                label: 'Rounds',
                data: filtered.map(h => h.rounds),
                borderColor: '#f59e0b',
                backgroundColor: 'rgba(245, 158, 11, 0.15)',
                tension: 0.3,
                fill: true,
                yAxisID: 'y'
              },
              {
                label: 'Weight (kg)',
                data: filtered.map(h => h.weightKg),
                borderColor: '#38bdf8',
                tension: 0.3,
                yAxisID: 'y1'
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { labels: { color: '#cbd5e1', font: { size: 11 } } } },
            scales: {
              x: { ticks: { color: '#94a3b8', font: { size: 10 } }, grid: { color: 'rgba(148,163,184,0.1)' } },
              y: { position: 'left', ticks: { color: '#f59e0b', stepSize: 1 }, grid: { color: 'rgba(148,163,184,0.1)' } },
              y1: { position: 'right', ticks: { color: '#38bdf8' }, grid: { drawOnChartArea: false } }
            }
          }
        });
      }
    }
  }
};
