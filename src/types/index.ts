// Shared domain types for FitMerge.
// Dates are stored as ISO date strings 'YYYY-MM-DD'.

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack'

export type Macros = {
  calories: number
  protein: number
  carbs: number
  fat: number
}

export type FoodEntry = {
  id: string
  date: string
  mealType: MealType
  name: string
  qty: number
  unit: string
  photoThumbId?: string
  source?: 'manual' | 'photo' | 'search' | 'describe'
  /** Grams. */
  fiber?: number
  /** Grams. */
  sugar?: number
  /** Milligrams. */
  sodium?: number
} & Macros

export type CustomFood = {
  id: string
  name: string
  brand?: string
  serving: string
  per: Macros
}

export type Exercise = {
  id: string
  name: string
  muscleGroup: string
  equipment: string
  instructions?: string
  /** Muscles primarily worked — highlighted strongly on the exercise muscle map. */
  primaryMuscles?: import('../data/muscles').MuscleId[]
  /** Assisting muscles — highlighted faintly on the muscle map. */
  secondaryMuscles?: import('../data/muscles').MuscleId[]
  /** Numbered how-to steps shown on the exercise demonstration sheet. */
  steps?: string[]
}

export type RoutineItem = {
  exerciseId: string
  targetSets: number
  targetReps: number
  restSec: number
  /** Coaching note shown under the exercise while training. */
  note?: string
}

export type Routine = {
  id: string
  name: string
  notes?: string
  items: RoutineItem[]
  scheduleDays?: number[]
  /** When this was last changed, so sync can keep the newer copy. */
  updatedAt?: number
}

/** One scheduled session within a multi-week Program (reuses an existing Routine). */
export type ProgramDay = {
  id: string
  week: number
  name: string
  routineId: string
  /** A condition to confirm once before starting this day, e.g. a clearance. */
  gate?: string
}

/** A multi-week guided training plan — an ordered list of workout days you follow. */
export type Program = {
  id: string
  name: string
  createdAt: number
  days: ProgramDay[]
  /** ids of ProgramDays already completed. */
  completedDayIds: string[]
  /** Every routine the program installed, including ones outside the schedule (e.g. a
   * short daily routine). Absent on programs created before this existed. */
  routineIds?: string[]
  /** Optional self-set incentive: an amount banked per day you show up, to a cap. */
  reward?: ProgramReward
  /** Ask for pain and next-morning soreness after this program's sessions. */
  checkIn?: boolean
  /** Gate texts already confirmed — see ProgramDay.gate. */
  gatesCleared?: string[]
  /** The library template this was started from, and which version of it the
   * program currently matches — see planUpdate.ts. */
  templateId?: string
  templateVersion?: number
  /** Template routine key → the routine created for it. */
  routineKeys?: Record<string, string>
  /** A name and a one-line focus for each week, index 0 = week 1. */
  levels?: ProgramLevel[]
  /** Chosen in the app, never shipped in a template: which side is coming back. */
  recoveringSide?: 'L' | 'R'
  /** Calls made on the plan (by you, Claude or a PT), newest last. */
  decisions?: CoachDecision[]
  /** Recovery moments marked by hand (badge id to the date it happened). */
  selfBadges?: Record<string, string>
  /** Time of the morning calendar reminder, once added ("HH:MM"). */
  reminderTime?: string
  /** When this was last changed, so sync can keep the newer copy. */
  updatedAt?: number
}

export type ProgramLevel = { title: string; focus: string }

/** A personal "show up and get paid" tally. Display only — no money moves. */
export type ProgramReward = {
  perDay: number
  cap: number
  /** Weekdays (0=Sun…6=Sat) on which only a scheduled program workout earns the day;
   * on other days any of the program's routines counts. Absent = any routine, any day. */
  fullSessionWeekdays?: number[]
}

export type SetType = 'warmup' | 'normal' | 'drop'

export type SetLog = {
  reps: number
  weight: number
  done: boolean
  /** Set classification; absent means a normal working set. Warmup/drop sets are
   * excluded from working-volume and personal-record calculations. */
  type?: SetType
  /** Which side this set was done on, for single-arm or single-leg work. */
  side?: 'L' | 'R'
}

export type WorkoutSessionEntry = {
  exerciseId: string
  sets: SetLog[]
  /** Free-text note for this exercise within the session (form cues, tweaks). */
  note?: string
}

