import { weekdayIndex } from '../../lib/date'
import type { Program, WorkoutSession } from '../../types'
import { streakWithSkip } from './game'

export type RewardPot = {
  /** Money banked so far, capped at `cap`. */
  earned: number
  cap: number
  perDay: number
  /** Distinct days with a finished session from this program. */
  daysShownUp: number
  /** Consecutive days shown up, ending today (or yesterday while today is still
   * open). One missed day in any 7 is forgiven. */
  streak: number
  /** Every date that counted, and the program's first day, for the week strip. */
  shown: Set<string>
  start: string
  todayDone: boolean
  /** True when today only pays for a scheduled workout, not the short daily routine. */
  todayNeedsFullSession: boolean
}

/** A logged session only pays when at least half its sets were ticked, so
 * opening a workout and closing it again earns nothing. Sessions with no sets
 * listed (logged by duration) count as they are. */
export function didTheWork(s: WorkoutSession): boolean {
  const sets = s.entries.flatMap((e) => e.sets)
  return sets.length === 0 || sets.filter((x) => x.done).length * 2 >= sets.length
}

function localISO(ts: number): string {
  const d = new Date(ts)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/**
 * The "show up and get paid" pot for a program that carries a reward: a fixed
 * amount for every calendar day you show up, to a cap. On the reward's
 * `fullSessionWeekdays` only a scheduled program workout earns the day; on the other
 * days any of the program's routines (e.g. the short daily routine) does. It rewards
 * showing up, never load — two sessions in a day still pay once.
 * Purely a tally; no money moves anywhere. Null for programs without a reward.
 */
export function rewardPot(program: Program, sessions: WorkoutSession[], today: string): RewardPot | null {
  const reward = program.reward
  if (!reward || reward.perDay <= 0 || reward.cap <= 0) return null

  const scheduledIds = new Set(program.days.map((d) => d.routineId))
  const routineIds = new Set(program.routineIds ?? scheduledIds)
  const fullDays = new Set(reward.fullSessionWeekdays ?? [])
  const needsFull = (date: string) => fullDays.has(weekdayIndex(date))
  const dayIds = new Set(program.days.map((d) => d.id))
  const start = localISO(program.createdAt)
  const days = new Set<string>()
  for (const s of sessions) {
    if (!s.finishedAt || s.date < start || s.date > today || !didTheWork(s)) continue
    const workout = Boolean((s.programDayId && dayIds.has(s.programDayId)) || (s.routineId && scheduledIds.has(s.routineId)))
    const any = workout || Boolean(s.routineId && routineIds.has(s.routineId))
    if (needsFull(s.date) ? workout : any) days.add(s.date)
  }

  const todayDone = days.has(today)
  const streak = streakWithSkip(days, today)

  return {
    earned: Math.min(reward.cap, days.size * reward.perDay),
    cap: reward.cap,
    perDay: reward.perDay,
    daysShownUp: days.size,
    streak,
    shown: days,
    start,
    todayDone,
    todayNeedsFullSession: needsFull(today),
  }
}
