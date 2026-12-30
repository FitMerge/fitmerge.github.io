import { describe, expect, it } from 'vitest'
import { getExerciseById } from '../../data/exercises'
import { addDays } from '../../lib/date'
import type { Program, Routine, SetLog, WorkoutSession } from '../../types'
import {
  buildSummary,
  levels,
  longestRun,
  milestones,
  recoveryRows,
  streakWithSkip,
  symmetry,
  weekStrip,
} from './game'
import type { RewardPot } from './rewardPot'

// 2027-01-04 is a Monday.
const TODAY = '2027-01-20'
/** The set of dates `offsets` days before TODAY. */
const ago = (...offsets: number[]) => new Set(offsets.map((n) => addDays(TODAY, -n)))

const program: Program = {
  id: 'p',
  name: 'P',
  createdAt: 0,
  completedDayIds: [],
  routineIds: ['r1', 'r2'],
  levels: [
    { title: 'Control', focus: 'Slow reps.' },
    { title: 'Loading', focus: 'Add weight.' },
    { title: 'Test', focus: 'Testing day.' },
  ],
  days: [
    { id: 'd1', week: 1, name: 'A', routineId: 'r1' },
    { id: 'd2', week: 1, name: 'B', routineId: 'r1' },
    { id: 'd3', week: 2, name: 'A', routineId: 'r2' },
    { id: 'd4', week: 3, name: 'A', routineId: 'r2' },
  ],
}

let n = 0
const session = (date: string, extra: Partial<WorkoutSession> = {}): WorkoutSession => {
  n++
  return { id: `s${n}`, name: 'x', date, startedAt: n, finishedAt: n, entries: [], programDayId: 'd1', ...extra }
}

const set = (side: 'L' | 'R' | undefined, weight: number, reps: number, done = true): SetLog => ({
  side,
  weight,
  reps,
  done,
})

const pot: RewardPot = {
  earned: 100,
  cap: 350,
  perDay: 10,
  daysShownUp: 10,
  streak: 4,
  shown: new Set(),
  start: '2027-01-04',
  todayDone: false,
  todayNeedsFullSession: false,
}

describe('streakWithSkip', () => {
  it('is zero with nothing logged', () => {
    expect(streakWithSkip(new Set(), TODAY)).toBe(0)
  })

  it('counts consecutive days ending today', () => {
    expect(streakWithSkip(ago(0, 1, 2), TODAY)).toBe(3)
  })

  it('keeps the run alive while today is still open', () => {
    expect(streakWithSkip(ago(1, 2, 3), TODAY)).toBe(3)
  })

  it('forgives one missed day without counting it', () => {
    expect(streakWithSkip(ago(0, 1, 3, 4), TODAY)).toBe(4)
  })

  it('ends at two missed days in a row', () => {
    expect(streakWithSkip(ago(0, 1, 4, 5), TODAY)).toBe(2)
  })

  it('ends the run at a second miss within 7 days', () => {
    // Missed 2 and 5 days ago; only 2 shown days between them.
    expect(streakWithSkip(ago(0, 1, 3, 4, 6, 7), TODAY)).toBe(4)
  })

  it('forgives a second miss once six shown days separate it from the first', () => {
    // Missed 1 and 8 days ago.
    expect(streakWithSkip(ago(0, 2, 3, 4, 5, 6, 7, 9), TODAY)).toBe(8)
  })

  it('does not forgive a second miss after only five shown days', () => {
    // Missed 1 and 7 days ago.
    expect(streakWithSkip(ago(0, 2, 3, 4, 5, 6, 8), TODAY)).toBe(6)
  })

  // Suspected bug: with yesterday missed and today still open the streak reads 0,
  // then jumps back to 4 as soon as today is logged (second assertion).
  it('does not wipe the run the morning after a single missed day', () => {
    expect(streakWithSkip(ago(2, 3, 4), TODAY)).toBe(3)
  })

  it('restores the run once today is logged after a missed day', () => {
    expect(streakWithSkip(ago(0, 2, 3, 4), TODAY)).toBe(4)
  })
})

