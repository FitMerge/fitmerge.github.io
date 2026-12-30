import type { ProgramLevel, ProgramReward, RoutineItem } from '../types'

/** A routine within a program template. `key` links schedule days to this routine
 * (mapped to a freshly-created Routine id on install). */
export type ProgramTemplateRoutine = {
  key: string
  name: string
  items: RoutineItem[]
  scheduleDays?: number[]
}

/** One scheduled day in a program template, referencing a routine by `routineKey`. */
export type ProgramTemplateDay = {
  week: number
  name: string
  routineKey: string
  /** Copied onto the installed day — see ProgramDay.gate. */
  gate?: string
}

/** A ready-made, installable training program shown in the program library. */
export type ProgramTemplate = {
  id: string
  name: string
  goal: string
  level: 'Beginner' | 'Intermediate' | 'Advanced'
  daysPerWeek: number
  weeks: number
  description: string
  routines: ProgramTemplateRoutine[]
  schedule: ProgramTemplateDay[]
  /** Shown in the library only to the app owner's account — see `isOwnerUid`. */
  ownerOnly?: boolean
  /** Copied onto the installed program — see `rewardPot`. */
  reward?: ProgramReward
  /** Copied onto the installed program — see Program.checkIn. */
  checkIn?: boolean
  /** Bump on every change to a plan that is adjusted while people follow it. A
   * running program then offers the update and keeps its progress — see
   * planUpdate.ts. Leave unset for fixed plans. */
  version?: number
  /** Copied onto the installed program — see Program.levels. */
  levels?: ProgramLevel[]
  /** One plain sentence on what the latest version changed. */
  versionNote?: string
}

/** Week 2 adds load, so it waits for a go-ahead from whoever is treating the injury. */
const CLEARANCE_GATE = 'Your doctor or PT has cleared you for progressive strengthening'

// Weekday indices: 0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat.

