import { addDays, weekdayIndex } from '../../lib/date'
import { getExerciseById } from '../../data/exercises'
import type { HealthDay, Program, ProgramDay, Routine, WorkoutSession } from '../../types'
import { programSessions, progressionAdvice } from './checkIn'
import type { RewardPot } from './rewardPot'

// The "make me want to open it" layer for a guided program: levels, a week
// strip, milestones, left-vs-right symmetry, recovery context, and a text
// summary to paste into a conversation with a coach or PT. All of it is derived
// from what is already logged — nothing here stores state of its own.

// ── Streak ───────────────────────────────────────────────────────────────────

/**
 * Consecutive days shown up, ending today (or yesterday while today is open).
 * One missed day in any 7 is forgiven so a single bad day does not wipe the
 * run; the missed day itself is not counted.
 */
export function streakWithSkip(shown: Set<string>, today: string): number {
  let d = shown.has(today) ? today : addDays(today, -1)
  let streak = 0
  let sinceSkip = Infinity
  // Today is open and yesterday was missed: yesterday is the forgiven day, so
  // the run still shows this morning instead of reading zero until tonight.
  if (!shown.has(d) && shown.has(addDays(d, -1))) {
    d = addDays(d, -1)
    sinceSkip = 0
  }
  for (;;) {
    if (shown.has(d)) {
      streak++
      sinceSkip++
    } else if (streak > 0 && sinceSkip >= 6 && shown.has(addDays(d, -1))) {
      sinceSkip = 0
    } else break
    d = addDays(d, -1)
  }
  return streak
}

/** Longest run of consecutive shown-up days, ever. */
export function longestRun(shown: Iterable<string>): number {
  const set = new Set(shown)
  let best = 0
  for (const d of set) {
    if (set.has(addDays(d, -1))) continue
    let n = 1
    for (let x = addDays(d, 1); set.has(x); x = addDays(x, 1)) n++
    best = Math.max(best, n)
  }
  return best
}

export type StripDay = { date: string; letter: string; state: 'done' | 'missed' | 'today' | 'ahead' }

/** Monday-to-Sunday strip for the week containing `today`. */
export function weekStrip(shown: Set<string>, today: string, start: string): StripDay[] {
  const monday = addDays(today, -((weekdayIndex(today) + 6) % 7))
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday, i)
    const state = shown.has(date)
      ? 'done'
      : date === today
        ? 'today'
        : date > today || date < start
          ? 'ahead'
          : 'missed'
    return { date, letter: 'MTWTFSS'[i], state }
  })
}

// ── Levels ───────────────────────────────────────────────────────────────────

export type LevelState = {
  week: number
  title?: string
  focus?: string
  days: ProgramDay[]
  done: number
  status: 'complete' | 'current' | 'locked'
}

/** One level per program week. A level unlocks when the one before is complete. */
export function levels(program: Program): LevelState[] {
  const weeks = [...new Set(program.days.map((d) => d.week))].sort((a, b) => a - b)
  let unlocked = true
  return weeks.map((week) => {
    const days = program.days.filter((d) => d.week === week)
    const done = days.filter((d) => program.completedDayIds.includes(d.id)).length
    const complete = done === days.length
    const status = complete ? 'complete' : unlocked ? 'current' : 'locked'
    if (!complete) unlocked = false
    const meta = program.levels?.[week - 1]
    return { week, title: meta?.title, focus: meta?.focus, days, done, status }
  })
}

// ── Milestones ───────────────────────────────────────────────────────────────

export type Milestone = {
  id: string
  label: string
  earned: boolean
  /** Marked by hand: only you know when it happened. */
  manual?: boolean
  date?: string
}

/** Recovery moments the app cannot see. Earned by getting function back. */
export const SELF_BADGES: { id: string; label: string }[] = [
  { id: 'self-sleep', label: 'Slept on that side' },
  { id: 'self-overhead', label: 'Reached overhead, no pain' },
  { id: 'self-pushup', label: 'First full push-up' },
  { id: 'self-pullup', label: 'First strict pull-up' },
]

