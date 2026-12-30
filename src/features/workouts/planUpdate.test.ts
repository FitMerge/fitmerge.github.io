import { describe, expect, it } from 'vitest'
import type { ProgramTemplate } from '../../data/programs'
import type { Program, Routine } from '../../types'
import { applyPlanUpdate, planUpdateFor } from './planUpdate'

const item = (exerciseId: string) => ({ exerciseId, targetSets: 3, targetReps: 10, restSec: 60 })
const template = (version: number, over: Partial<ProgramTemplate> = {}): ProgramTemplate => ({
  id: 't',
  name: 'Plan',
  goal: 'g',
  level: 'Beginner',
  daysPerWeek: 2,
  weeks: 2,
  description: '',
  version,
  routines: [
    { key: 'a', name: 'A', items: [item('new-move')] },
    { key: 'b', name: 'B', items: [item('squat')] },
  ],
  schedule: [
    { week: 1, name: 'Day 1', routineKey: 'a' },
    { week: 1, name: 'Day 2', routineKey: 'b' },
    { week: 2, name: 'Day 3', routineKey: 'a', gate: 'ok?' },
  ],
  ...over,
})

const routines: Routine[] = [
  { id: 'ra', name: 'A', items: [item('old-move')] },
  { id: 'other', name: 'A', items: [item('untouched')] },
]
const program: Program = {
  id: 'p',
  name: 'Plan',
  createdAt: 123,
  days: [
    { id: 'd1', week: 1, name: 'Day 1', routineId: 'ra' },
    { id: 'd2', week: 1, name: 'Old day 2', routineId: 'ra' },
  ],
  completedDayIds: ['d1'],
  routineIds: ['ra'],
  gatesCleared: ['ok?'],
}

let n = 0
const newId = () => `new${++n}`

describe('planUpdateFor', () => {
  it('offers a newer version, by id or (for older programs) by name', () => {
    expect(planUpdateFor(program, [template(2)])?.version).toBe(2)
    expect(planUpdateFor({ ...program, templateId: 't', templateVersion: 1 }, [template(2)])?.version).toBe(2)
  })
  it('offers nothing when current, unversioned, or unrelated', () => {
    expect(planUpdateFor({ ...program, templateId: 't', templateVersion: 2 }, [template(2)])).toBeUndefined()
    expect(planUpdateFor(program, [template(2, { version: undefined })])).toBeUndefined()
    expect(planUpdateFor({ ...program, name: 'Mine' }, [template(2)])).toBeUndefined()
  })
})

describe('applyPlanUpdate', () => {
  const out = applyPlanUpdate(program, routines, template(2), newId)
  it('keeps progress, ids, start date and cleared gates', () => {
    expect(out.program.createdAt).toBe(123)
    expect(out.program.completedDayIds).toEqual(['d1'])
    expect(out.program.gatesCleared).toEqual(['ok?'])
    expect(out.program.days.slice(0, 2).map((d) => d.id)).toEqual(['d1', 'd2'])
  })
  it('replaces exercises in place and adds what is new', () => {
    expect(out.routines.find((r) => r.id === 'ra')!.items[0].exerciseId).toBe('new-move')
    expect(out.routines.find((r) => r.id === 'other')!.items[0].exerciseId).toBe('untouched')
    const b = out.routines.find((r) => r.name === 'B')!
    expect(out.program.days[1]).toMatchObject({ name: 'Day 2', routineId: b.id })
    expect(out.program.days[2]).toMatchObject({ week: 2, gate: 'ok?', routineId: 'ra' })
    expect(out.program.templateVersion).toBe(2)
  })
  it('is stable when applied again', () => {
    const again = applyPlanUpdate(out.program, out.routines, template(3), newId)
    expect(again.routines).toHaveLength(out.routines.length)
    expect(again.program.days.map((d) => d.id)).toEqual(out.program.days.map((d) => d.id))
  })
})
