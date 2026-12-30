import { addDays, weekdayIndex } from '../../lib/date'
import type { Program, WorkoutSession } from '../../types'

export type RewardPot = {
  /** Money banked so far, capped at `cap`. */
  earned: number
  cap: number
  perDay: number
  /** Distinct days with a finished session from this program. */
  daysShownUp: number
  /** Consecutive days shown up, ending today (or yesterday while today is still open). */
  streak: number
  todayDone: boolean
  /** True when today only pays for a scheduled workout, not the short daily routine. */
  todayNeedsFullSession: boolean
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
    if (!s.finishedAt || s.date < start || s.date > today) continue
    const workout = Boolean((s.programDayId && dayIds.has(s.programDayId)) || (s.routineId && scheduledIds.has(s.routineId)))
    const any = workout || Boolean(s.routineId && routineIds.has(s.routineId))
    if (needsFull(s.date) ? workout : any) days.add(s.date)
  }

  const todayDone = days.has(today)
  let streak = 0
  for (let d = todayDone ? today : addDays(today, -1); days.has(d); d = addDays(d, -1)) streak++

  return {
    earned: Math.min(reward.cap, days.size * reward.perDay),
    cap: reward.cap,
    perDay: reward.perDay,
    daysShownUp: days.size,
    streak,
    todayDone,
    todayNeedsFullSession: needsFull(today),
  }
}