export function milestones(program: Program, sessions: WorkoutSession[], pot: RewardPot | null): Milestone[] {
  const mine = programSessions(program, sessions)
  const run = longestRun(mine.map((s) => s.date))
  const out: Milestone[] = [
    { id: 'first', label: 'First session', earned: mine.length > 0 },
    { id: 'run3', label: '3 days in a row', earned: run >= 3 },
    { id: 'run7', label: '7 days in a row', earned: run >= 7 },
    { id: 'run14', label: '14 days in a row', earned: run >= 14 },
  ]
  for (const l of levels(program)) {
    out.push({ id: `level${l.week}`, label: `Level ${l.week} complete`, earned: l.status === 'complete' })
  }
  // Recovery itself: quiet sessions, clearance, hand-marked moments, and symmetry.
  const calm = mine.filter((s) => s.painDuring != null && s.painDuring <= 1).length
  out.push({ id: 'calm5', label: '5 sessions at pain 0 or 1', earned: calm >= 5 })
  if (program.days.some((d) => d.gate)) {
    out.push({ id: 'cleared', label: 'Cleared to add load', earned: (program.gatesCleared ?? []).length > 0 })
  }
  for (const b of SELF_BADGES) {
    const date = program.selfBadges?.[b.id]
    out.push({ ...b, earned: date != null, manual: true, date })
  }
  const pcts = symmetry(program, sessions)
    .map((r) => r.pct)
    .filter((p): p is number => p != null)
  out.push({ id: 'sym-one', label: '90% on one move', earned: pcts.some((p) => p >= 90) })
  out.push({ id: 'sym-all', label: '90% on every move', earned: pcts.length >= 3 && pcts.every((p) => p >= 90) })
  if (pot) {
    // Round numbers on the way up, then the full pot.
    const steps = [...new Set([Math.round((pot.cap * 0.3) / 50) * 50, Math.round((pot.cap * 0.6) / 50) * 50, pot.cap])]
    for (const amount of steps.filter((a) => a > 0)) {
      out.push({ id: `pot${amount}`, label: `$${amount} banked`, earned: pot.earned >= amount })
    }
  }
  return out
}

// ── Left vs right ────────────────────────────────────────────────────────────

export type SymmetryRow = {
  exerciseId: string
  name: string
  date: string
  left: number
  right: number
  /** 'lb' when compared by weight, 'reps' when unloaded. */
  unit: 'weight' | 'reps'
  /** Recovering side as a percentage of the other; null until a side is chosen. */
  pct: number | null
}

/** Latest session per exercise where both sides were logged. */
export function symmetry(program: Program, sessions: WorkoutSession[]): SymmetryRow[] {
  const rows = new Map<string, SymmetryRow>()
  for (const s of programSessions(program, sessions)) {
    for (const e of s.entries) {
      const best = (side: 'L' | 'R') => {
        const sets = e.sets.filter((x) => x.done && x.side === side)
        if (sets.length === 0) return null
        return { weight: Math.max(...sets.map((x) => x.weight)), reps: Math.max(...sets.map((x) => x.reps)) }
      }
      const l = best('L')
      const r = best('R')
      if (!l || !r) continue
      const unit = l.weight > 0 && r.weight > 0 ? 'weight' : 'reps'
      const left = unit === 'weight' ? l.weight : l.reps
      const right = unit === 'weight' ? r.weight : r.reps
      const [weak, strong] = program.recoveringSide === 'L' ? [left, right] : [right, left]
      rows.set(e.exerciseId, {
        exerciseId: e.exerciseId,
        name: getExerciseById(e.exerciseId)?.name ?? e.exerciseId,
        date: s.date,
        left,
        right,
        unit,
        pct: program.recoveringSide && strong > 0 ? Math.round((weak / strong) * 100) : null,
      })
    }
  }
  return [...rows.values()]
}

export type SymmetryPoint = { date: string; pct: number }

/** Recovering side as a percent of the other, averaged over each session's
 * two-sided exercises. Empty until a recovering side is chosen. */
export function symmetryHistory(program: Program, sessions: WorkoutSession[]): SymmetryPoint[] {
  if (!program.recoveringSide) return []
  const out: SymmetryPoint[] = []
  for (const s of programSessions(program, sessions)) {
    const pcts: number[] = []
    for (const e of s.entries) {
      const best = (side: 'L' | 'R') => {
        const sets = e.sets.filter((x) => x.done && x.side === side)
        if (sets.length === 0) return null
        return { weight: Math.max(...sets.map((x) => x.weight)), reps: Math.max(...sets.map((x) => x.reps)) }
      }
      const l = best('L')
      const r = best('R')
      if (!l || !r) continue
      const byWeight = l.weight > 0 && r.weight > 0
      const [left, right] = byWeight ? [l.weight, r.weight] : [l.reps, r.reps]
      const [weak, strong] = program.recoveringSide === 'L' ? [left, right] : [right, left]
      if (strong > 0) pcts.push((weak / strong) * 100)
    }
    if (pcts.length > 0) out.push({ date: s.date, pct: Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) })
  }
  return out
}

/** The streak milestone being worked toward, for a "next up" bar. */
export function nextStreakGoal(program: Program, sessions: WorkoutSession[]): { label: string; have: number; need: number } | undefined {
  const run = longestRun(programSessions(program, sessions).map((s) => s.date))
  const need = [3, 7, 14].find((n) => run < n)
  return need ? { label: `${need} days in a row`, have: run, need } : undefined
}

// ── Recovery context ─────────────────────────────────────────────────────────

export type RecoveryRow = {
  date: string
  pain?: number
  soreness?: number
  sleep?: number
  battery?: number
  hrv?: number
}