export const PROGRAM_TEMPLATES: ProgramTemplate[] = [
  {
    id: 'ppl-6day',
    name: 'Push / Pull / Legs',
    goal: 'Hypertrophy',
    level: 'Intermediate',
    daysPerWeek: 6,
    weeks: 4,
    description:
      'The classic six-day split: push, pull and legs each trained twice a week for maximum volume. Ideal for lifters ready to step up their training frequency.',
    routines: [
      {
        key: 'push',
        name: 'Push',
        scheduleDays: [1, 4],
        items: [
          { exerciseId: 'bench-press', targetSets: 4, targetReps: 8, restSec: 120 },
          { exerciseId: 'overhead-press', targetSets: 3, targetReps: 10, restSec: 120 },
          { exerciseId: 'incline-db-press', targetSets: 3, targetReps: 10, restSec: 90 },
          { exerciseId: 'lateral-raise', targetSets: 3, targetReps: 15, restSec: 60 },
          { exerciseId: 'cable-fly', targetSets: 3, targetReps: 12, restSec: 60 },
          { exerciseId: 'triceps-pushdown', targetSets: 3, targetReps: 12, restSec: 60 },
        ],
      },
      {
        key: 'pull',
        name: 'Pull',
        scheduleDays: [2, 5],
        items: [
          { exerciseId: 'barbell-row', targetSets: 4, targetReps: 8, restSec: 120 },
          { exerciseId: 'pull-up', targetSets: 3, targetReps: 8, restSec: 90 },
          { exerciseId: 'lat-pulldown', targetSets: 3, targetReps: 12, restSec: 90 },
          { exerciseId: 'seated-cable-row', targetSets: 3, targetReps: 12, restSec: 90 },
          { exerciseId: 'face-pull', targetSets: 3, targetReps: 15, restSec: 60 },
          { exerciseId: 'barbell-curl', targetSets: 3, targetReps: 12, restSec: 60 },
        ],
      },
      {
        key: 'legs',
        name: 'Legs',
        scheduleDays: [3, 6],
        items: [
          { exerciseId: 'squat', targetSets: 4, targetReps: 8, restSec: 150 },
          { exerciseId: 'romanian-deadlift', targetSets: 3, targetReps: 10, restSec: 120 },
          { exerciseId: 'leg-press', targetSets: 3, targetReps: 12, restSec: 90 },
          { exerciseId: 'leg-curl', targetSets: 3, targetReps: 12, restSec: 60 },
          { exerciseId: 'calf-raise', targetSets: 4, targetReps: 15, restSec: 60 },
          { exerciseId: 'hanging-leg-raise', targetSets: 3, targetReps: 12, restSec: 60 },
        ],
      },
    ],
    schedule: [
      { week: 1, name: 'Push A', routineKey: 'push' },
      { week: 1, name: 'Pull A', routineKey: 'pull' },
      { week: 1, name: 'Legs A', routineKey: 'legs' },
      { week: 1, name: 'Push B', routineKey: 'push' },
      { week: 1, name: 'Pull B', routineKey: 'pull' },
      { week: 1, name: 'Legs B', routineKey: 'legs' },
    ],
  },
  {
    id: 'full-body-3x-beginner',
    name: 'Full Body 3× (Beginner)',
    goal: 'General strength',
    level: 'Beginner',
    daysPerWeek: 3,
    weeks: 8,
    description:
      'One balanced full-body session repeated three times a week on Monday, Wednesday and Friday. The simplest way to build a lifting habit and cover every major muscle.',
    routines: [
      {
        key: 'full-body',
        name: 'Full Body',
        scheduleDays: [1, 3, 5],
        items: [
          { exerciseId: 'squat', targetSets: 3, targetReps: 8, restSec: 120 },
          { exerciseId: 'bench-press', targetSets: 3, targetReps: 8, restSec: 120 },
          { exerciseId: 'barbell-row', targetSets: 3, targetReps: 10, restSec: 120 },
          { exerciseId: 'overhead-press', targetSets: 3, targetReps: 10, restSec: 90 },
          { exerciseId: 'romanian-deadlift', targetSets: 3, targetReps: 10, restSec: 120 },
          { exerciseId: 'plank', targetSets: 3, targetReps: 45, restSec: 60, note: 'Hold for ~45 seconds.' },
        ],
      },
    ],
    schedule: [
      { week: 1, name: 'Full Body — Mon', routineKey: 'full-body' },
      { week: 1, name: 'Full Body — Wed', routineKey: 'full-body' },
      { week: 1, name: 'Full Body — Fri', routineKey: 'full-body' },
    ],
  },
  {
    id: 'strength-5x5',
    name: '5×5 Strength',
    goal: 'Strength',
    level: 'Intermediate',
    daysPerWeek: 3,
    weeks: 12,
    description:
      'A proven linear-progression strength program built on two alternating full-body workouts of heavy fives. Add weight every session and let long rests do the work.',
    routines: [
      {
        key: 'workout-a',
        name: 'Workout A',
        scheduleDays: [1, 5],
        items: [
          { exerciseId: 'squat', targetSets: 5, targetReps: 5, restSec: 180 },
          { exerciseId: 'bench-press', targetSets: 5, targetReps: 5, restSec: 180 },
          { exerciseId: 'barbell-row', targetSets: 5, targetReps: 5, restSec: 180 },
        ],
      },
      {
        key: 'workout-b',
        name: 'Workout B',
        scheduleDays: [3],
        items: [
          { exerciseId: 'squat', targetSets: 5, targetReps: 5, restSec: 180 },
          { exerciseId: 'overhead-press', targetSets: 5, targetReps: 5, restSec: 180 },
          { exerciseId: 'deadlift', targetSets: 1, targetReps: 5, restSec: 180, note: 'One heavy work set of five.' },
        ],
      },
    ],
    schedule: [
      { week: 1, name: 'Workout A', routineKey: 'workout-a' },
      { week: 1, name: 'Workout B', routineKey: 'workout-b' },
      { week: 1, name: 'Workout A', routineKey: 'workout-a' },
      { week: 2, name: 'Workout B', routineKey: 'workout-b' },
      { week: 2, name: 'Workout A', routineKey: 'workout-a' },
      { week: 2, name: 'Workout B', routineKey: 'workout-b' },
    ],
  },
  {
    id: 'dumbbell-home-beginner',
    name: 'Dumbbell Home (Beginner)',
    goal: 'General fitness',
    level: 'Beginner',
    daysPerWeek: 3,
    weeks: 8,
    description:
      'A full-body plan you can run at home with just a pair of dumbbells. Three sessions a week to build strength and muscle without a gym.',
    routines: [
      {
        key: 'dumbbell-full-body',
        name: 'Dumbbell Full Body',
        scheduleDays: [1, 3, 5],
        items: [
          { exerciseId: 'bulgarian-split-squat', targetSets: 3, targetReps: 10, restSec: 90, note: 'Per leg.' },
          { exerciseId: 'incline-db-press', targetSets: 3, targetReps: 12, restSec: 90 },
          { exerciseId: 'single-arm-db-row', targetSets: 3, targetReps: 12, restSec: 90, note: 'Per arm.' },
          { exerciseId: 'dumbbell-curl', targetSets: 3, targetReps: 12, restSec: 60 },
          { exerciseId: 'overhead-triceps-extension', targetSets: 3, targetReps: 12, restSec: 60 },
          { exerciseId: 'plank', targetSets: 3, targetReps: 45, restSec: 60, note: 'Hold for ~45 seconds.' },
        ],
      },
    ],
    schedule: [
      { week: 1, name: 'Dumbbell Full Body — Mon', routineKey: 'dumbbell-full-body' },
      { week: 1, name: 'Dumbbell Full Body — Wed', routineKey: 'dumbbell-full-body' },
      { week: 1, name: 'Dumbbell Full Body — Fri', routineKey: 'dumbbell-full-body' },
    ],
  },
  {
    id: 'glute-core-beginner',
    name: 'Glute & Core (Beginner)',
    goal: 'Glutes & core',
    level: 'Beginner',
    daysPerWeek: 4,
    weeks: 6,
    description:
      'A four-day plan that alternates glute-focused lower-body work with dedicated core sessions. Build a stronger posterior chain and a solid midsection.',
    routines: [
      {
        key: 'lower',
        name: 'Lower (Glutes)',
        scheduleDays: [1, 4],
        items: [
          { exerciseId: 'hip-thrust', targetSets: 4, targetReps: 12, restSec: 90 },
          { exerciseId: 'romanian-deadlift', targetSets: 3, targetReps: 10, restSec: 120 },
          { exerciseId: 'bulgarian-split-squat', targetSets: 3, targetReps: 10, restSec: 90, note: 'Per leg.' },
          { exerciseId: 'glute-bridge', targetSets: 3, targetReps: 15, restSec: 60 },
        ],
      },
      {
        key: 'core-glutes',
        name: 'Core & Glutes',
        scheduleDays: [2, 5],
        items: [
          { exerciseId: 'cable-kickback', targetSets: 3, targetReps: 15, restSec: 60, note: 'Per leg.' },
          { exerciseId: 'plank', targetSets: 3, targetReps: 45, restSec: 60, note: 'Hold for ~45 seconds.' },
          { exerciseId: 'russian-twist', targetSets: 3, targetReps: 20, restSec: 45 },
          { exerciseId: 'hanging-leg-raise', targetSets: 3, targetReps: 12, restSec: 60 },
        ],
      },
    ],
    schedule: [
      { week: 1, name: 'Lower A', routineKey: 'lower' },
      { week: 1, name: 'Core & Glutes A', routineKey: 'core-glutes' },
      { week: 1, name: 'Lower B', routineKey: 'lower' },
      { week: 1, name: 'Core & Glutes B', routineKey: 'core-glutes' },
    ],
  },
  {
    id: 'shoulder-return-5wk',
    name: 'Shoulder Return to Strength',
    goal: 'Injury return',
    level: 'Beginner',
    daysPerWeek: 5,
    weeks: 5,
    ownerOnly: true,
    // Mon, Tue, Wed, Fri, Sat are workout days; Thu and Sun the daily routine is enough.
    reward: { perDay: 10, cap: 350, fullSessionWeekdays: [1, 2, 3, 5, 6] },
    checkIn: true,
    version: 3,
    versionNote: 'Adds levels with a focus for each week, left and right logging on single-side moves, and a clearance check on every loaded shoulder day.',
    levels: [
      { title: 'Control', focus: 'Slow, clean reps. No load yet. Pain stays at 3 or under.' },
      { title: 'Light loading', focus: 'Add light weight only after your go-ahead. Stop two reps short of struggle.' },
      { title: 'Build strength', focus: 'Add load in small steps. Recovering side leads; the other side matches it.' },
      { title: 'Strength and power', focus: 'Heavier sets, plus fast band work. Speed out, slow back.' },
      { title: 'Test', focus: 'Week 4 plus 5%, then testing day. Target: recovering side at 90% of the other.' },
    ],
    description:
      'A five-week return to strength for the upper body: control and isometrics first, then light loading, strength and power, ending with side-to-side tests (target: recovering side at 90% or more). Three shoulder days and two lower-body days a week, plus a 10-minute daily routine. Not medical advice: get cleared by your doctor or PT before week 2, keep pain at 3 out of 10 or less, never push through sharp pain, and repeat a week if soreness is worse the next morning.',
    routines: [
      {
        key: 'daily',
        name: 'Daily shoulder routine (10 min)',
        items: [
          { exerciseId: 'pendulum-swing', targetSets: 1, targetReps: 60, restSec: 15,
            note: 'About 1 minute of swings or arm circles.',
          },
          { exerciseId: 'scapular-setting', targetSets: 1, targetReps: 10, restSec: 15,
            note: 'Hold each rep for 5 seconds.',
          },
          { exerciseId: 'wall-slide', targetSets: 1, targetReps: 10, restSec: 15 },
          { exerciseId: 'band-pull-apart', targetSets: 1, targetReps: 15, restSec: 15,
            note: 'Light band.',
          },
          { exerciseId: 'doorway-chest-stretch', targetSets: 1, targetReps: 30, restSec: 15,
            note: 'Hold ~30 seconds per side.',
          },
        ],
      },
      {
        key: 'w1-shoulder',
        name: 'Wk 1 Shoulder: control',
        items: [
          { exerciseId: 'shoulder-isometrics', targetSets: 5, targetReps: 10, restSec: 30,
            note: 'Hold 10 seconds in each of the 5 directions at about 50% effort. Pain-free only.',
          },
          { exerciseId: 'band-external-rotation', targetSets: 3, targetReps: 15, restSec: 60,
            note: 'Per side. Light band.',
          },
          { exerciseId: 'band-internal-rotation', targetSets: 3, targetReps: 15, restSec: 60,
            note: 'Per side. Light band.',
          },
          { exerciseId: 'prone-ytw', targetSets: 2, targetReps: 10, restSec: 60,
            note: '10 each of Y, T and W. No weight.',
          },
          { exerciseId: 'wall-push-up-plus', targetSets: 3, targetReps: 12, restSec: 60 },
          { exerciseId: 'band-row', targetSets: 3, targetReps: 15, restSec: 60,
            note: 'Squeeze your shoulder blades.',
          },
          { exerciseId: 'dead-bug', targetSets: 3, targetReps: 10, restSec: 45 },
          { exerciseId: 'bird-dog', targetSets: 3, targetReps: 10, restSec: 45 },
          { exerciseId: 'pallof-press', targetSets: 3, targetReps: 10, restSec: 45,
            note: 'Per side.',
          },
        ],
      },
      {
        key: 'w2-shoulder',
        name: 'Wk 2 Shoulder: light loading',
        items: [
          { exerciseId: 'chest-supported-db-row', targetSets: 3, targetReps: 12, restSec: 75,
            note: 'Start week 2 only after your doctor or PT clears you for progressive strengthening; otherwise repeat week 1. Light: about 50% of your stronger side\'s working weight.',
          },
          { exerciseId: 'incline-push-up', targetSets: 3, targetReps: 12, restSec: 75,
            note: 'Lower the surface as it gets easy.',
          },
          { exerciseId: 'half-kneeling-band-press', targetSets: 3, targetReps: 10, restSec: 75,
            note: 'Per side. Band anchored low behind you; press up and forward at about 45 degrees.',
          },
          { exerciseId: 'band-pulldown', targetSets: 3, targetReps: 12, restSec: 75,
            note: 'Light band.',
          },
          { exerciseId: 'band-face-pull', targetSets: 3, targetReps: 15, restSec: 60 },
          { exerciseId: 'side-lying-external-rotation', targetSets: 3, targetReps: 12, restSec: 60,
            note: 'Recovering arm on top. 2 to 5 lb.',
          },
          { exerciseId: 'farmer-carry', targetSets: 3, targetReps: 30, restSec: 60,
            note: 'Carry for ~30 seconds. Moderate weight, shoulders down.',
          },
          { exerciseId: 'dead-bug', targetSets: 3, targetReps: 10, restSec: 45 },
          { exerciseId: 'bird-dog', targetSets: 3, targetReps: 10, restSec: 45 },
          { exerciseId: 'pallof-press', targetSets: 3, targetReps: 10, restSec: 45,
            note: 'Per side.',
          },
          { exerciseId: 'plank', targetSets: 3, targetReps: 30, restSec: 45,
            note: 'Hold for ~30 seconds.',
          },
        ],
      },
      {
        key: 'w3-shoulder',
        name: 'Wk 3 Shoulder: build strength',
        items: [
          { exerciseId: 'push-up', targetSets: 3, targetReps: 10, restSec: 75,
            note: '8 to 12 reps from the knees. Move to full push-ups once those are easy.',
          },
          { exerciseId: 'db-floor-press', targetSets: 3, targetReps: 10, restSec: 75 },
          { exerciseId: 'single-arm-db-row', targetSets: 3, targetReps: 10, restSec: 75,
            note: 'Per side. Work up to about 75% of your stronger side\'s weight.',
          },
          { exerciseId: 'pull-up', targetSets: 3, targetReps: 8, restSec: 90,
            note: 'Band-assisted if needed. 8 to 10 controlled reps, no kipping.',
          },
          { exerciseId: 'seated-db-shoulder-press', targetSets: 3, targetReps: 10, restSec: 75,
            note: 'Light. Skip it if it aches at the injury site.',
          },
          { exerciseId: 'suitcase-carry', targetSets: 3, targetReps: 30, restSec: 60,
            note: 'Carry for ~30 seconds per side.',
          },
          { exerciseId: 'prone-ytw', targetSets: 2, targetReps: 10, restSec: 60,
            note: '10 each of Y, T and W. Add 1 to 2 lb.',
          },
          { exerciseId: 'dead-bug', targetSets: 3, targetReps: 10, restSec: 45 },
          { exerciseId: 'bird-dog', targetSets: 3, targetReps: 10, restSec: 45 },
          { exerciseId: 'pallof-press', targetSets: 3, targetReps: 10, restSec: 45,
            note: 'Per side.',
          },
          { exerciseId: 'plank', targetSets: 3, targetReps: 30, restSec: 45,
            note: 'Hold for ~30 seconds.',
          },
          { exerciseId: 'side-plank-knee', targetSets: 3, targetReps: 20, restSec: 45,
            note: 'Hold ~20 seconds on the recovering side. Build to a full side plank only if pain-free.',
          },
        ],
      },
      {
        key: 'w4-shoulder',
        name: 'Wk 4-5 Shoulder: strength + power',
        items: [
          { exerciseId: 'push-up', targetSets: 3, targetReps: 10, restSec: 75,
            note: 'Each set: stop 2 reps short of your max.',
          },
          { exerciseId: 'db-bench-press', targetSets: 3, targetReps: 8, restSec: 90,
            note: 'Build toward matching your stronger side.',
          },
          { exerciseId: 'pull-up', targetSets: 3, targetReps: 6, restSec: 90,
            note: 'Assisted or bodyweight. 5 to 8 strict reps.',
          },
          { exerciseId: 'single-arm-db-row', targetSets: 3, targetReps: 8, restSec: 75,
            note: 'Per side. Toward full weight.',
          },
          { exerciseId: 'half-kneeling-db-press', targetSets: 3, targetReps: 8, restSec: 75,
            note: 'Per side. Light to moderate. Skip it if it aches at the injury site.',
          },
          { exerciseId: 'band-speed-press', targetSets: 3, targetReps: 10, restSec: 60,
            note: 'Light band. Fast out, slow back.',
          },
          { exerciseId: 'band-rotational-chop', targetSets: 3, targetReps: 8, restSec: 60,
            note: 'Per side. Fast turn, slow return.',
          },
          { exerciseId: 'band-pole-plant', targetSets: 3, targetReps: 15, restSec: 60,
            note: 'Per side. Quick down-and-back pulls.',
          },
          { exerciseId: 'dead-bug', targetSets: 3, targetReps: 10, restSec: 45 },
          { exerciseId: 'pallof-press', targetSets: 3, targetReps: 10, restSec: 45,
            note: 'Per side.',
          },
          { exerciseId: 'plank', targetSets: 3, targetReps: 30, restSec: 45,
            note: 'Hold for ~30 seconds.',
          },
          { exerciseId: 'side-plank-knee', targetSets: 3, targetReps: 20, restSec: 45,
            note: 'Hold ~20 seconds on the recovering side. Build to a full side plank only if pain-free.',
          },
        ],
      },
      {
        key: 'w5-test',
        name: 'Wk 5 Shoulder: testing',
        items: [
          { exerciseId: 'single-arm-db-row', targetSets: 3, targetReps: 8, restSec: 120,
            note: 'Work up to your heaviest clean set of 8 on each side. Target: recovering side at 90% or more of the other.',
          },
          { exerciseId: 'half-kneeling-db-press', targetSets: 3, targetReps: 8, restSec: 120,
            note: 'Work up to your heaviest clean set of 8 on each side. Target: recovering side at 90% or more of the other.',
          },
          { exerciseId: 'band-external-rotation', targetSets: 1, targetReps: 30, restSec: 90,
            note: 'One set per side: as many reps as you can in 30 seconds with the same band. Log the reps. Target: 90% or more.',
          },
          { exerciseId: 'push-up', targetSets: 1, targetReps: 20, restSec: 120,
            note: 'One set of max strict reps.',
          },
          { exerciseId: 'pull-up', targetSets: 1, targetReps: 8, restSec: 120,
            note: 'One set of max strict reps.',
          },
          { exerciseId: 'band-pull-apart', targetSets: 2, targetReps: 15, restSec: 60,
            note: 'Light band work only after testing. Last check: lie on the recovering shoulder for 5 minutes; it should be tolerable without sharp pain.',
          },
        ],
      },
      {
        key: 'lower',
        name: 'Wk 1-3 Lower body',
        items: [
          { exerciseId: 'goblet-squat', targetSets: 3, targetReps: 10, restSec: 120,
            note: 'Hold the dumbbell at your chest, never on your shoulders.',
          },
          { exerciseId: 'db-romanian-deadlift', targetSets: 3, targetReps: 10, restSec: 120,
            note: 'Flat back; no rounded-back lifting.',
          },
          { exerciseId: 'bulgarian-split-squat', targetSets: 3, targetReps: 10, restSec: 90,
            note: 'Per leg. A regular split squat is fine. Dumbbells at your sides.',
          },
          { exerciseId: 'step-up', targetSets: 3, targetReps: 10, restSec: 90,
            note: 'Per leg.',
          },
          { exerciseId: 'glute-bridge', targetSets: 3, targetReps: 12, restSec: 60 },
          { exerciseId: 'calf-raise', targetSets: 3, targetReps: 15, restSec: 60,
            note: 'Standing on a step works too. Hold dumbbells at your sides.',
          },
          { exerciseId: 'side-plank-knee', targetSets: 3, targetReps: 20, restSec: 45,
            note: 'Hold ~20 seconds on the uninjured side only.',
          },
          { exerciseId: 'bird-dog', targetSets: 3, targetReps: 10, restSec: 45 },
          { exerciseId: 'cycling', targetSets: 1, targetReps: 20, restSec: 0,
            note: '20 to 30 minutes of bike or incline walking. Log the minutes as reps.',
          },
        ],
      },
      {
        key: 'lower-power',
        name: 'Wk 4-5 Lower body: power',
        items: [
          { exerciseId: 'goblet-squat', targetSets: 3, targetReps: 10, restSec: 120,
            note: 'Hold the dumbbell at your chest, never on your shoulders.',
          },
          { exerciseId: 'db-romanian-deadlift', targetSets: 3, targetReps: 10, restSec: 120,
            note: 'Flat back; no rounded-back lifting.',
          },
          { exerciseId: 'bulgarian-split-squat', targetSets: 3, targetReps: 10, restSec: 90,
            note: 'Per leg. Dumbbells at your sides.',
          },
          { exerciseId: 'lateral-bound', targetSets: 3, targetReps: 6, restSec: 90,
            note: 'Per side. Soft, low landings. No drop jumps yet.',
          },
          { exerciseId: 'step-up', targetSets: 3, targetReps: 6, restSec: 90,
            note: 'Per leg. Low box with a fast drive up.',
          },
          { exerciseId: 'glute-bridge', targetSets: 3, targetReps: 12, restSec: 60 },
          { exerciseId: 'calf-raise', targetSets: 3, targetReps: 15, restSec: 60,
            note: 'Standing on a step works too. Hold dumbbells at your sides.',
          },
          { exerciseId: 'side-plank-knee', targetSets: 3, targetReps: 20, restSec: 45,
            note: 'Hold ~20 seconds on the uninjured side only.',
          },
          { exerciseId: 'bird-dog', targetSets: 3, targetReps: 10, restSec: 45 },
          { exerciseId: 'cycling', targetSets: 1, targetReps: 20, restSec: 0,
            note: '20 to 30 minutes of bike or incline walking. Log the minutes as reps.',
          },
        ],
      },
    ],
    schedule: [
      { week: 1, name: 'Shoulder A', routineKey: 'w1-shoulder' },
      { week: 1, name: 'Lower + cardio', routineKey: 'lower' },
      { week: 1, name: 'Shoulder B', routineKey: 'w1-shoulder' },
      { week: 1, name: 'Shoulder A', routineKey: 'w1-shoulder' },
      { week: 1, name: 'Lower + long cardio', routineKey: 'lower' },
      { week: 2, name: 'Shoulder A', routineKey: 'w2-shoulder', gate: CLEARANCE_GATE },
      { week: 2, name: 'Lower + cardio', routineKey: 'lower' },
      { week: 2, name: 'Shoulder B', routineKey: 'w2-shoulder', gate: CLEARANCE_GATE },
      { week: 2, name: 'Shoulder A', routineKey: 'w2-shoulder', gate: CLEARANCE_GATE },
      { week: 2, name: 'Lower + long cardio', routineKey: 'lower' },
      { week: 3, name: 'Shoulder A', routineKey: 'w3-shoulder', gate: CLEARANCE_GATE },
      { week: 3, name: 'Lower + cardio', routineKey: 'lower' },
      { week: 3, name: 'Shoulder B', routineKey: 'w3-shoulder', gate: CLEARANCE_GATE },
      { week: 3, name: 'Shoulder A', routineKey: 'w3-shoulder', gate: CLEARANCE_GATE },
      { week: 3, name: 'Lower + long cardio', routineKey: 'lower' },
      { week: 4, name: 'Shoulder A', routineKey: 'w4-shoulder', gate: CLEARANCE_GATE },
      { week: 4, name: 'Lower + cardio', routineKey: 'lower-power' },
      { week: 4, name: 'Shoulder B', routineKey: 'w4-shoulder', gate: CLEARANCE_GATE },
      { week: 4, name: 'Shoulder A', routineKey: 'w4-shoulder', gate: CLEARANCE_GATE },
      { week: 4, name: 'Lower + long cardio', routineKey: 'lower-power' },
      { week: 5, name: 'Shoulder A (week 4 + 5%)', routineKey: 'w4-shoulder', gate: CLEARANCE_GATE },
      { week: 5, name: 'Lower + cardio', routineKey: 'lower-power' },
      { week: 5, name: 'Shoulder B (week 4 + 5%)', routineKey: 'w4-shoulder', gate: CLEARANCE_GATE },
      { week: 5, name: 'Testing day', routineKey: 'w5-test', gate: CLEARANCE_GATE },
      { week: 5, name: 'Lower + long cardio', routineKey: 'lower-power' },
    ],
  },
]

/**
 * Whether `uid` is the app owner. The build carries only a SHA-256 of the owner's
 * uid (VITE_OWNER_UID_SHA256), never the uid itself, so the public bundle does not
 * reveal the account. No hash configured → nobody is the owner.
 */
export async function isOwnerUid(uid: string | null | undefined, ownerHash: string | undefined): Promise<boolean> {
  if (!uid || !ownerHash) return false
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(uid))
  const hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
  return hex === ownerHash.trim().toLowerCase()
}

/** The templates an account may see: `ownerOnly` programs are personal to the app owner. */
export function visibleProgramTemplates(isOwner: boolean): ProgramTemplate[] {
  return PROGRAM_TEMPLATES.filter((t) => !t.ownerOnly || isOwner)
}
