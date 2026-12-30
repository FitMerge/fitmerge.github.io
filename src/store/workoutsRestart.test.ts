import { beforeEach, describe, expect, it } from 'vitest'
import { PROGRAM_TEMPLATES } from '../data/programs'
import type { Routine, WorkoutSession } from '../types'
import { useWorkoutsStore } from './workouts'

const template = PROGRAM_TEMPLATES.find((t) => t.id === 'shoulder-return-5wk')!
const store = () => useWorkoutsStore.getState()
const otherRoutine: Routine = { id: 'other-routine', name: 'My own routine', items: [] }

const install = () => {
  const id = store().installProgramTemplate(template)
  return store().programs.find((p) => p.id === id)!
}

const session = (startedAt: number, extra: Partial<WorkoutSession>): Omit<WorkoutSession, 'id'> => ({
  name: 'x',
  date: '2027-01-04',
  startedAt,
  finishedAt: startedAt + 1,
  entries: [],
  ...extra,
})

beforeEach(() => {
  useWorkoutsStore.setState({
    routines: [otherRoutine],
    sessions: [],
    programs: [],
    activeProgramId: undefined,
    activeSessionId: undefined,
    restTimer: undefined,
  })
})

describe('restartProgram', () => {
  it('wipes the program, its routines and sessions, and installs it fresh', () => {
    const old = install()
    const day = old.days[0]
    store().addSession(session(old.createdAt + 10, { name: 'mine', programDayId: day.id, routineId: day.routineId }))
    store().addSession(session(old.createdAt + 20, { name: 'daily', routineId: old.routineKeys!.daily }))
    store().addSession(session(old.createdAt + 30, { name: 'unrelated', routineId: otherRoutine.id }))
    store().completeProgramDay(day.id)

    const newId = store().restartProgram(old.id)

    expect(newId).toBeDefined()
    expect(newId).not.toBe(old.id)
    expect(store().programs.map((p) => p.id)).toEqual([newId])
    expect(store().activeProgramId).toBe(newId)
    expect(store().sessions.map((s) => s.name)).toEqual(['unrelated'])

    const oldRoutineIds = new Set(old.routineIds)
    expect(store().routines.some((r) => oldRoutineIds.has(r.id))).toBe(false)
    expect(store().routines).toContainEqual(otherRoutine)
    expect(store().routines).toHaveLength(1 + template.routines.length)

    const fresh = store().programs[0]
    expect(fresh.days).toHaveLength(25)
    expect(fresh.completedDayIds).toEqual([])
    expect(fresh.checkIn).toBe(true)
    expect(fresh.levels).toHaveLength(5)
    expect(fresh.templateVersion).toBe(template.version)
  })

  it('keeps sessions logged before the program started', () => {
    const old = install()
    store().addSession(session(old.createdAt - 1000, { name: 'history', routineId: old.routineKeys!.daily }))
    store().restartProgram(old.id)
    expect(store().sessions.map((s) => s.name)).toEqual(['history'])
  })

  it('clears an in-progress workout that belonged to the program', () => {
    const old = install()
    store().startSession(session(old.createdAt + 10, { programDayId: old.days[0].id, finishedAt: undefined }))
    store().startRestTimer(60)
    store().restartProgram(old.id)
    expect(store().sessions).toEqual([])
    expect(store().activeSessionId).toBeUndefined()
    expect(store().restTimer).toBeUndefined()
  })

  it('leaves an unrelated in-progress workout running', () => {
    const old = install()
    const active = store().startSession(session(old.createdAt + 10, { routineId: otherRoutine.id, finishedAt: undefined }))
    store().restartProgram(old.id)
    expect(store().activeSessionId).toBe(active)
  })

  it('does nothing for an unknown id or a program with no template', () => {
    const custom = store().addProgram({ name: 'Custom', days: [] })
    expect(store().restartProgram('missing')).toBeUndefined()
    expect(store().restartProgram(custom)).toBeUndefined()
    expect(store().programs.map((p) => p.id)).toEqual([custom])
    expect(store().routines).toEqual([otherRoutine])
  })
})

describe('applyPlanUpdate', () => {
  it('brings an older program to the latest version, keeping progress', () => {
    const installed = install()
    store().completeProgramDay(installed.days[0].id)
    store().addSession(session(installed.createdAt + 10, { programDayId: installed.days[0].id }))
    store().updateProgram(installed.id, { templateVersion: 1, levels: undefined, recoveringSide: 'L' })
    store().updateRoutine(installed.routineKeys!.daily, { items: [] })
    const sessions = store().sessions

    store().applyPlanUpdate(installed.id)

    const next = store().programs[0]
    expect(next.id).toBe(installed.id)
    expect(next.templateVersion).toBe(template.version)
    expect(next.days.map((d) => d.id)).toEqual(installed.days.map((d) => d.id))
    expect(next.completedDayIds).toEqual([installed.days[0].id])
    expect(next.recoveringSide).toBe('L')
    expect(next.levels).toHaveLength(5)
    expect(next.routineKeys).toEqual(installed.routineKeys)
    expect(store().routines).toHaveLength(1 + template.routines.length)
    const daily = store().routines.find((r) => r.id === installed.routineKeys!.daily)!
    expect(daily.items).toEqual(template.routines.find((r) => r.key === 'daily')!.items)
    expect(store().routines).toContainEqual(otherRoutine)
    expect(store().sessions).toEqual(sessions)
  })

  it('does nothing when the program is already current or unknown', () => {
    const installed = install()
    const { programs, routines } = store()
    store().applyPlanUpdate(installed.id)
    store().applyPlanUpdate('missing')
    expect(store().programs).toBe(programs)
    expect(store().routines).toBe(routines)
  })
})