describe('longestRun', () => {
  it('is zero for no dates', () => {
    expect(longestRun([])).toBe(0)
  })

  it('finds the longest unbroken run, in any order, ignoring duplicates', () => {
    expect(
      longestRun(['2027-01-11', '2027-01-02', '2027-01-10', '2027-01-01', '2027-01-12', '2027-01-11']),
    ).toBe(3)
  })

  it('runs across a month boundary and gets no forgiven day', () => {
    expect(longestRun(['2027-01-31', '2027-02-01', '2027-02-03'])).toBe(2)
  })
})

describe('weekStrip', () => {
  it('runs Monday to Sunday with done, missed, today and ahead', () => {
    const strip = weekStrip(new Set(['2027-01-04']), '2027-01-06', '2027-01-01')
    expect(strip.map((d) => d.date)).toEqual(Array.from({ length: 7 }, (_, i) => addDays('2027-01-04', i)))
    expect(strip.map((d) => d.letter).join('')).toBe('MTWTFSS')
    expect(strip.map((d) => d.state)).toEqual(['done', 'missed', 'today', 'ahead', 'ahead', 'ahead', 'ahead'])
  })

  it('treats a Sunday as the end of its week', () => {
    const strip = weekStrip(new Set(), '2027-01-10', '2027-01-01')
    expect(strip[0].date).toBe('2027-01-04')
    expect(strip[6]).toMatchObject({ date: '2027-01-10', state: 'today' })
  })

  it('shows today as done once logged', () => {
    expect(weekStrip(new Set(['2027-01-06']), '2027-01-06', '2027-01-01')[2].state).toBe('done')
  })

  it('does not count days before the start as missed', () => {
    const strip = weekStrip(new Set(), '2027-01-08', '2027-01-06')
    expect(strip.map((d) => d.state).slice(0, 5)).toEqual(['ahead', 'ahead', 'missed', 'missed', 'today'])
  })
})

describe('levels', () => {
  it('makes the first week current and locks the rest, with titles from the program', () => {
    const lv = levels(program)
    expect(lv.map((l) => l.status)).toEqual(['current', 'locked', 'locked'])
    expect(lv.map((l) => l.title)).toEqual(['Control', 'Loading', 'Test'])
    expect(lv[0]).toMatchObject({ week: 1, focus: 'Slow reps.', done: 0 })
    expect(lv[0].days.map((d) => d.id)).toEqual(['d1', 'd2'])
  })

  it('stays on a partly done week', () => {
    const lv = levels({ ...program, completedDayIds: ['d1'] })
    expect(lv[0]).toMatchObject({ done: 1, status: 'current' })
    expect(lv[1].status).toBe('locked')
  })

  it('unlocks the next week once one is complete', () => {
    const lv = levels({ ...program, completedDayIds: ['d1', 'd2'] })
    expect(lv.map((l) => l.status)).toEqual(['complete', 'current', 'locked'])
  })

  it('has no titles when the program ships none', () => {
    expect(levels({ ...program, levels: undefined })[0].title).toBeUndefined()
  })
})