export type WorkoutSession = {
  id: string
  routineId?: string
  /** Set when this session was started from a Program day, so finishing it marks that day done. */
  programDayId?: string
  name: string
  date: string
  startedAt: number
  finishedAt?: number
  entries: WorkoutSessionEntry[]
  /** Worst pain during the session, 0 to 10. Asked only by programs with checkIn. */
  painDuring?: number
  /** What the worst pain felt like. Sharp or at-the-injury pain means hold. */
  painKind?: PainKind
  /** Exercises flagged with "It hurts" during the session. */
  hurt?: string[]
  /** Soreness the morning after, 0 to 10. */
  sorenessNextDay?: number
  /** When this was last changed, so sync can keep the newer copy. */
  updatedAt?: number
  /** True for sessions created via Health Data Connect import (Apple Health, Garmin, FitMerge JSON). */
  imported?: boolean
  /** Minutes — used for imported sessions where entries (and thus timers) are empty. */
  durationMin?: number
  /** Calories burned, when reported by the import source. */
  kcal?: number
  /** Garmin's training-load (TSS-like) value for the activity, when available.
   * Used to calibrate the CTL/ATL/TSB performance-management chart. */
  trainingLoad?: number
  /** Distance covered (kilometres) for cardio activities, when reported — powers
   * pace/distance progression charts. */
  distanceKm?: number

  // --- rich activity detail, as reported by Garmin -------------------------
  // All optional: sessions logged in the app, and anything imported before these
  // were captured, simply do not have them. Every consumer must treat an absent
  // value as "not measured" rather than zero.

  /** Garmin's canonical sport key — `trail_running`, `indoor_cycling`, `hiking`.
   * Authoritative for categorisation, where the display name ("Denver Running")
   * only ever was a guess. */
  sportType?: string
  /** Average heart rate over the activity, bpm. */
  avgHr?: number
  /** Peak heart rate, bpm. */
  maxHr?: number
  /** Total ascent, metres. */
  elevationGainM?: number
  /** Steps per minute for foot sports; revolutions per minute for cycling. */
  avgCadence?: number
  /** Garmin's aerobic training effect, 0–5. */
  aerobicTe?: number
  /** Garmin's anaerobic training effect, 0–5. */
  anaerobicTe?: number
  /** Average power in watts, where the device reports it. */
  avgPower?: number
  /** Local start time as 'HH:MM' — two runs on one day are otherwise identical. */
  startTime?: string
  /** Garmin's own activity id, for deduplication and deep links. */
  garminActivityId?: string
}

/**
 * A personal record as Garmin computes it. Garmin measures these across segments
 * *within* activities, so "Fastest 5K" can come from a stretch inside a longer run —
 * something the app cannot derive itself from one distance and duration per session.
 */
export type GarminRecord = {
  /** Garmin's own record type id, kept so unknown types can be added later. */
  typeId: number
  label: string
  /** `time` values are seconds; `distance` values are metres. */
  kind: 'time' | 'distance'
  value: number
  date?: string
  activityId?: string
}

export type BodyEntry = {
  date: string
  weightKg: number
  bodyFatPct?: number
  note?: string
  /** Epoch ms when this entry was last written on a device. Drives the sync
   * merge (newest change per date wins); absent on entries written before this
   * existed and on rows the Garmin job imports. */
  at?: number
}

/**
 * Body-measurement entry — an open-ended bag of circumference/length values keyed
 * by measurement id (see `src/data/measurements.ts`). Lengths are stored in
 * centimetres and converted for display; open-ended so new measures need no schema
 * change, mirroring HealthDay.
 */
export type MeasurementEntry = {
  date: string
  /** measurementId → value in centimetres. */
  values: Record<string, number>
}

export type Units = 'metric' | 'imperial'
export type Sex = 'male' | 'female'
export type Activity = 'sedentary' | 'light' | 'moderate' | 'active' | 'very'

export type Goals = Macros

export type Profile = {
  name?: string
  sex: Sex
  age?: number
  heightCm?: number
  activity: Activity
  goalType?: 'lose' | 'maintain' | 'gain'
}

/**
 * Daily wellness metrics from an import (Garmin, Apple Health, …). Deliberately a
 * flexible bag of named numeric metrics — steps, restingHr, sleepScore, stress,
 * bodyBattery, vo2max, spo2, hrv, floors, intensityMinutes, and anything else the
 * source exposes — so new Garmin metrics need no schema change. Known keys get
 * nice labels/units from the metric catalog; unknown keys still display.
 */
export type HealthDay = {
  date: string
  metrics: Record<string, number>
}

/** A logged exercise / cardio session that burns calories back into the day's budget. */
export type ExerciseEntry = {
  id: string
  name: string
  minutes?: number
  calories: number
}

export type SavedMealItem = {
  name: string
  qty: number
  unit: string
} & Macros

export type SavedMeal = {
  id: string
  name: string
  items: SavedMealItem[]
}

export type PainKind = 'effort' | 'ache' | 'sharp' | 'site'

export type CoachDecision = { week: number; choice: 'up' | 'repeat' | 'back'; note?: string; date: string }
