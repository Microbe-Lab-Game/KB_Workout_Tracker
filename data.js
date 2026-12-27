window.KB = window.KB || {};

KB.POSTURE_ORDER = { floor: 1, hinge: 2, standing: 3, overhead: 4 };

KB.POSTURE_LABELS = {
  floor: 'Floor',
  hinge: 'Hinge',
  standing: 'Standing',
  overhead: 'Overhead'
};

KB.EXERCISES = [
  { id: 'kb-press-up', name: 'KB Press-Up', muscle: 'Chest', posture: 'floor', unilateral: false, defaultReps: 10, cue: 'Hands on bell or floor, core braced, full lockout.' },
  { id: 'renegade-row', name: 'Renegade Row', muscle: 'Back', posture: 'floor', unilateral: true, defaultReps: 8, cue: 'Wide feet, hips square, pull elbow to hip.' },
  { id: 'floor-press', name: 'Floor Press', muscle: 'Chest', posture: 'floor', unilateral: true, defaultReps: 10, cue: 'Pause triceps gently on floor, drive up cleanly.' },
  { id: 'glute-bridge-pullover', name: 'Glute Bridge Pullover', muscle: 'Posterior', posture: 'floor', unilateral: false, defaultReps: 12, cue: 'Hold hips high, lower bell behind head with soft elbows.' },
  { id: 'dead-bug-pull', name: 'Dead Bug Pullover', muscle: 'Core', posture: 'floor', unilateral: false, defaultReps: 10, cue: 'Lower back glued to floor, extend opposite leg.' },
  { id: 'turkish-sit-up', name: 'Half Get-Up Sit-Up', muscle: 'Core', posture: 'floor', unilateral: true, defaultReps: 6, cue: 'Eyes on bell, punch straight to ceiling.' },
  { id: 'kb-swing-2h', name: 'Two-Hand Swing', muscle: 'Posterior', posture: 'hinge', unilateral: false, defaultReps: 15, cue: 'Sharp hip snap, float bell to chest height.' },
  { id: 'kb-swing-1h', name: 'Single-Arm Swing', muscle: 'Posterior', posture: 'hinge', unilateral: true, defaultReps: 10, cue: 'Anti-rotation brace, keep shoulders packed.' },
  { id: 'kb-rdl', name: 'Single-Arm RDL', muscle: 'Posterior', posture: 'hinge', unilateral: true, defaultReps: 10, cue: 'Hinge hips back, flat spine, feel hamstring stretch.' },
  { id: 'kb-clean', name: 'KB Clean', muscle: 'Full Body', posture: 'hinge', unilateral: true, defaultReps: 8, cue: 'Zip bell close to body, catch softly in rack.' },
  { id: 'gorilla-row', name: 'Gorilla Row', muscle: 'Back', posture: 'hinge', unilateral: true, defaultReps: 10, cue: 'Deep hinge, flat back, pull to lower ribs.' },
  { id: 'kb-deadlift', name: 'KB Deadlift', muscle: 'Posterior', posture: 'hinge', unilateral: false, defaultReps: 12, cue: 'Wedge hips, drive floor away, stand tall.' },
  { id: 'goblet-squat', name: 'Goblet Squat', muscle: 'Legs', posture: 'standing', unilateral: false, defaultReps: 10, cue: 'Elbows inside knees, chest proud, full depth.' },
  { id: 'front-rack-squat', name: 'Rack Squat', muscle: 'Legs', posture: 'standing', unilateral: true, defaultReps: 8, cue: 'Vertical torso, bell snug in rack pocket.' },
  { id: 'reverse-lunge', name: 'Goblet Reverse Lunge', muscle: 'Legs', posture: 'standing', unilateral: true, defaultReps: 8, cue: 'Step back softly, drive through front heel.' },
  { id: 'split-squat', name: 'Rack Split Squat', muscle: 'Legs', posture: 'standing', unilateral: true, defaultReps: 8, cue: 'Straight up and down, knee tracks over toes.' },
  { id: 'cossack-squat', name: 'Cossack Squat', muscle: 'Legs', posture: 'standing', unilateral: true, defaultReps: 6, cue: 'Stay low, keep planted heel flat.' },
  { id: 'halo', name: 'KB Halo', muscle: 'Shoulders', posture: 'standing', unilateral: false, defaultReps: 8, cue: 'Tight circles around head, ribs tucked down.' },
  { id: 'bicep-curl', name: 'Goblet Bicep Curl', muscle: 'Arms', posture: 'standing', unilateral: false, defaultReps: 10, cue: 'Pin elbows to ribs, squeeze horns hard.' },
  { id: 'bent-row', name: 'Single-Arm Row', muscle: 'Back', posture: 'standing', unilateral: true, defaultReps: 10, cue: 'Staggered stance, pull elbow past torso.' },
  { id: 'suitcase-march', name: 'Suitcase March', muscle: 'Core', posture: 'standing', unilateral: true, defaultReps: 12, cue: 'Drive knees high, zero side lean.' },
  { id: 'high-pull', name: 'Single-Arm High Pull', muscle: 'Shoulders', posture: 'standing', unilateral: true, defaultReps: 8, cue: 'Explosive hip drive, lead with elbow.' },
  { id: 'overhead-press', name: 'Strict Overhead Press', muscle: 'Shoulders', posture: 'overhead', unilateral: true, defaultReps: 8, cue: 'Glutes tight, press straight up, bicep by ear.' },
  { id: 'push-press', name: 'KB Push Press', muscle: 'Shoulders', posture: 'overhead', unilateral: true, defaultReps: 8, cue: 'Crisp vertical dip-drive, punch overhead.' },
  { id: 'kb-snatch', name: 'KB Snatch', muscle: 'Full Body', posture: 'overhead', unilateral: true, defaultReps: 8, cue: 'Tame the arc, punch through at the top.' },
  { id: 'windmill', name: 'KB Windmill', muscle: 'Core', posture: 'overhead', unilateral: true, defaultReps: 5, cue: 'Lock overhead arm, push hip back.' },
  { id: 'overhead-lunge', name: 'Overhead Lunge', muscle: 'Full Body', posture: 'overhead', unilateral: true, defaultReps: 6, cue: 'Stacked wrist and shoulder throughout.' },
  { id: 'tricep-ext', name: 'Overhead Tricep Ext', muscle: 'Arms', posture: 'overhead', unilateral: false, defaultReps: 10, cue: 'Keep elbows narrow, full stretch behind head.' },
  { id: 'thruster', name: 'KB Thruster', muscle: 'Full Body', posture: 'overhead', unilateral: true, defaultReps: 8, cue: 'One fluid drive from squat into lockout.' },
  { id: 'waiter-march', name: 'Waiter March', muscle: 'Core', posture: 'overhead', unilateral: true, defaultReps: 10, cue: 'Ribs down, pack shoulder blade down.' }
];