describe('milestones', () => {
  const earned = (list: ReturnType<typeof milestones>) => list.filter((m) => m.earned).map((m) => m.id)

  it('lists everything unearned before the first session, without pot entries when there is no pot', () => {
    const list = milestones(program, [], null)
    expect(list.map((m) => m.id)).toEqual([
      'first', 'run3', 'run7', 'run14', 'level1', 'level2', 'level3',
      'calm5', 'self-sleep', 'self-overhead', 'self-pushup', 'self-pullup', 'sym-one', 'sym-all',
    ])
    expect(earned(list)).toEqual([])
  })

  it('earns a hand-marked recovery badge and keeps its date', () => {
    const list = milestones({ ...program, selfBadges: { 'self-sleep': '2027-01-09' } }, [], null)
    const badge = list.find((m) => m.id === 'self-sleep')!
    expect(badge).toMatchObject({ earned: true, manual: true, date: '2027-01-09' })
    expect(earned(list)).toEqual(['self-sleep'])
  })

  it('earns the quiet-sessions badge at five sessions with pain 0 or 1, not before', () => {
    const quiet = (n: number) => Array.from({ length: n }, (_, i) => session(`2027-01-${String(4 + i * 2).padStart(2, '0')}`, { painDuring: i % 2 }))
    expect(earned(milestones(program, quiet(4), null))).not.toContain('calm5')
    expect(earned(milestones(program, [...quiet(4), session('2027-01-20', { painDuring: 4 })], null))).not.toContain('calm5')
    expect(earned(milestones(program, quiet(5), null))).toContain('calm5')
  })

  it('offers the clearance badge only when the plan has a gate', () => {
    const gated = { ...program, days: program.days.map((d, i) => (i === 1 ? { ...d, gate: 'ok to load' } : d)) }
    expect(milestones(gated, [], null).find((m) => m.id === 'cleared')?.earned).toBe(false)
    expect(milestones({ ...gated, gatesCleared: ['ok to load'] }, [], null).find((m) => m.id === 'cleared')?.earned).toBe(true)
  })

  it('earns runs and levels from logged work', () => {
    const sessions = [session('2027-01-04'), session('2027-01-05'), session('2027-01-06')]
    const list = milestones({ ...program, completedDayIds: ['d1', 'd2'] }, sessions, null)
    expect(earned(list)).toEqual(['first', 'run3', 'level1'])
  })

  it('ignores unfinished and unrelated sessions', () => {
    const sessions = [
      session('2027-01-04', { finishedAt: undefined }),
      session('2027-01-05', { programDayId: undefined, routineId: 'elsewhere' }),
    ]
    expect(earned(milestones(program, sessions, null))).toEqual([])
  })

  it('adds money milestones at round amounts and the full cap', () => {
    const list = milestones(program, [], pot).filter((m) => m.id.startsWith('pot'))
    expect(list).toEqual([
      { id: 'pot100', label: '$100 banked', earned: true },
      { id: 'pot200', label: '$200 banked', earned: false },
      { id: 'pot350', label: '$350 banked', earned: false },
    ])
  })
})

describe('symmetry', () => {
  const entry = (sets: SetLog[], exerciseId = 'push-up') => ({ exerciseId, sets })

  it('needs done sets on both sides', () => {
    const sessions = [
      session('2027-01-04', { entries: [entry([set('L', 10, 8)])] }),
      session('2027-01-05', { entries: [entry([set('L', 10, 8), set('R', 10, 8, false)])] }),
      session('2027-01-06', { entries: [entry([set(undefined, 10, 8)])] }),
    ]
    expect(symmetry(program, sessions)).toEqual([])
  })

  it('compares best weight per side and gives no percentage until a side is chosen', () => {
    const sessions = [
      session('2027-01-04', {
        entries: [entry([set('L', 15, 8), set('L', 20, 6), set('R', 25, 8), set('R', 40, 8, false)])],
      }),
    ]
    expect(symmetry(program, sessions)).toEqual([
      {
        exerciseId: 'push-up',
        name: getExerciseById('push-up')!.name,
        date: '2027-01-04',
        left: 20,
        right: 25,
        unit: 'weight',
        pct: null,
      },
    ])
  })

  it('compares reps when unloaded', () => {
    const sessions = [session('2027-01-04', { entries: [entry([set('L', 0, 9), set('R', 0, 12)])] })]
    expect(symmetry(program, sessions)[0]).toMatchObject({ left: 9, right: 12, unit: 'reps', pct: null })
  })

  it('gives the recovering side as a percentage of the other', () => {
    const sessions = [session('2027-01-04', { entries: [entry([set('L', 20, 8), set('R', 25, 8)])] })]
    expect(symmetry({ ...program, recoveringSide: 'L' }, sessions)[0].pct).toBe(80)
    expect(symmetry({ ...program, recoveringSide: 'R' }, sessions)[0].pct).toBe(125)
  })

  it('keeps only the latest session for each exercise', () => {
    const older = session('2027-01-04', { entries: [entry([set('L', 10, 8), set('R', 20, 8)])] })
    const newer = session('2027-01-06', { entries: [entry([set('L', 18, 8), set('R', 20, 8)])] })
    const rows = symmetry(program, [newer, older])
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ date: '2027-01-06', left: 18 })
  })

  it('falls back to the id for an unknown exercise', () => {
    const sessions = [session('2027-01-04', { entries: [entry([set('L', 0, 1), set('R', 0, 1)], 'nope')] })]
    expect(symmetry(program, sessions)[0].name).toBe('nope')
  })
})