/** Check-in scores beside that day's watch data, newest first. */
export function recoveryRows(
  program: Program,
  sessions: WorkoutSession[],
  health: Record<string, HealthDay>,
): RecoveryRow[] {
  return programSessions(program, sessions)
    .filter((s) => s.painDuring != null || s.sorenessNextDay != null)
    .map((s) => {
      const m = health[s.date]?.metrics ?? {}
      return {
        date: s.date,
        pain: s.painDuring,
        soreness: s.sorenessNextDay,
        sleep: m.sleepScore,
        battery: m.bodyBatteryHigh ?? m.bodyBattery,
        hrv: m.hrv,
      }
    })
    .reverse()
}

// ── Summary to paste elsewhere ───────────────────────────────────────────────

export function buildSummary(
  program: Program,
  routines: Routine[],
  sessions: WorkoutSession[],
  health: Record<string, HealthDay>,
  pot: RewardPot | null,
  today: string,
): string {
  const mine = programSessions(program, sessions)
  const lv = levels(program)
  const current = lv.find((l) => l.status === 'current') ?? lv[lv.length - 1]
  const lines: string[] = [
    `${program.name} — status on ${today}`,
    `Workouts done: ${program.completedDayIds.length} of ${program.days.length}. Now in week ${current?.week ?? '?'}${current?.title ? ` (${current.title})` : ''}, ${current?.done ?? 0} of ${current?.days.length ?? 0} done.`,
  ]
  if (pot) lines.push(`Days shown up: ${pot.daysShownUp}. Current streak: ${pot.streak}.`)
  const advice = progressionAdvice(program, sessions)
  if (advice) lines.push(`App flag: ${advice.reason}`)
  const marked = SELF_BADGES.filter((b) => program.selfBadges?.[b.id])
  if (marked.length > 0) {
    lines.push(`Recovery moments: ${marked.map((b) => `${b.label.toLowerCase()} (${program.selfBadges![b.id]})`).join(', ')}.`)
  }
  for (const d of program.decisions ?? []) {
    lines.push(`Decision for week ${d.week} (${d.date}): ${d.choice === 'up' ? 'move up' : d.choice === 'repeat' ? 'repeat the week' : 'back off'}${d.note ? ` — ${d.note}` : ''}`)
  }

  const rec = recoveryRows(program, sessions, health).slice(0, 10)
  if (rec.length > 0) {
    lines.push('', 'Check-ins (newest first; pain during / soreness next morning, 0-10):')
    for (const r of rec) {
      const extra = [
        r.sleep != null ? `sleep ${Math.round(r.sleep)}` : '',
        r.battery != null ? `body battery ${Math.round(r.battery)}` : '',
        r.hrv != null ? `HRV ${Math.round(r.hrv)}` : '',
      ].filter(Boolean)
      lines.push(`- ${r.date}: pain ${r.pain ?? '-'}, soreness ${r.soreness ?? '-'}${extra.length ? ` (${extra.join(', ')})` : ''}`)
    }
  }

  const sym = symmetry(program, sessions)
  if (sym.length > 0) {
    lines.push('', `Left vs right${program.recoveringSide ? ` (recovering side: ${program.recoveringSide})` : ''}:`)
    for (const r of sym) {
      lines.push(`- ${r.name}: L ${r.left} / R ${r.right} ${r.unit === 'weight' ? 'weight' : 'reps'}${r.pct != null ? ` = ${r.pct}%` : ''} (${r.date})`)
    }
  }

  const last = mine.filter((s) => s.entries.length > 0).slice(-3).reverse()
  if (last.length > 0) {
    lines.push('', 'Last sessions (best done set per exercise, weight x reps):')
    for (const s of last) {
      const routine = routines.find((r) => r.id === s.routineId)
      lines.push(`${s.date} · ${routine?.name ?? s.name}${s.painKind ? ` · pain type: ${s.painKind === 'site' ? 'at the injury' : s.painKind}` : ''}`)
      if (s.hurt?.length) lines.push(`  Flagged "it hurts": ${s.hurt.map((id) => getExerciseById(id)?.name ?? id).join(', ')}`)
      for (const e of s.entries) {
        const done = e.sets.filter((x) => x.done)
        if (done.length === 0) {
          lines.push(`- ${getExerciseById(e.exerciseId)?.name ?? e.exerciseId}: skipped`)
          continue
        }
        const top = done.reduce((a, b) => (b.weight > a.weight || (b.weight === a.weight && b.reps > a.reps) ? b : a))
        lines.push(
          `- ${getExerciseById(e.exerciseId)?.name ?? e.exerciseId}: ${done.length} sets, best ${top.weight} x ${top.reps}${e.note ? ` — note: ${e.note}` : ''}`,
        )
      }
    }
  }
  return lines.join('\n')
}
