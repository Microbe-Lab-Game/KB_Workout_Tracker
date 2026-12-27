window.KB = window.KB || {};

KB.POSTURE_META = {
  floor:    { label: 'Floor',    rank: 0, cls: 'bg-sky-500/15 text-sky-300 border-sky-500/30' },
  hinge:    { label: 'Hinge',    rank: 1, cls: 'bg-violet-500/15 text-violet-300 border-violet-500/30' },
  standing: { label: 'Standing', rank: 2, cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  overhead: { label: 'Overhead', rank: 3, cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
};

KB.EXERCISE_POOL = [
  { id: 'sa_floor_press',    name: 'Single-Arm Floor Press',          muscleGroup: 'Chest',     posture: 'floor',    unilateral: true,  defaultMinReps: 6,  defaultMaxReps: 8,  cue: 'Free arm out for balance; brace abs. Pause triceps on floor before pressing.' },
  { id: 'offset_pushup',     name: 'Offset Push-Up',                  muscleGroup: 'Chest',     posture: 'floor',    unilateral: true,  defaultMinReps: 6,  defaultMaxReps: 8,  cue: 'One hand flat on floor, one on the bell. Switch sides halfway.' },
  { id: 'crush_floor_press', name: 'Crush-Grip Floor Press',          muscleGroup: 'Chest',     posture: 'floor',    unilateral: false, defaultMinReps: 8,  defaultMaxReps: 12, cue: 'Squeeze inward hard on the sphere and press straight over chest.' },
  { id: 'sa_ohp',            name: 'Single-Arm Overhead Press',       muscleGroup: 'Shoulders', posture: 'overhead', unilateral: true,  defaultMinReps: 5,  defaultMaxReps: 6,  cue: 'Glutes tight, ribs down, press biceps beside ear with zero lean.' },
  { id: 'push_press',        name: 'Push Press',                      muscleGroup: 'Shoulders', posture: 'overhead', unilateral: true,  defaultMinReps: 6,  defaultMaxReps: 8,  cue: 'Shallow knee dip, explosive drive overhead, slow lower.' },
  { id: 'bottoms_up_press',  name: 'Bottoms-Up Press',                muscleGroup: 'Shoulders', posture: 'overhead', unilateral: true,  defaultMinReps: 4,  defaultMaxReps: 6,  cue: 'Crush grip with bell upside down for shoulder & wrist stability.' },
  { id: 'half_kneel_press',  name: 'Half-Kneeling Press',             muscleGroup: 'Shoulders', posture: 'overhead', unilateral: true,  defaultMinReps: 6,  defaultMaxReps: 8,  cue: 'One knee down, glute locked; strict vertical press.' },
  { id: 'kb_pike_pushup',    name: 'KB Pike Push-Up',                 muscleGroup: 'Shoulders', posture: 'floor',    unilateral: false, defaultMinReps: 6,  defaultMaxReps: 10, cue: 'Hips piked high; lower top of head forward between hands.' },

  { id: 'sa_bent_row',       name: 'Single-Arm Bent-Over Row',        muscleGroup: 'Back',      posture: 'hinge',    unilateral: true,  defaultMinReps: 6,  defaultMaxReps: 10, cue: 'Free forearm on front knee. Pull bell cleanly to your hip.' },
  { id: 'gorilla_row',       name: 'Gorilla Row (Alt)',               muscleGroup: 'Back',      posture: 'hinge',    unilateral: true,  defaultMinReps: 6,  defaultMaxReps: 8,  cue: 'Wide hinge stance; row to hip, set down, switch hands fast.' },
  { id: 'high_pull',         name: 'High Pull',                       muscleGroup: 'Back',      posture: 'hinge',    unilateral: true,  defaultMinReps: 6,  defaultMaxReps: 10, cue: 'Swing hip snap, then pull elbow high and back.' },
  { id: 'crush_curl',        name: 'Crush-Grip Curl',                 muscleGroup: 'Arms',      posture: 'standing', unilateral: false, defaultMinReps: 8,  defaultMaxReps: 10, cue: 'Hold bell by sides of sphere, squeeze inward hard as you curl.' },
  { id: 'sa_hammer_curl',    name: 'Single-Arm Hammer Curl',          muscleGroup: 'Arms',      posture: 'standing', unilateral: true,  defaultMinReps: 8,  defaultMaxReps: 10, cue: 'Neutral grip, elbow pinned to ribs, zero swing.' },
  { id: 'waiters_curl',      name: "Waiter's Curl",                   muscleGroup: 'Arms',      posture: 'standing', unilateral: false, defaultMinReps: 8,  defaultMaxReps: 12, cue: 'Palms cupped flat under bell base; curl smoothly up.' },

  { id: 'clean_rack_squat',  name: 'Clean to Rack Squat',             muscleGroup: 'Legs',      posture: 'standing', unilateral: true,  defaultMinReps: 5,  defaultMaxReps: 6,  cue: 'Clean softly to rack, squat deep with chest tall and elbows up.' },
  { id: 'goblet_squat',      name: 'Goblet Squat',                    muscleGroup: 'Legs',      posture: 'standing', unilateral: false, defaultMinReps: 8,  defaultMaxReps: 12, cue: 'Bell by the horns at chest; sit deep between hips.' },
  { id: 'two_hand_swing',    name: 'Two-Handed Swing',                muscleGroup: 'Legs',      posture: 'hinge',    unilateral: false, defaultMinReps: 10, defaultMaxReps: 15, cue: 'Crisp hip snap; float bell to chest height, flat back.' },
  { id: 'sa_swing',          name: 'Single-Arm Swing',                muscleGroup: 'Legs',      posture: 'hinge',    unilateral: true,  defaultMinReps: 8,  defaultMaxReps: 10, cue: 'Square shoulders against rotation; snap hips hard.' },
  { id: 'sa_snatch',         name: 'Single-Arm Snatch',               muscleGroup: 'Full Body', posture: 'overhead', unilateral: true,  defaultMinReps: 5,  defaultMaxReps: 8,  cue: 'Zip bell close to body and punch through handle overhead.' },
  { id: 'reverse_lunge',     name: 'Rack Reverse Lunge',              muscleGroup: 'Legs',      posture: 'standing', unilateral: true,  defaultMinReps: 6,  defaultMaxReps: 8,  cue: 'Step back smoothly, kiss knee lightly, drive front heel.' },
  { id: 'sl_rdl',            name: 'Single-Leg RDL',                  muscleGroup: 'Legs',      posture: 'hinge',    unilateral: true,  defaultMinReps: 6,  defaultMaxReps: 8,  cue: 'Hinge hips back; torso and back leg move as one line.' },
  { id: 'cossack_squat',     name: 'Cossack Squat',                   muscleGroup: 'Legs',      posture: 'standing', unilateral: true,  defaultMinReps: 5,  defaultMaxReps: 8,  cue: 'Wide stance; shift deep into one hip, opposite toes up.' },

  { id: 'oh_triceps_ext',    name: 'Overhead Triceps Extension',      muscleGroup: 'Arms',      posture: 'overhead', unilateral: false, defaultMinReps: 8,  defaultMaxReps: 10, cue: 'Hold bell by horns behind head; drive to full lockout.' },
  { id: 'cg_triceps_press',  name: 'Close-Grip Triceps Floor Press',  muscleGroup: 'Arms',      posture: 'floor',    unilateral: true,  defaultMinReps: 6,  defaultMaxReps: 10, cue: 'Elbow tucked tight to ribs; pause on floor and lock out.' },
  { id: 'tgu',               name: 'Turkish Get-Up',                  muscleGroup: 'Full Body', posture: 'floor',    unilateral: true,  defaultMinReps: 2,  defaultMaxReps: 3,  cue: 'Eyes locked on bell. Roll, post, bridge, sweep leg, stand.' },
  { id: 'suitcase_carry',    name: 'Suitcase Carry / March',          muscleGroup: 'Core',      posture: 'standing', unilateral: true,  defaultMinReps: 20, defaultMaxReps: 30, cue: 'Count marches per side. Keep shoulders dead level.' },
  { id: 'halo',              name: 'Kettlebell Halo',                 muscleGroup: 'Core',      posture: 'overhead', unilateral: true,  defaultMinReps: 6,  defaultMaxReps: 8,  cue: 'Circle bell tight around head with ribs & glutes locked.' },
  { id: 'windmill',          name: 'Windmill',                        muscleGroup: 'Core',      posture: 'overhead', unilateral: true,  defaultMinReps: 4,  defaultMaxReps: 6,  cue: 'Bell overhead, push hips back laterally, eyes on bell.' },
  { id: 'hollow_pullover',   name: 'Hollow-Body Pullover',            muscleGroup: 'Core',      posture: 'floor',    unilateral: false, defaultMinReps: 8,  defaultMaxReps: 10, cue: 'Lower back glued to floor; arc bell overhead by horns.' },
  { id: 'dead_bug_bell',     name: 'Dead Bug with Bell',              muscleGroup: 'Core',      posture: 'floor',    unilateral: true,  defaultMinReps: 6,  defaultMaxReps: 8,  cue: 'Bell straight over chest; extend opposite leg slowly.' },
];

KB.MUSCLE_GROUPS = ['All', 'Chest', 'Back', 'Shoulders', 'Legs', 'Arms', 'Core', 'Full Body'];
KB.WEIGHT_PRESETS = [8, 12, 16, 20, 24, 28, 32, 36, 40];
KB.DURATION_PRESETS = [10, 15, 20, 25, 30, 40];

KB.STANDARD_WORKOUTS = [
  {
    id: 'full-body-chest-arms',
    isStandard: true,
    name: 'Full-Body (Chest & Arm Bias)',
    description: 'Smooth Floor → Hinge → Standing → Overhead flow hitting chest & arms hard.',
    durationMin: 20,
    defaultRest: 90,
    exercises: [
      { id: 'sa_floor_press',   min: 6,  max: 8  },
      { id: 'offset_pushup',    min: 6,  max: 8  },
      { id: 'sa_bent_row',      min: 6,  max: 8  },
      { id: 'two_hand_swing',   min: 10, max: 12 },
      { id: 'clean_rack_squat', min: 5,  max: 6  },
      { id: 'crush_curl',       min: 8,  max: 10 },
      { id: 'sa_ohp',           min: 5,  max: 6  },
      { id: 'oh_triceps_ext',   min: 8,  max: 10 },
    ],
  },
  {
    id: 'upper-hypertrophy',
    isStandard: true,
    name: 'Upper Body Hypertrophy',
    description: 'High chest, shoulder, back & arm density ordered smoothly from floor to overhead.',
    durationMin: 20,
    defaultRest: 90,
    exercises: [
      { id: 'crush_floor_press', min: 8, max: 12 },
      { id: 'cg_triceps_press',  min: 6, max: 10 },
      { id: 'offset_pushup',     min: 6, max: 8  },
      { id: 'gorilla_row',       min: 6, max: 8  },
      { id: 'sa_hammer_curl',    min: 8, max: 10 },
      { id: 'waiters_curl',      min: 8, max: 12 },
      { id: 'half_kneel_press',  min: 6, max: 8  },
      { id: 'oh_triceps_ext',    min: 8, max: 10 },
    ],
  },
  {
    id: 'core-rotational',
    isStandard: true,
    name: 'Core & Rotational Power',
    description: 'Floor core stability rising into hinges, carries, halos & windmills.',
    durationMin: 15,
    defaultRest: 60,
    exercises: [
      { id: 'dead_bug_bell',   min: 6,  max: 8  },
      { id: 'hollow_pullover', min: 8,  max: 10 },
      { id: 'tgu',             min: 2,  max: 3  },
      { id: 'sa_swing',        min: 8,  max: 10 },
      { id: 'suitcase_carry',  min: 20, max: 30 },
      { id: 'halo',            min: 6,  max: 8  },
      { id: 'windmill',        min: 4,  max: 6  },
    ],
  },
  {
    id: 'legs-posterior',
    isStandard: true,
    name: 'Legs & Posterior Chain',
    description: 'Hinges first (swings & RDLs), flowing into standing squats & lunges.',
    durationMin: 20,
    defaultRest: 90,
    exercises: [
      { id: 'two_hand_swing',   min: 10, max: 15 },
      { id: 'sa_swing',         min: 8,  max: 10 },
      { id: 'sl_rdl',           min: 6,  max: 8  },
      { id: 'clean_rack_squat', min: 5,  max: 6  },
      { id: 'reverse_lunge',    min: 6,  max: 8  },
      { id: 'goblet_squat',     min: 8,  max: 12 },
      { id: 'cossack_squat',    min: 5,  max: 8  },
    ],
  },
  {
    id: 'conditioning-metabolic',
    isStandard: true,
    name: 'Conditioning & Metabolic',
    description: 'Fast-paced full-body circuit built to maximize work density.',
    durationMin: 20,
    defaultRest: 60,
    exercises: [
      { id: 'offset_pushup',    min: 6, max: 8  },
      { id: 'gorilla_row',      min: 6, max: 8  },
      { id: 'sa_swing',         min: 8, max: 10 },
      { id: 'high_pull',        min: 8, max: 10 },
      { id: 'clean_rack_squat', min: 5, max: 6  },
      { id: 'goblet_squat',     min: 8, max: 12 },
      { id: 'push_press',       min: 6, max: 8  },
      { id: 'sa_snatch',        min: 6, max: 8  },
    ],
  },
];

KB.getAllExercises = function (store) {
  const custom = (store && Array.isArray(store.customExercises)) ? store.customExercises : [];
  return [...custom, ...KB.EXERCISE_POOL];
};

KB.getExerciseById = function (id, store) {
  return KB.getAllExercises(store).find(e => e.id === id) || null;
};

KB.autoOrderExercises = function (items, store) {
  if (!Array.isArray(items) || items.length <= 1) return [...(items || [])];
  const rankOf = (item) => {
    const ex = KB.getExerciseById(item.id, store);
    return ex ? (KB.POSTURE_META[ex.posture]?.rank ?? 2) : 2;
  };
  return [...items].sort((a, b) => rankOf(a) - rankOf(b));
};