describe('recoveryRows', () => {
  it('lists scored sessions newest first beside that day’s watch data', () => {
    const sessions = [
      session('2027-01-04', { painDuring: 0 }),
      session('2027-01-05'),
      session('2027-01-06', { sorenessNextDay: 2 }),
    ]
    const rows = recoveryRows(program, sessions, {
      '2027-01-04': { date: '2027-01-04', metrics: { sleepScore: 80, bodyBatteryHigh: 90, bodyBattery: 40, hrv: 55 } },
      '2027-01-06': { date: '2027-01-06', metrics: { bodyBattery: 70 } },
    })
    expect(rows).toEqual([
      { date: '2027-01-06', soreness: 2, battery: 70 },
      { date: '2027-01-04', pain: 0, sleep: 80, battery: 90, hrv: 55 },
    ])
  })

  it('leaves watch fields empty without health data', () => {
    const [row] = recoveryRows(program, [session('2027-01-04', { painDuring: 2 })], {})
    expect(row).toMatchObject({ pain: 2, sleep: undefined, battery: undefined, hrv: undefined })
  })
})

describe('buildSummary', () => {
  const name = getExerciseById('push-up')!.name
  const routines: Routine[] = [{ id: 'r1', name: 'Shoulder day', items: [] }]

  it('reports progress only when nothing is logged', () => {
    const text = buildSummary(program, routines, [], {}, null, TODAY)
    expect(text.split('\n')).toEqual([
      `P — status on ${TODAY}`,
      'Workouts done: 0 of 4. Now in week 1 (Control), 0 of 2 done.',
    ])
  })

  it('includes the pot, flag, check-ins, left vs right and last sessions', () => {
    const sessions = [
      session('2027-01-04', {
        routineId: 'r1',
        painDuring: 5,
        entries: [
          { exerciseId: 'push-up', sets: [set('L', 20, 8), set('R', 25, 8), set('R', 25, 10)], note: 'felt ok' },
          { exerciseId: 'nope', sets: [set(undefined, 0, 5, false)] },
        ],
      }),
    ]
    const lines = buildSummary(
      { ...program, completedDayIds: ['d1'], recoveringSide: 'L' },
      routines,
      sessions,
      { '2027-01-04': { date: '2027-01-04', metrics: { sleepScore: 80.4, hrv: 55 } } },
      pot,
      TODAY,
    ).split('\n')
    expect(lines).toContain('Workouts done: 1 of 4. Now in week 1 (Control), 1 of 2 done.')
    expect(lines).toContain('Days shown up: 10. Current streak: 4.')
    expect(lines).toContain('App flag: Pain was 5/10 last session. Repeat this load instead of adding more.')
    expect(lines).toContain('- 2027-01-04: pain 5, soreness - (sleep 80, HRV 55)')
    expect(lines).toContain('Left vs right (recovering side: L):')
    expect(lines).toContain(`- ${name}: L 20 / R 25 weight = 80% (2027-01-04)`)
    expect(lines).toContain('2027-01-04 · Shoulder day')
    expect(lines).toContain(`- ${name}: 3 sets, best 25 x 10 — note: felt ok`)
    expect(lines).toContain('- nope: skipped')
  })

  it('shows only the last three sessions with entries, newest first', () => {
    const sessions = ['2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07'].map((d) =>
      session(d, { name: 'Free', entries: [{ exerciseId: 'push-up', sets: [set(undefined, 0, 5)] }] }),
    )
    const headers = buildSummary(program, [], sessions, {}, null, TODAY)
      .split('\n')
      .filter((l) => l.includes(' · '))
    expect(headers).toEqual(['2027-01-07 · Free', '2027-01-06 · Free', '2027-01-05 · Free'])
  })
})
