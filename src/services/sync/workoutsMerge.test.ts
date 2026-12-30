import { describe, expect, it } from 'vitest'
import { mergeWorkouts } from './storeAdapters'

const session = (id: string, extra: object = {}) => ({ id, name: id, date: '2027-01-01', startedAt: 1, entries: [], ...extra })
const side = (over: object = {}) => ({ routines: [], sessions: [], programs: [], removed: {}, garminRecords: [], ...over })

describe('mergeWorkouts', () => {
  it('unions items that exist on one side only', () => {
    const out = mergeWorkouts(side({ sessions: [session('a')] }), side({ sessions: [session('b')] }))
    expect((out.sessions as { id: string }[]).map((s) => s.id).sort()).toEqual(['a', 'b'])
  })

  it('keeps the copy changed most recently, whichever side holds it', () => {
    const stale = session('a', { updatedAt: 10 })
    const fresh = session('a', { updatedAt: 20, painDuring: 2 })
    expect(mergeWorkouts(side({ sessions: [stale] }), side({ sessions: [fresh] })).sessions).toEqual([fresh])
    expect(mergeWorkouts(side({ sessions: [fresh] }), side({ sessions: [stale] })).sessions).toEqual([fresh])
  })

  it('keeps the local copy when neither side has a change stamp', () => {
    const local = session('a', { name: 'local' })
    expect(mergeWorkouts(side({ sessions: [local] }), side({ sessions: [session('a')] })).sessions).toEqual([local])
  })

  it('does not bring back something deleted on another device', () => {
    const stale = side({ programs: [{ id: 'p', updatedAt: 5 }], sessions: [session('s')], routines: [{ id: 'r' }] })
    const cloud = side({ removed: { p: 9, s: 9, r: 9 } })
    const out = mergeWorkouts(stale, cloud)
    expect(out.programs).toEqual([])
    expect(out.sessions).toEqual([])
    expect(out.routines).toEqual([])
    expect(out.removed).toEqual({ p: 9, s: 9, r: 9 })
  })

  it('keeps an item changed after its deletion stamp, and reads old documents with no removed list', () => {
    const out = mergeWorkouts(side({ sessions: [session('s', { updatedAt: 12 })] }), { sessions: [], removed: { s: 9 } })
    expect((out.sessions as unknown[]).length).toBe(1)
    expect(mergeWorkouts(side({ sessions: [session('a')] }), { sessions: [session('b')] }).removed).toEqual({})
  })
})