KB.getExercise = function (id) {
  return KB.EXERCISES.find(e => e.id === id) || null;
};

KB.autoOrderExercises = function (exerciseIds) {
  return [...exerciseIds].sort((a, b) => {
    const ea = KB.getExercise(a);
    const eb = KB.getExercise(b);
    const oa = ea ? (KB.POSTURE_ORDER[ea.posture] || 3) : 3;
    const ob = eb ? (KB.POSTURE_ORDER[eb.posture] || 3) : 3;
    return oa - ob;
  });
};

KB.STANDARD_WORKOUTS = [
  {
    id: 'full-body-chest-arms',
    name: 'Full-Body Chest & Arms',
    description: 'Balanced upper/lower giant set with smooth posture flow.',
    defaultWeightKg: 16,
    defaultRestSec: 90,
    defaultDurationMin: 20,
    exercises: ['kb-press-up', 'floor-press', 'kb-swing-2h', 'kb-clean', 'goblet-squat', 'bicep-curl', 'overhead-press', 'tricep-ext']
  },
  {
    id: 'legs-posterior-chain',
    name: 'Legs & Posterior Chain',
    description: 'Hip-dominant conditioning and single-leg strength.',
    defaultWeightKg: 20,
    defaultRestSec: 90,
    defaultDurationMin: 20,
    exercises: ['glute-bridge-pullover', 'kb-deadlift', 'kb-swing-1h', 'kb-rdl', 'goblet-squat', 'reverse-lunge', 'front-rack-squat', 'thruster']
  },
  {
    id: 'upper-push-pull',
    name: 'Upper Push & Pull',
    description: 'Back thickness, shoulder stability, and pressing volume.',
    defaultWeightKg: 16,
    defaultRestSec: 75,
    defaultDurationMin: 20,
    exercises: ['kb-press-up', 'renegade-row', 'floor-press', 'gorilla-row', 'bent-row', 'halo', 'strict-overhead-press'.replace('strict-', ''), 'tricep-ext']
  },
  {
    id: 'athletic-conditioning',
    name: 'Athletic Conditioning',
    description: 'High-output ballistic complexes for work capacity.',
    defaultWeightKg: 16,
    defaultRestSec: 60,
    defaultDurationMin: 15,
    exercises: ['kb-swing-1h', 'kb-clean', 'high-pull', 'goblet-squat', 'reverse-lunge', 'push-press', 'kb-snatch', 'thruster']
  },
  {
    id: 'core-mobility-flow',
    name: 'Core & Mobility Flow',
    description: 'Anti-rotation bracing, loaded carries, and control.',
    defaultWeightKg: 12,
    defaultRestSec: 60,
    defaultDurationMin: 15,
    exercises: ['dead-bug-pull', 'turkish-sit-up', 'kb-rdl', 'cossack-squat', 'halo', 'suitcase-march', 'windmill', 'waiter-march']
  }
];
