import { describe, expect, it } from 'vitest'
import { rewardPot } from './rewardPot'
import type { Program, WorkoutSession } from '../../types'

const created = new Date(2027, 0, 1, 9).getTime()
const program: Program = {
  id: 'p',
  name: 'Shoulder',
  createdAt: created,
  days: [{ id: 'd1', week: 1, name: 'A', routineId: 'r-shoulder' }],
  completedDayIds: [],
  routineIds: ['r-shoulder', 'r-daily'],
  reward: { perDay: 10, cap: 350 },
}
const s = (date: string, routineId: string | undefined, extra: Partial<WorkoutSession> = {}): WorkoutSession => ({
  id: `${date}-${routineId}-${Math.random()}`,
  routineId,
  name: 'x',
  date,
  startedAt: 1,
  finishedAt: 2,
  entries: [],
  ...extra,
})

describe('rewardPot', () => {
  it('is null for a program without a reward', () => {
    expect(rewardPot({ ...program, reward: undefined }, [], '2027-01-01')).toBeNull()
  })

  it('pays once per day, for a workout or the daily routine', () => {
    const pot = rewardPot(
      program,
      [s('2027-01-01', 'r-shoulder'), s('2027-01-01', 'r-daily'), s('2027-01-02', 'r-daily')],
      '2027-01-02',
    )!
    expect(pot.earned).toBe(20)
    expect(pot.daysShownUp).toBe(2)
    expect(pot.todayDone).toBe(true)
    expect(pot.streak).toBe(2)
  })

  it('ignores other routines, unfinished sessions, and days before the program began', () => {
    const pot = rewardPot(
      program,
      [
        s('2027-01-01', 'r-other'),
        s('2027-01-01', undefined),
        s('2027-01-02', 'r-daily', { finishedAt: undefined }),
        s('2026-12-30', 'r-daily'),
        s('2027-01-09', 'r-daily'),
      ],
      '2027-01-03',
    )!
    expect(pot.earned).toBe(0)
    expect(pot.streak).toBe(0)
  })

  it('counts a program-day session even if its routine was swapped', () => {
    expect(rewardPot(program, [s('2027-01-01', 'r-edited', { programDayId: 'd1' })], '2027-01-01')!.earned).toBe(10)
  })

  it('caps at the full pot: 35 days at $10 is $350, and day 36 adds nothing', () => {
    const all = Array.from({ length: 36 }, (_, i) => s(new Date(2027, 0, 1 + i).toLocaleDateString('en-CA'), 'r-daily'))
    expect(rewardPot(program, all.slice(0, 35), '2027-02-04')!.earned).toBe(350)
    expect(rewardPot(program, all, '2027-02-05')!.earned).toBe(350)
  })

  it('keeps yesterday\'s streak alive until today is over, and forgives one missed day a week', () => {
    const sessions = [s('2027-01-01', 'r-daily'), s('2027-01-02', 'r-daily'), s('2027-01-04', 'r-daily')]
    expect(rewardPot(program, sessions.slice(0, 2), '2027-01-03')!.streak).toBe(2)
    const pot = rewardPot(program, sessions, '2027-01-04')!
    expect(pot.streak).toBe(3)
    expect(pot.earned).toBe(30)
    // A second miss inside the same week ends the run there: only Jan 4 and 6 count.
    expect(rewardPot(program, [...sessions, s('2027-01-06', 'r-daily')], '2027-01-06')!.streak).toBe(2)
  })

  it('falls back to the scheduled routines for programs installed before routineIds existed', () => {
    const old = { ...program, routineIds: undefined }
    expect(rewardPot(old, [s('2027-01-01', 'r-shoulder'), s('2027-01-02', 'r-daily')], '2027-01-02')!.earned).toBe(10)
  })

  describe('with full-session weekdays (Mon, Tue, Wed, Fri, Sat)', () => {
    const strict: Program = { ...program, reward: { perDay: 10, cap: 350, fullSessionWeekdays: [1, 2, 3, 5, 6] } }

    it('does not pay for the daily routine alone on a workout day', () => {
      // 2027-01-01 is a Friday.
      const pot = rewardPot(strict, [s('2027-01-01', 'r-daily')], '2027-01-01')!
      expect(pot.earned).toBe(0)
      expect(pot.todayDone).toBe(false)
      expect(pot.todayNeedsFullSession).toBe(true)
    })

    it('pays for a scheduled workout on a workout day', () => {
      expect(rewardPot(strict, [s('2027-01-01', 'r-shoulder'), s('2027-01-01', 'r-daily')], '2027-01-01')!.earned).toBe(10)
    })

    it('pays for the daily routine on Thursday and Sunday', () => {
      // Sun Jan 3 and Thu Jan 7.
      const pot = rewardPot(strict, [s('2027-01-03', 'r-daily'), s('2027-01-07', 'r-daily')], '2027-01-07')!
      expect(pot.earned).toBe(20)
      expect(pot.todayNeedsFullSession).toBe(false)
    })

    it('a full first week is $70: five workouts plus two rest-day routines', () => {
      const week = [
        s('2027-01-01', 'r-shoulder'), s('2027-01-02', 'r-shoulder'), s('2027-01-03', 'r-daily'),
        s('2027-01-04', 'r-shoulder'), s('2027-01-05', 'r-shoulder'), s('2027-01-06', 'r-shoulder'), s('2027-01-07', 'r-daily'),
      ]
      const pot = rewardPot(strict, week, '2027-01-07')!
      expect(pot.earned).toBe(70)
      expect(pot.streak).toBe(7)
    })
  })
})
