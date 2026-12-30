import { addDays } from '../../lib/date'
import type { Program, ProgramDay, WorkoutSession } from '../../types'

// Pain and next-morning soreness check-ins for programs that ask for them
// (Program.checkIn). Two numbers per session, each 0 to 10, entered by hand.
// They drive one piece of advice: hold the load rather than progress when the
// last session hurt or soreness is climbing. The app never decides for you —
// it flags, and the call belongs to you and whoever is treating you.

/** Pain during a session above this means "do not progress". */
export const PAIN_HOLD_ABOVE = 3

/** Finished sessions that belong to the program, oldest first. */
export function programSessions(program: Program, sessions: WorkoutSession[]): WorkoutSession[] {
  const dayIds = new Set(program.days.map((d) => d.id))
  const routineIds = new Set([...(program.routineIds ?? []), ...program.days.map((d) => d.routineId)])
  return sessions
    .filter(
      (s) =>
        s.finishedAt != null &&
        s.startedAt >= program.createdAt &&
        ((s.programDayId != null && dayIds.has(s.programDayId)) ||
          (s.routineId != null && routineIds.has(s.routineId))),
    )
    .sort((a, b) => a.startedAt - b.startedAt)
}

export type PendingCheckIns = {
  /** Latest program session with no pain score yet. */
  pain?: WorkoutSession
  /** Yesterday's last program session, if it has no next-morning score yet. Older
   * sessions are not asked about: "this morning" would no longer be true. */
  soreness?: WorkoutSession
}

export function pendingCheckIns(program: Program, sessions: WorkoutSession[], today: string): PendingCheckIns {
  if (!program.checkIn) return {}
  const mine = programSessions(program, sessions)
  const latest = mine[mine.length - 1]
  const beforeToday = mine.filter((s) => s.date === addDays(today, -1))
  const lastBefore = beforeToday[beforeToday.length - 1]
  return {
    pain: latest && latest.painDuring == null ? latest : undefined,
    soreness: lastBefore && lastBefore.sorenessNextDay == null ? lastBefore : undefined,
  }
}

export type Advice = { hold: boolean; reason: string }

/** Whether the scores so far say to hold the load. Null until there is a score. */
export function progressionAdvice(program: Program, sessions: WorkoutSession[]): Advice | null {
  const mine = programSessions(program, sessions)
  const pains = mine.filter((s) => s.painDuring != null)
  const sores = mine.filter((s) => s.sorenessNextDay != null)
  if (pains.length === 0 && sores.length === 0) return null
  const lastPain = pains[pains.length - 1]?.painDuring
  if (lastPain != null && lastPain > PAIN_HOLD_ABOVE) {
    return { hold: true, reason: `Pain was ${lastPain}/10 last session. Repeat this load instead of adding more.` }
  }
  const lastKind = pains[pains.length - 1]?.painKind
  if (lastKind === 'sharp' || lastKind === 'site') {
    return {
      hold: true,
      reason: `Last session's pain was ${lastKind === 'sharp' ? 'sharp' : 'at the injury itself'}. Hold the load, whatever the number.`,
    }
  }
  if (sores.length >= 2) {
    const [prev, last] = [sores[sores.length - 2].sorenessNextDay!, sores[sores.length - 1].sorenessNextDay!]
    if (last > prev && last >= 2) {
      return { hold: true, reason: `Next-morning soreness went up (${prev} to ${last}). Hold the load until it settles.` }
    }
  }
  return { hold: false, reason: 'Pain and soreness are steady. Fine to follow the plan.' }
}

/** The matching day one week earlier, for repeating a week behind a gate. */
export function previousWeekDay(program: Program, day: ProgramDay): ProgramDay | undefined {
  const inWeek = (w: number) => program.days.filter((d) => d.week === w)
  const index = inWeek(day.week).findIndex((d) => d.id === day.id)
  return inWeek(day.week - 1)[index]
}

/** True when a day's gate has not been confirmed yet. */
export function gateBlocks(program: Program, day: ProgramDay): boolean {
  return day.gate != null && !(program.gatesCleared ?? []).includes(day.gate)
}
