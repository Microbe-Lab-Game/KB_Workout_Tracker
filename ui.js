window.KB = window.KB || {};

KB.UI = {
  toastTimer: null,
  progressChart: null,

  diagramState: {
    scale: 1,
    tx: 0,
    ty: 0,
    startX: 0,
    startY: 0,
    startTx: 0,
    startTy: 0,
    pinchStartDist: 0,
    pinchStartScale: 1,
    lastTap: 0,
    dragging: false,
    initialized: false,
  },

  formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  },

  showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
  },

  showConfirm(title, message, onConfirm) {
    const modal = document.getElementById('confirmModal');
    document.getElementById('confirmTitle').textContent = title;
    document.getElementById('confirmMessage').textContent = message;
    modal.classList.remove('hidden');
    const close = () => modal.classList.add('hidden');
    document.getElementById('confirmCancelBtn').onclick = close;
    document.getElementById('confirmOkBtn').onclick = () => { close(); onConfirm(); };
  },

  syncSoundIcon(enabled) {
    document.getElementById('soundOnIcon').classList.toggle('hidden', !enabled);
    document.getElementById('soundOffIcon').classList.toggle('hidden', enabled);
  },

  updateStorageSummary(appData) {
    const el = document.getElementById('storageSummaryText');
    if (!el) return;
    const cCount = appData.customWorkouts.length;
    const hCount = appData.history.length;
    const eCount = (appData.customExercises || []).length;
    el.textContent = `${cCount} custom workout${cCount === 1 ? '' : 's'} • ${eCount} custom move${eCount === 1 ? '' : 's'} • ${hCount} session${hCount === 1 ? '' : 's'}`;
  },

  getDiagramSrc(itemId, appData) {
    const meta = (appData.exerciseMeta && appData.exerciseMeta[itemId]) || {};
    if (meta.diagramSrc) return meta.diagramSrc;
    // Built-in exercises automatically look inside diagrams/<id>.jpg
    const isBuiltIn = KB.EXERCISE_POOL.some(e => e.id === itemId);
    return isBuiltIn ? `diagrams/${itemId}.jpg` : '';
  },

  updateDiagramTransform() {
    const img = document.getElementById('diagramModalImg');
    const pctBtn = document.getElementById('diagramResetZoomBtn');
    if (!img) return;
    const { scale, tx, ty } = this.diagramState;
    img.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
    if (pctBtn) pctBtn.textContent = `${Math.round(scale * 100)}%`;
  },

  resetDiagramZoom() {
    this.diagramState.scale = 1;
    this.diagramState.tx = 0;
    this.diagramState.ty = 0;
    this.updateDiagramTransform();
  },

  initDiagramModal() {
    if (this.diagramState.initialized) return;
    const modal = document.getElementById('diagramModal');
    const viewport = document.getElementById('diagramViewport');
    const img = document.getElementById('diagramModalImg');
    if (!modal || !viewport || !img) return;

    this.diagramState.initialized = true;
    const st = this.diagramState;

    const closeModal = () => {
      modal.classList.add('hidden');
      img.src = '';
    };

    document.getElementById('diagramCloseBtn').onclick = closeModal;
    document.getElementById('diagramResetZoomBtn').onclick = () => this.resetDiagramZoom();
    document.getElementById('diagramZoomInBtn').onclick = () => {
      st.scale = Math.min(4, +(st.scale + 0.5).toFixed(2));
      this.updateDiagramTransform();
    };
    document.getElementById('diagramZoomOutBtn').onclick = () => {
      st.scale = Math.max(1, +(st.scale - 0.5).toFixed(2));
      if (st.scale === 1) { st.tx = 0; st.ty = 0; }
      this.updateDiagramTransform();
    };

    const getDist = (t1, t2) => Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);

    viewport.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        st.dragging = false;
        st.pinchStartDist = getDist(e.touches[0], e.touches[1]);
        st.pinchStartScale = st.scale;
      } else if (e.touches.length === 1) {
        const now = Date.now();
        if (now - st.lastTap < 280) {
          if (st.scale > 1) this.resetDiagramZoom();
          else { st.scale = 2.5; this.updateDiagramTransform(); }
          st.lastTap = 0;
          return;
        }
        st.lastTap = now;
        if (st.scale > 1) {
          st.dragging = true;
          st.startX = e.touches[0].clientX;
          st.startY = e.touches[0].clientY;
          st.startTx = st.tx;
          st.startTy = st.ty;
        }
      }
    }, { passive: true });

    viewport.addEventListener('touchmove', (e) => {
      if (e.touches.length === 2 && st.pinchStartDist > 0) {
        const nextScale = st.pinchStartScale * (getDist(e.touches[0], e.touches[1]) / st.pinchStartDist);
        st.scale = Math.min(4, Math.max(1, nextScale));
        if (st.scale === 1) { st.tx = 0; st.ty = 0; }
        this.updateDiagramTransform();
      } else if (e.touches.length === 1 && st.dragging && st.scale > 1) {
        st.tx = st.startTx + (e.touches[0].clientX - st.startX);
        st.ty = st.startTy + (e.touches[0].clientY - st.startY);
        this.updateDiagramTransform();
      }
    }, { passive: true });

    viewport.addEventListener('touchend', (e) => {
      if (e.touches.length < 2) st.pinchStartDist = 0;
      if (e.touches.length === 0) st.dragging = false;
    });

    img.addEventListener('dblclick', () => {
      if (st.scale > 1) this.resetDiagramZoom();
      else { st.scale = 2.5; this.updateDiagramTransform(); }
    });
    viewport.addEventListener('mousedown', (e) => {
      if (st.scale <= 1) return;
      st.dragging = true;
      st.startX = e.clientX;
      st.startY = e.clientY;
      st.startTx = st.tx;
      st.startTy = st.ty;
    });
    window.addEventListener('mousemove', (e) => {
      if (!st.dragging) return;
      st.tx = st.startTx + (e.clientX - st.startX);
      st.ty = st.startTy + (e.clientY - st.startY);
      this.updateDiagramTransform();
    });
    window.addEventListener('mouseup', () => { st.dragging = false; });

    viewport.addEventListener('click', (e) => {
      if (e.target === viewport && st.scale === 1) closeModal();
    });
  },

  openDiagramModal(src, title) {
    this.initDiagramModal();
    const modal = document.getElementById('diagramModal');
    const img = document.getElementById('diagramModalImg');
    const titleEl = document.getElementById('diagramModalTitle');
    if (!modal || !img || !src) return;
    if (titleEl) titleEl.textContent = title || 'Exercise Diagram';
    img.src = src;
    this.resetDiagramZoom();
    modal.classList.remove('hidden');
  },

  renderCueDrawer(itemId, cueText, app) {
    const isBuiltIn = KB.EXERCISE_POOL.some(e => e.id === itemId);
    const meta = (app.appData.exerciseMeta && app.appData.exerciseMeta[itemId]) || {};
    const diagramSrc = this.getDiagramSrc(itemId, app.appData);
    return `
      <div class="mt-2 text-xs text-slate-300 bg-slate-950/80 rounded-lg p-2.5 border border-slate-800 space-y-2.5">
        <p class="leading-relaxed">${cueText || 'No description added yet.'}</p>
        ${diagramSrc ? `
          <div class="rounded-lg overflow-hidden border border-slate-800 bg-slate-900">
            <img src="${diagramSrc}" alt="Exercise diagram" loading="lazy"
              onerror="this.parentElement.style.display='none'"
              class="w-full max-h-64 object-contain bg-slate-950 cursor-pointer" data-zoom-img="${itemId}" />
          </div>` : ''}
        ${!isBuiltIn ? `
          <div class="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-800/80">
            <div class="flex items-center gap-2">
              <label class="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/35 text-[11px] font-bold">
                ${meta.diagramSrc ? 'Replace Image' : '+ Upload Diagram'}
                <input type="file" accept="image/*" data-upload-diagram="${itemId}" class="hidden" />
              </label>
              <button type="button" data-path-diagram="${itemId}" class="text-[11px] font-bold text-slate-400 hover:text-amber-300">
                ${meta.diagramSrc ? 'Edit Path' : 'Set Path/URL'}
              </button>
            </div>
            ${meta.diagramSrc ? `<button type="button" data-rm-diagram="${itemId}" class="text-[11px] font-bold text-red-400 hover:text-red-300">Remove</button>` : ''}
          </div>` : ''}
      </div>`;
  },

  bindCueDrawerEvents(container, app) {
    container.querySelectorAll('[data-cue-toggle]').forEach(btn => {
      btn.onclick = () => {
        const el = document.getElementById(`cue-${btn.dataset.cueToggle}`);
        if (el) el.classList.toggle('open');
      };
    });

    container.querySelectorAll('[data-zoom-img]').forEach(img => {
      img.onclick = (e) => {
        e.stopPropagation();
        const id = img.dataset.zoomImg;
        const ex = KB.getExerciseById(id, app.appData);
        this.openDiagramModal(img.src, ex ? ex.name : 'Exercise Diagram');
      };
    });

    container.querySelectorAll('[data-path-diagram]').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const id = btn.dataset.pathDiagram;
        const cur = this.getDiagramSrc(id, app.appData);
        const input = window.prompt('Enter diagram path or URL (e.g. diagrams/goblet-squat.jpg):', cur.startsWith('data:') ? '' : cur);
        if (input === null) return;
        const trimmed = input.trim();
        app.appData.exerciseMeta = app.appData.exerciseMeta || {};
        if (trimmed) {
          app.appData.exerciseMeta[id] = { ...(app.appData.exerciseMeta[id] || {}), diagramSrc: trimmed };
        } else if (app.appData.exerciseMeta[id]) {
          delete app.appData.exerciseMeta[id].diagramSrc;
        }
        KB.saveStore(app.appData);
        this.renderExerciseBoard(app);
        this.showToast(trimmed ? 'Diagram saved!' : 'Diagram removed');
      };
    });

    container.querySelectorAll('[data-upload-diagram]').forEach(inp => {
      inp.onchange = (e) => {
        e.stopPropagation();
        const file = e.target.files[0];
        if (!file) return;
        const id = inp.dataset.uploadDiagram;
        const reader = new FileReader();
        reader.onload = () => {
          app.appData.exerciseMeta = app.appData.exerciseMeta || {};
          app.appData.exerciseMeta[id] = { ...(app.appData.exerciseMeta[id] || {}), diagramSrc: reader.result };
          try {
            KB.saveStore(app.appData);
            this.renderExerciseBoard(app);
            this.showToast('Diagram uploaded!');
          } catch {
            this.showToast('Image too large — try a smaller file or repo path');
          }
        };
        reader.readAsDataURL(file);
      };
    });

    container.querySelectorAll('[data-rm-diagram]').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const id = btn.dataset.rmDiagram;
        if (app.appData.exerciseMeta && app.appData.exerciseMeta[id]) {
          delete app.appData.exerciseMeta[id].diagramSrc;
          KB.saveStore(app.appData);
          this.renderExerciseBoard(app);
          this.showToast('Diagram removed');
        }
      };
    });
  },

  renderWorkoutDropdown(app) {
    const sel = document.getElementById('activeWorkoutSelect');
    if (!sel) return;
    sel.innerHTML = '';
    app.getAllWorkouts().forEach(w => {
      const opt = document.createElement('option');
      opt.value = w.id;
      opt.textContent = `${w.isStandard ? '' : '★ '}${w.name} (${w.exercises.length} moves)`;
      sel.appendChild(opt);
    });
    const active = app.getActiveWorkout();
    sel.value = active.id;
    document.getElementById('activeWorkoutDesc').textContent = active.description || '';
  },

  renderWizard(app) {
    const w = app.getActiveWorkout();
    const titleEl = document.getElementById('wizardTitle');
    const hintEl = document.getElementById('wizardHint');
    const metaEl = document.getElementById('wizardMeta');
    const actionRow = document.getElementById('wizardActionRow');
    const applyBtn = document.getElementById('wizardApplyBtn');
    const logs = app.appData.history.filter(h => h.workoutId === w.id);

    app.currentWizardSuggestion = null;
    actionRow.classList.add('hidden');

    if (logs.length === 0) {
      titleEl.textContent = 'Ready for your baseline session';
      hintEl.textContent = 'Run through smoothly and adjust any missed reps during rest so the wizard can guide your next session.';
      metaEl.textContent = '0 logged';
      return;
    }

    const last = logs[0];
    const lastWeight = Number(last.bellWeight || 16);
    const pctText = typeof last.completionPct === 'number' ? ` • ${last.completionPct}% target` : '';
    metaEl.textContent = `Last: ${lastWeight}kg • ${last.roundsCompleted || 0} rds${pctText}`;

    let metTarget = 0;
    let maxedRange = 0;
    w.exercises.forEach(item => {
      const rec = Array.isArray(last.exercises) ? last.exercises.find(e => e.id === item.id) : null;
      const actual = rec ? Number(rec.actualReps) : item.min;
      const target = rec ? Number(rec.targetReps) : item.min;
      if (actual >= target) metTarget++;
      if (actual >= item.max) maxedRange++;
    });

    const total = w.exercises.length || 1;
    if (maxedRange >= Math.ceil(total * 0.75) && (last.roundsCompleted || 0) >= 3) {
      const nextWeight = Math.min(40, lastWeight + 4);
      titleEl.textContent = `Time to move up to ${nextWeight}kg!`;
      hintEl.textContent = `You hit top reps on ${maxedRange}/${total} moves at ${lastWeight}kg. Bump up a bell size and reset targets to the bottom of the rep range.`;
      app.currentWizardSuggestion = {
        label: `Jump to ${nextWeight}kg & Reset Reps`,
        apply: () => {
          app.bellWeight = nextWeight;
          w.exercises.forEach(item => { app.currentTargets[item.id] = item.min; app.currentActuals[item.id] = item.min; });
          app.persistCurrentWorkoutState();
          this.renderSetupControls(app);
          this.renderExerciseBoard(app);
          this.showToast(`Updated to ${nextWeight}kg & reset reps!`);
        },
      };
    } else if (metTarget === total || (typeof last.completionPct === 'number' && last.completionPct >= 95)) {
      const canAddReps = w.exercises.some(item => (app.currentTargets[item.id] || item.min) < item.max);
      if (canAddReps) {
        titleEl.textContent = 'Reps dialed in — add +1 target rep';
        hintEl.textContent = 'You hit ≥95% of your targets last session! Bump target reps by +1 across exercises still below their max range.';
        app.currentWizardSuggestion = {
          label: 'Add +1 Target Rep',
          apply: () => {
            w.exercises.forEach(item => {
              const cur = app.currentTargets[item.id] != null ? app.currentTargets[item.id] : item.min;
              const next = Math.min(item.max, cur + 1);
              app.currentTargets[item.id] = next;
              app.currentActuals[item.id] = next;
            });
            app.persistCurrentWorkoutState();
            this.renderExerciseBoard(app);
            this.showToast('Target reps bumped +1!');
          },
        };
      } else if (app.defaultRest > 60) {
        const nextRest = Math.max(60, app.defaultRest - 15);
        titleEl.textContent = `All targets maxed — cut rest to ${nextRest}s`;
        hintEl.textContent = 'Increase workout density by dropping your default rest timer by 15 seconds.';
        app.currentWizardSuggestion = {
          label: `Cut Rest to ${nextRest}s`,
          apply: () => {
            app.defaultRest = nextRest;
            app.restRemainingSec = app.defaultRest;
            app.persistCurrentWorkoutState();
            this.renderSetupControls(app);
            this.renderLiveTimerDisplays(app);
            this.showToast(`Default rest set to ${nextRest}s!`);
          },
        };
      } else {
        titleEl.textContent = 'Reps & rest maxed — slow tempo (2–3s)';
        hintEl.textContent = 'Keep the weight and focus on a controlled 2–3s lowering phase on every press, row, and curl.';
      }
    } else {
      titleEl.textContent = 'Climb reps at your current weight';
      hintEl.textContent = `Match ${last.roundsCompleted || 0} rounds at ${lastWeight}kg and aim to push your % target closer to 100%.`;
    }

    if (app.currentWizardSuggestion) {
      applyBtn.textContent = app.currentWizardSuggestion.label;
      actionRow.classList.remove('hidden');
    }
  },

  renderSetupControls(app) {
    const minVal = Math.round(app.targetDurationSec / 60);
    document.getElementById('targetDurationLabel').textContent = `${minVal} min`;
    document.getElementById('idleTimerPreview').textContent = this.formatTime(app.targetDurationSec);

    const durBox = document.getElementById('durationPresetContainer');
    durBox.innerHTML = '';
    KB.DURATION_PRESETS.forEach(m => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = minVal === m
        ? 'px-2.5 py-1 rounded-lg text-[11px] font-extrabold bg-amber-500 text-slate-950 border border-amber-400'
        : 'px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700';
      b.textContent = `${m}m`;
      b.onclick = () => { app.targetDurationSec = m * 60; app.persistCurrentWorkoutState(); this.renderSetupControls(app); };
      durBox.appendChild(b);
    });

    document.querySelectorAll('.rest-preset-btn').forEach(b => {
      const val = Number(b.dataset.restPreset);
      b.className = `rest-preset-btn px-3 py-1 rounded-lg text-xs font-bold border transition ${
        app.defaultRest === val ? 'bg-amber-500 text-slate-950 border-amber-400' : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
      }`;
    });

    document.getElementById('selectedWeightBadge').textContent = `${app.bellWeight} kg`;
    const wBox = document.getElementById('weightPresetContainer');
    wBox.innerHTML = '';
    KB.WEIGHT_PRESETS.forEach(w => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = Number(app.bellWeight) === w
        ? 'px-2.5 py-1 rounded-lg text-[11px] font-extrabold bg-amber-500 text-slate-950 border border-amber-400'
        : 'px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700';
      b.textContent = `${w}kg`;
      b.onclick = () => { app.bellWeight = w; app.persistCurrentWorkoutState(); this.renderSetupControls(app); };
      wBox.appendChild(b);
    });
  },

  renderLiveTimerDisplays(app) {
    const liveEl = document.getElementById('liveTimerDisplay');
    const otBadge = document.getElementById('overtimeBadge');
    const roundBadge = document.getElementById('liveRoundBadge');

    if (app.overtimeSec > 0 || app.elapsedSec > app.targetDurationSec) {
      const ot = Math.max(0, app.elapsedSec - app.targetDurationSec);
      liveEl.textContent = `+${this.formatTime(ot)}`;
      liveEl.className = 'text-2xl font-black font-mono tabular-nums text-amber-400';
      otBadge.classList.remove('hidden');
    } else {
      liveEl.textContent = this.formatTime(app.targetDurationSec - app.elapsedSec);
      liveEl.className = 'text-2xl font-black font-mono tabular-nums text-white';
      otBadge.classList.add('hidden');
    }

    roundBadge.textContent = app.viewMode === 'rest' ? `After Rd ${app.roundsCompleted}` : `Round ${app.currentRound}`;
    document.getElementById('livePauseBtn').textContent = app.sessionRunning ? 'Pause' : 'Resume';
    document.getElementById('completeRoundBtnText').textContent = `Complete Round ${app.currentRound} & Start Rest (${app.defaultRest}s)`;

    document.getElementById('restCountdownDisplay').textContent = this.formatTime(app.restRemainingSec);
    const pct = (app.restRemainingSec / Math.max(1, app.defaultRest)) * 100;
    document.getElementById('restProgressBar').style.width = `${Math.max(0, Math.min(100, pct))}%`;
  },

  renderWorkoutView(app) {
    const isOverview = app.viewMode === 'overview';
    const isRound = app.viewMode === 'round';
    const isRest = app.viewMode === 'rest';

    document.body.classList.toggle('pb-36', isRound);
    document.body.classList.toggle('pb-28', !isRound);

    document.getElementById('overviewControls').classList.toggle('hidden', !isOverview);
    document.getElementById('activeSessionHeader').classList.toggle('hidden', isOverview);
    document.getElementById('appHeader').classList.toggle('hidden', isRound);
    document.getElementById('restTimerBar').classList.toggle('hidden', !isRest);
    document.getElementById('stickyRoundActionBar').classList.toggle('hidden', !isRound);
    document.getElementById('finishSection').classList.toggle('hidden', isRound);

    const w = app.getActiveWorkout();
    const titleEl = document.getElementById('boardTitle');
    const hintEl = document.getElementById('boardHint');
    if (isRound) {
      titleEl.textContent = `Round ${app.currentRound} Board (${w.exercises.length} Moves)`;
      hintEl.textContent = 'No mid-round tapping • Tap name for diagram';
    } else if (isRest) {
      titleEl.textContent = 'Log Missed Reps (If Any)';
      hintEl.textContent = 'Untouched = target hit';
    } else {
      titleEl.textContent = `Exercises (${w.exercises.length})`;
      hintEl.textContent = 'Tap name for form cue & diagram';
    }

    this.renderLiveTimerDisplays(app);
    this.renderExerciseBoard(app);
  },

  renderExerciseBoard(app) {
    const w = app.getActiveWorkout();
    const board = document.getElementById('exerciseBoard');
    board.innerHTML = '';

    w.exercises.forEach((item, idx) => {
      const meta = KB.getExerciseById(item.id, app.appData);
      if (!meta) return;
      const pInfo = KB.POSTURE_META[meta.posture] || KB.POSTURE_META.standing;
      const target = app.currentTargets[item.id] != null ? app.currentTargets[item.id] : item.min;
      const actual = app.currentActuals[item.id] != null ? app.currentActuals[item.id] : target;
      const uniTag = meta.unilateral ? '<span class="text-[11px] font-bold text-slate-400 ml-1">/side</span>' : '';

      let actualColor = 'text-emerald-400';
      if (actual < target) actualColor = 'text-amber-400';
      else if (actual > target) actualColor = 'text-cyan-400';

      const row = document.createElement('div');
      if (app.viewMode === 'round') {
        row.className = 'bg-slate-900 border border-slate-800 rounded-xl px-3 py-2';
        row.innerHTML = `
          <button type="button" data-cue-toggle="${item.id}" class="w-full flex items-center justify-between gap-2 text-left">
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="w-6 h-6 shrink-0 rounded-lg bg-slate-800 text-amber-400 text-xs font-black flex items-center justify-center tabular-nums">${idx + 1}</span>
              <span class="text-base sm:text-lg font-extrabold text-white leading-tight truncate">${meta.name}${uniTag}</span>
            </div>
            <span class="shrink-0 text-sm sm:text-base font-black px-2.5 py-0.5 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/30 tabular-nums">${target}</span>
          </button>
          <div id="cue-${item.id}" class="cue-content"><div class="cue-inner">${this.renderCueDrawer(item.id, meta.cue, app)}</div></div>
        `;
      } else if (app.viewMode === 'rest') {
        row.className = 'bg-slate-900 border border-slate-800 rounded-xl px-3 py-2.5';
        row.innerHTML = `
          <div class="flex items-center justify-between gap-2">
            <div class="min-w-0">
              <p class="text-sm font-extrabold text-white truncate">${idx + 1}. ${meta.name}${uniTag}</p>
              <p class="text-[11px] font-semibold text-slate-400">Target: <span class="text-slate-200 font-bold">${target}</span></p>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <button type="button" data-dec="${item.id}" class="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-black text-lg border border-slate-700 active:scale-95">−</button>
              <span class="w-8 text-center text-base font-black tabular-nums ${actualColor}">${actual}</span>
              <button type="button" data-inc="${item.id}" class="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-black text-lg border border-slate-700 active:scale-95">+</button>
            </div>
          </div>
        `;
      } else {
        row.className = 'bg-slate-900 border border-slate-800 rounded-xl px-3 py-2.5';
        row.innerHTML = `
          <button type="button" data-cue-toggle="${item.id}" class="w-full flex items-center justify-between gap-2 text-left">
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="w-6 h-6 shrink-0 rounded-lg bg-slate-800 text-slate-300 text-xs font-black flex items-center justify-center tabular-nums">${idx + 1}</span>
              <div class="min-w-0">
                <p class="text-sm font-extrabold text-white truncate">${meta.name}${uniTag}</p>
                <div class="flex items-center gap-1.5 mt-0.5">
                  <span class="text-[9px] font-bold px-1.5 py-0.5 rounded border ${pInfo.cls}">${pInfo.label}</span>
                  <span class="text-[10px] font-semibold text-slate-400">${meta.muscleGroup}</span>
                  ${meta.isCustom ? '<span class="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">Custom</span>' : ''}
                </div>
              </div>
            </div>
            <span class="shrink-0 text-xs font-black px-2 py-1 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/30 tabular-nums">Target ${target}</span>
          </button>
          <div id="cue-${item.id}" class="cue-content"><div class="cue-inner">${this.renderCueDrawer(item.id, meta.cue, app)}</div></div>
        `;
      }
      board.appendChild(row);
    });

    this.bindCueDrawerEvents(board, app);
    board.querySelectorAll('[data-dec]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.dec;
        app.currentActuals[id] = Math.max(0, (app.currentActuals[id] || 0) - 1);
        app.persistCurrentWorkoutState();
        this.renderExerciseBoard(app);
      };
    });
    board.querySelectorAll('[data-inc]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.inc;
        app.currentActuals[id] = Math.min(100, (app.currentActuals[id] || 0) + 1);
        app.persistCurrentWorkoutState();
        this.renderExerciseBoard(app);
      };
    });
  },

  renderWorkoutLibrary(app) {
    const custEl = document.getElementById('customWorkoutsList');
    const stdEl = document.getElementById('standardWorkoutsList');
    custEl.innerHTML = '';
    if (app.appData.customWorkouts.length === 0) {
      custEl.innerHTML = `<div class="bg-slate-900 rounded-2xl p-4 border border-dashed border-slate-700 text-center text-xs text-slate-400">No custom workouts yet. Tap <strong>+ Build Custom</strong> above!</div>`;
    } else {
      app.appData.customWorkouts.forEach(w => custEl.appendChild(this.createLibraryCard(w, true, app)));
    }
    stdEl.innerHTML = '';
    KB.STANDARD_WORKOUTS.forEach(w => stdEl.appendChild(this.createLibraryCard(w, false, app)));
  },

  createLibraryCard(w, isCustom, app) {
    const isActive = w.id === app.appData.activeWorkoutId;
    const card = document.createElement('div');
    card.className = `rounded-2xl p-3.5 border transition cursor-pointer ${
      isActive ? 'bg-amber-500/10 border-amber-500/50' : 'bg-slate-900 border-slate-800 hover:border-slate-600'
    }`;
    const loggedCount = app.appData.history.filter(h => h.workoutId === w.id).length;

    card.innerHTML = `
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <p class="text-sm font-extrabold text-white">${isCustom ? '★ ' : ''}${w.name}</p>
          <p class="text-xs text-slate-400 mt-0.5">${w.description || ''}</p>
          <div class="flex flex-wrap gap-1.5 mt-2">
            <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300">${w.exercises.length} moves</span>
            <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300">${w.durationMin || 20}m</span>
            <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300">${w.defaultRest || 90}s rest</span>
            ${loggedCount ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400">${loggedCount} logged</span>` : ''}
          </div>
        </div>
        <button type="button" data-use="${w.id}" class="shrink-0 px-3 py-1.5 rounded-xl text-xs font-extrabold ${isActive ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700'}">${isActive ? 'Active' : 'Select'}</button>
      </div>
      <div class="flex items-center gap-3 mt-3 pt-2 border-t border-slate-800/80">
        <button type="button" data-dup="${w.id}" class="text-[11px] font-bold text-slate-400 hover:text-amber-400">Duplicate</button>
        ${isCustom ? `
          <button type="button" data-edit="${w.id}" class="text-[11px] font-bold text-slate-400 hover:text-white">Edit</button>
          <button type="button" data-del="${w.id}" class="text-[11px] font-bold text-red-400 hover:text-red-300 ml-auto">Delete</button>
        ` : ''}
      </div>
    `;

    const selectThis = () => {
      app.appData.activeWorkoutId = w.id;
      app.loadActiveWorkout();
      app.switchTab('workout');
      this.showToast(`Loaded: ${w.name}`);
    };
    card.onclick = (e) => { if (!e.target.closest('[data-dup], [data-edit], [data-del]')) selectThis(); };
    card.querySelector('[data-use]').onclick = (e) => { e.stopPropagation(); selectThis(); };
    card.querySelector('[data-dup]').onclick = (e) => {
      e.stopPropagation();
      const copy = { ...JSON.parse(JSON.stringify(w)), id: 'cust_' + Date.now(), isStandard: false, name: `${w.name} (Copy)` };
      app.appData.customWorkouts.unshift(copy);
      KB.saveStore(app.appData);
      this.renderWorkoutLibrary(app);
      this.renderWorkoutDropdown(app);
      this.showToast('Workout duplicated');
    };
    if (isCustom) {
      card.querySelector('[data-edit]').onclick = (e) => {
        e.stopPropagation();
        app.editingWorkoutId = w.id;
        document.getElementById('builderFormTitle').textContent = 'Edit Custom Workout';
        document.getElementById('cancelEditBtn').classList.remove('hidden');
        document.getElementById('builderNameInput').value = w.name;
        document.getElementById('builderDescInput').value = w.description || '';
        document.getElementById('builderDurationSelect').value = String(w.durationMin || 20);
        document.getElementById('builderRestSelect').value = String(w.defaultRest || 90);
        app.builderSelected = JSON.parse(JSON.stringify(w.exercises));
        app.switchBuilderSubTab('create');
      };
      card.querySelector('[data-del]').onclick = (e) => {
        e.stopPropagation();
        this.showConfirm('Delete Workout?', `Remove "${w.name}"? Your past session history will be kept.`, () => {
          app.appData.customWorkouts = app.appData.customWorkouts.filter(c => c.id !== w.id);
          KB.saveStore(app.appData);
          if (app.appData.activeWorkoutId === w.id) {
            app.appData.activeWorkoutId = 'full-body-chest-arms';
            app.loadActiveWorkout();
          }
          this.renderWorkoutLibrary(app);
          this.showToast('Workout deleted');
        });
      };
    }
    return card;
  },

  renderBuilderSelected(app) {
    document.getElementById('builderSelectedCount').textContent = app.builderSelected.length;
    const el = document.getElementById('builderSelectedList');
    el.innerHTML = '';
    if (app.builderSelected.length === 0) {
      el.innerHTML = `<p class="text-xs text-slate-500 text-center py-2">Tap + Add on exercises below.</p>`;
      return;
    }
    app.builderSelected.forEach((item, idx) => {
      const meta = KB.getExerciseById(item.id, app.appData);
      if (!meta) return;
      const pInfo = KB.POSTURE_META[meta.posture] || KB.POSTURE_META.standing;
      const row = document.createElement('div');
      row.className = 'bg-slate-950 rounded-xl p-2.5 border border-slate-800 space-y-2';
      row.innerHTML = `
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-1.5 min-w-0">
            <p class="text-xs font-bold text-white truncate">${idx + 1}. ${meta.name}</p>
            <span class="shrink-0 text-[9px] font-bold px-1.5 py-0.5 rounded border ${pInfo.cls}">${pInfo.label}</span>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <button type="button" data-up="${idx}" class="w-6 h-6 rounded bg-slate-800 text-slate-300 text-xs">↑</button>
            <button type="button" data-dn="${idx}" class="w-6 h-6 rounded bg-slate-800 text-slate-300 text-xs">↓</button>
            <button type="button" data-rm="${idx}" class="w-6 h-6 rounded bg-red-500/15 text-red-400 text-xs">✕</button>
          </div>
        </div>
        <div class="flex items-center gap-2 text-[11px] text-slate-400">
          <span>Reps:</span>
          <input type="number" min="1" max="100" value="${item.min}" data-min="${idx}" class="w-12 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-white text-center font-bold" />
          <span>to</span>
          <input type="number" min="1" max="100" value="${item.max}" data-max="${idx}" class="w-12 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-white text-center font-bold" />
        </div>
      `;
      el.appendChild(row);
    });
    el.querySelectorAll('[data-up]').forEach(b => b.onclick = () => {
      const i = Number(b.dataset.up);
      if (i > 0) { [app.builderSelected[i - 1], app.builderSelected[i]] = [app.builderSelected[i], app.builderSelected[i - 1]]; this.renderBuilderSelected(app); }
    });
    el.querySelectorAll('[data-dn]').forEach(b => b.onclick = () => {
      const i = Number(b.dataset.dn);
      if (i < app.builderSelected.length - 1) { [app.builderSelected[i + 1], app.builderSelected[i]] = [app.builderSelected[i], app.builderSelected[i + 1]]; this.renderBuilderSelected(app); }
    });
    el.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { app.builderSelected.splice(Number(b.dataset.rm), 1); this.renderBuilderSelected(app); });
    el.querySelectorAll('[data-min]').forEach(inp => inp.onchange = () => { app.builderSelected[Number(inp.dataset.min)].min = Math.max(1, parseInt(inp.value, 10) || 1); });
    el.querySelectorAll('[data-max]').forEach(inp => inp.onchange = () => { app.builderSelected[Number(inp.dataset.max)].max = Math.max(1, parseInt(inp.value, 10) || 1); });
  },

  renderExercisePool(app) {
    const all = KB.getAllExercises(app.appData);
    const titleEl = document.getElementById('poolTitleCount');
    if (titleEl) titleEl.textContent = `Exercise Pool (${all.length} Moves)`;

    const chips = document.getElementById('poolFilterChips');
    chips.innerHTML = '';
    KB.MUSCLE_GROUPS.forEach(m => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `shrink-0 px-3 py-1 rounded-full text-xs font-bold ${app.activePoolFilter === m ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`;
      b.textContent = m;
      b.onclick = () => { app.activePoolFilter = m; this.renderExercisePool(app); };
      chips.appendChild(b);
    });

    const list = document.getElementById('exercisePoolList');
    list.innerHTML = '';
    const filtered = app.activePoolFilter === 'All' ? all : all.filter(e => e.muscleGroup === app.activePoolFilter);
    filtered.forEach(e => {
      const pInfo = KB.POSTURE_META[e.posture] || KB.POSTURE_META.standing;
      const diagramSrc = this.getDiagramSrc(e.id, app.appData);
      const row = document.createElement('div');
      row.className = 'flex items-center justify-between gap-2 bg-slate-950/80 rounded-xl p-2.5 border border-slate-800';
      row.innerHTML = `
        <div class="min-w-0">
          <div class="flex items-center gap-1.5">
            <p class="text-xs font-bold text-white truncate">${e.name}</p>
            <span class="shrink-0 text-[9px] font-bold px-1.5 py-0.5 rounded border ${pInfo.cls}">${pInfo.label}</span>
            ${e.isCustom ? '<span class="shrink-0 text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">Custom</span>' : ''}
          </div>
          <p class="text-[10px] text-slate-400 mt-0.5">${e.muscleGroup} • ${e.defaultMinReps}–${e.defaultMaxReps}${e.unilateral ? '/side' : ''}</p>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          ${diagramSrc ? `<button type="button" data-preview-ex="${e.id}" aria-label="Preview diagram" class="px-2 py-1.5 rounded-lg text-[11px] font-bold bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700">View</button>` : ''}
          <button type="button" data-add-ex="${e.id}" class="px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold bg-amber-500/15 text-amber-400 border border-amber-500/30">+ Add</button>
        </div>
      `;
      const previewBtn = row.querySelector('[data-preview-ex]');
      if (previewBtn) {
        previewBtn.onclick = () => this.openDiagramModal(diagramSrc, e.name);
      }
      row.querySelector('[data-add-ex]').onclick = () => {
        app.builderSelected.push({ id: e.id, min: e.defaultMinReps || 8, max: e.defaultMaxReps || 12 });
        this.renderBuilderSelected(app);
        this.showToast(`Added ${e.name}`);
      };
      list.appendChild(row);
    });
  },

  renderHistory(app) {
    this.updateStorageSummary(app.appData);
    const sel = document.getElementById('historyFilterSelect');
    const prev = sel.value || 'ALL';
    sel.innerHTML = `<option value="ALL">All Workouts</option>`;
    app.getAllWorkouts().forEach(w => {
      const opt = document.createElement('option');
      opt.value = w.id;
      opt.textContent = `${w.isStandard ? '' : '★ '}${w.name}`;
      sel.appendChild(opt);
    });
    sel.value = [...sel.options].some(o => o.value === prev) ? prev : 'ALL';

    const filtered = sel.value === 'ALL' ? app.appData.history : app.appData.history.filter(h => h.workoutId === sel.value);
    const total = filtered.length;
    const topW = filtered.reduce((m, s) => Math.max(m, Number(s.bellWeight || 0)), 0);
    const avgR = total ? (filtered.reduce((a, s) => a + Number(s.roundsCompleted || 0), 0) / total).toFixed(1) : '0';
    const pctSessions = filtered.filter(s => typeof s.completionPct === 'number');
    const avgPct = pctSessions.length
      ? `${Math.round(pctSessions.reduce((a, s) => a + s.completionPct, 0) / pctSessions.length)}%`
      : '—';

    document.getElementById('statTotalSessions').textContent = total;
    document.getElementById('statTopWeight').textContent = `${topW} kg`;
    document.getElementById('statAvgPct').textContent = avgPct;
    document.getElementById('statAvgRounds').textContent = avgR;

    this.renderChart(filtered, app.chartMode);

    const list = document.getElementById('historyList');
    list.innerHTML = '';
    if (filtered.length === 0) {
      list.innerHTML = `<div class="bg-slate-900 rounded-2xl p-6 border border-slate-800 text-center text-xs text-slate-400">No logged sessions yet.</div>`;
      return;
    }

    filtered.forEach(s => {
      const dateStr = new Date(s.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
      const actualSec = Number(s.elapsedSec || 0);
      const plannedSec = Number(s.targetDurationSec || 0);
      const otSec = Number(s.overtimeSec || Math.max(0, actualSec - plannedSec));

      let timeBadge = `<span class="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300 tabular-nums">${this.formatTime(actualSec)}</span>`;
      if (plannedSec > 0) {
        timeBadge = otSec > 0
          ? `<span class="text-[11px] font-bold px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 tabular-nums">${this.formatTime(actualSec)} (+${this.formatTime(otSec)} OT)</span>`
          : `<span class="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300 tabular-nums">${this.formatTime(actualSec)} / ${this.formatTime(plannedSec)}</span>`;
      }

      const pctBadge = typeof s.completionPct === 'number'
        ? `<span class="text-[11px] font-bold px-2 py-0.5 rounded ${s.completionPct >= 95 ? 'bg-emerald-500/15 text-emerald-400' : 'bg-sky-500/15 text-sky-300'}">${s.completionPct}% target</span>`
        : '';

      const card = document.createElement('div');
      card.className = 'bg-slate-900 rounded-2xl p-3.5 border border-slate-800 space-y-2';
      card.innerHTML = `
        <div class="flex items-start justify-between gap-2">
          <div>
            <p class="text-sm font-extrabold text-white">${s.workoutName || 'Kettlebell Superset'}</p>
            <p class="text-[11px] text-slate-400 mt-0.5">${dateStr}</p>
            <div class="flex flex-wrap items-center gap-1.5 mt-2">
              <span class="text-[11px] font-bold px-2 py-0.5 rounded bg-amber-500/15 text-amber-400">${s.bellWeight || 16} kg</span>
              <span class="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400">${s.roundsCompleted || 0} Round${s.roundsCompleted === 1 ? '' : 's'}</span>
              ${pctBadge}
              ${timeBadge}
            </div>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <button type="button" data-edit-sess="${s.id}" aria-label="Edit session" class="p-1.5 rounded-lg text-slate-500 hover:text-amber-400 hover:bg-amber-500/10">
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
            </button>
            <button type="button" data-del="${s.id}" aria-label="Delete session" class="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10">
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
            </button>
          </div>
        </div>
        ${s.note ? `<p class="text-xs text-slate-300 bg-slate-950/80 rounded-xl px-3 py-2 border border-slate-800">${s.note}</p>` : ''}
      `;

      card.querySelector('[data-edit-sess]').onclick = () => {
        const newRounds = window.prompt('Edit completed rounds:', String(s.roundsCompleted || 0));
        if (newRounds === null) return;
        const parsedRounds = Math.max(0, parseInt(newRounds, 10));
        if (!Number.isNaN(parsedRounds)) s.roundsCompleted = parsedRounds;

        const newWeight = window.prompt('Edit kettlebell weight (kg):', String(s.bellWeight || 16));
        if (newWeight !== null) {
          const parsedWeight = Math.max(1, parseInt(newWeight, 10));
          if (!Number.isNaN(parsedWeight)) s.bellWeight = parsedWeight;
        }

        const newPct = window.prompt('Edit % of target reps completed (0–100):', String(typeof s.completionPct === 'number' ? s.completionPct : 100));
        if (newPct !== null && newPct.trim() !== '') {
          const parsedPct = Math.min(100, Math.max(0, parseInt(newPct, 10)));
          if (!Number.isNaN(parsedPct)) s.completionPct = parsedPct;
        }

        const newNote = window.prompt('Edit session note (leave blank to clear):', s.note || '');
        if (newNote !== null) s.note = newNote.trim();

        KB.saveStore(app.appData);
        this.renderHistory(app);
        this.renderWizard(app);
        this.showToast('Session updated!');
      };

      card.querySelector('[data-del]').onclick = () => {
        this.showConfirm('Delete Session?', 'Remove this session from your log?', () => {
          app.appData.history = app.appData.history.filter(item => item.id !== s.id);
          KB.saveStore(app.appData);
          this.renderHistory(app);
          this.renderWizard(app);
          this.showToast('Session deleted');
        });
      };
      list.appendChild(card);
    });
  },

  renderChart(filtered, chartMode) {
    const canvas = document.getElementById('progressChart');
    const empty = document.getElementById('chartEmptyMsg');
    if (this.progressChart) { this.progressChart.destroy(); this.progressChart = null; }
    if (filtered.length === 0 || typeof Chart === 'undefined') {
      canvas.classList.add('hidden');
      empty.classList.remove('hidden');
      return;
    }
    canvas.classList.remove('hidden');
    empty.classList.add('hidden');

    const ordered = [...filtered].reverse().slice(-15);
    const labels = ordered.map(s => new Date(s.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }));
    const values = ordered.map(s => {
      if (chartMode === 'weight') return Number(s.bellWeight || 0);
      if (chartMode === 'pct') return typeof s.completionPct === 'number' ? s.completionPct : 100;
      return Number(s.roundsCompleted || 0);
    });
    const color = chartMode === 'weight' ? '#f59e0b' : (chartMode === 'pct' ? '#38bdf8' : '#10b981');
    const bg = chartMode === 'weight' ? 'rgba(245,158,11,0.15)' : (chartMode === 'pct' ? 'rgba(56,189,248,0.15)' : 'rgba(16,185,129,0.15)');
    const label = chartMode === 'weight' ? 'Weight (kg)' : (chartMode === 'pct' ? '% Target Hit' : 'Rounds');

    this.progressChart = new Chart(canvas.getContext('2d'), {
      type: 'line',
      data: {
        labels,
        datasets: [{ label, data: values, borderColor: color, backgroundColor: bg, borderWidth: 2.5, pointRadius: 4, pointBackgroundColor: color, fill: true, tension: 0.3 }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { color: 'rgba(148,163,184,0.08)' }, ticks: { color: '#94a3b8', font: { size: 10 } } },
          y: { beginAtZero: true, max: chartMode === 'pct' ? 105 : undefined, grid: { color: 'rgba(148,163,184,0.08)' }, ticks: { color: '#94a3b8', font: { size: 10 }, precision: 0 } },
        },
      },
    });
  },
};
