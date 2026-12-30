import { describe, expect, it } from 'vitest'
import type { Program, WorkoutSession } from '../../types'
import { gateBlocks, pendingCheckIns, previousWeekDay, progressionAdvice } from './checkIn'

const program: Program = {
  id: 'p',
  name: 'P',
  createdAt: 0,
  completedDayIds: [],
  checkIn: true,
  routineIds: ['r1', 'r2', 'daily'],
  days: [
    { id: 'd1', week: 1, name: 'A', routineId: 'r1' },
    { id: 'd2', week: 1, name: 'B', routineId: 'r1' },
    { id: 'd3', week: 2, name: 'A', routineId: 'r2', gate: 'cleared' },
    { id: 'd4', week: 2, name: 'B', routineId: 'r2', gate: 'cleared' },
  ],
}

let n = 0
const s = (date: string, extra: Partial<WorkoutSession> = {}): WorkoutSession => ({
  id: `s${++n}`,
  name: 'x',
  date,
  startedAt: ++n,
  finishedAt: n,
  entries: [],
  programDayId: 'd1',
  ...extra,
})

describe('pendingCheckIns', () => {
  it('asks nothing when the program has no check-in, or no sessions', () => {
    expect(pendingCheckIns({ ...program, checkIn: undefined }, [s('2027-01-01')], '2027-01-02')).toEqual({})
    expect(pendingCheckIns(program, [], '2027-01-02')).toEqual({})
  })
  it('asks pain for today and soreness only from the next day', () => {
    const a = s('2027-01-01')
    expect(pendingCheckIns(program, [a], '2027-01-01')).toEqual({ pain: a, soreness: undefined })
    expect(pendingCheckIns(program, [a], '2027-01-02')).toEqual({ pain: a, soreness: a })
  })
  it('stops asking once answered, and ignores unfinished or unrelated sessions', () => {
    const done = s('2027-01-01', { painDuring: 0, sorenessNextDay: 1 })
    const other = s('2027-01-01', { programDayId: undefined, routineId: 'elsewhere' })
    const open = s('2027-01-01', { finishedAt: undefined })
    expect(pendingCheckIns(program, [done, other, open], '2027-01-02')).toEqual({ pain: undefined, soreness: undefined })
  })
})

describe('progressionAdvice', () => {
  it('is null before any score', () => {
    expect(progressionAdvice(program, [s('2027-01-01')])).toBeNull()
  })
  it('holds when the last session hurt more than 3', () => {
    expect(progressionAdvice(program, [s('2027-01-01', { painDuring: 4 })])!.hold).toBe(true)
    expect(progressionAdvice(program, [s('2027-01-01', { painDuring: 3 })])!.hold).toBe(false)
  })
  it('holds when next-morning soreness rises', () => {
    const up = [s('2027-01-01', { sorenessNextDay: 1 }), s('2027-01-02', { sorenessNextDay: 3 })]
    const down = [s('2027-01-01', { sorenessNextDay: 3 }), s('2027-01-02', { sorenessNextDay: 1 })]
    expect(progressionAdvice(program, up)!.hold).toBe(true)
    expect(progressionAdvice(program, down)!.hold).toBe(false)
  })
})

describe('gates', () => {
  it('block a gated day until its gate is cleared', () => {
    expect(gateBlocks(program, program.days[0])).toBe(false)
    expect(gateBlocks(program, program.days[2])).toBe(true)
    expect(gateBlocks({ ...program, gatesCleared: ['cleared'] }, program.days[3])).toBe(false)
  })
  it('find the same slot one week earlier', () => {
    expect(previousWeekDay(program, program.days[3])?.id).toBe('d2')
    expect(previousWeekDay(program, program.days[0])).toBeUndefined()
  })
})
