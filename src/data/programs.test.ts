import { describe, expect, it } from 'vitest'
import { EXERCISES } from './exercises'
import { DEMO_EXERCISE_IDS, demoFor } from './exerciseMedia'
import { MUSCLE_LABELS } from './muscles'
import { PROGRAM_TEMPLATES, isOwnerUid, visibleProgramTemplates } from './programs'

const exerciseIds = new Set(EXERCISES.map((e) => e.id))

describe('exercise library', () => {
  it('has unique ids', () => {
    expect(exerciseIds.size).toBe(EXERCISES.length)
  })

  it('uses only known muscle ids', () => {
    for (const e of EXERCISES) {
      for (const m of [...(e.primaryMuscles ?? []), ...(e.secondaryMuscles ?? [])]) {
        expect(MUSCLE_LABELS, `${e.id}: ${m}`).toHaveProperty(m)
      }
    }
  })
})

describe('exercise demos', () => {
  it('point only at exercises that exist, over https', () => {
    for (const id of DEMO_EXERCISE_IDS) {
      expect(exerciseIds.has(id), id).toBe(true)
      const d = demoFor(id)!
      expect(d.url).toMatch(/^https:\/\//)
      expect(d.credit.label.length).toBeGreaterThan(3)
      if (d.kind === 'gif') expect(d.url).toMatch(/^https:\/\/static\.exercisedb\.dev\/media\/\w+\.gif$/)
    }
    expect(demoFor('squat')).toBeUndefined()
  })
})

describe('program templates', () => {
  it('reference only exercises that exist', () => {
    for (const t of PROGRAM_TEMPLATES) {
      for (const r of t.routines) {
        for (const item of r.items) expect(exerciseIds.has(item.exerciseId), `${t.id}/${r.key}: ${item.exerciseId}`).toBe(true)
      }
    }
  })

  it('schedule only routines that exist, with no exercise repeated inside a routine', () => {
    for (const t of PROGRAM_TEMPLATES) {
      const keys = new Set(t.routines.map((r) => r.key))
      for (const d of t.schedule) expect(keys.has(d.routineKey), `${t.id}: ${d.routineKey}`).toBe(true)
      for (const r of t.routines) {
        expect(new Set(r.items.map((i) => i.exerciseId)).size, `${t.id}/${r.key}`).toBe(r.items.length)
      }
    }
  })

  it('lays out the shoulder program as 5 weeks of 5 days', () => {
    const t = PROGRAM_TEMPLATES.find((p) => p.id === 'shoulder-return-5wk')!
    expect(t.schedule).toHaveLength(25)
    for (let w = 1; w <= 5; w++) expect(t.schedule.filter((d) => d.week === w)).toHaveLength(5)
    expect(t.schedule[23].routineKey).toBe('w5-test')
  })
})

describe('owner-only programs', () => {
  // sha256('owner-uid')
  const HASH = '0c3c2a6c3f3b0f8a'
  const ownerOnlyIds = PROGRAM_TEMPLATES.filter((t) => t.ownerOnly).map((t) => t.id)

  it('are hidden unless the viewer is the owner', () => {
    expect(ownerOnlyIds.length).toBeGreaterThan(0)
    const seen = visibleProgramTemplates(false).map((t) => t.id)
    for (const id of ownerOnlyIds) expect(seen).not.toContain(id)
    expect(visibleProgramTemplates(true)).toHaveLength(PROGRAM_TEMPLATES.length)
  })

  it('recognises the owner by the hash of their uid only', async () => {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('owner-uid'))
    const hash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
    expect(await isOwnerUid('owner-uid', hash)).toBe(true)
    expect(await isOwnerUid('owner-uid', ` ${hash.toUpperCase()}\n`)).toBe(true)
    expect(await isOwnerUid('someone-else', hash)).toBe(false)
    expect(await isOwnerUid('owner-uid', HASH)).toBe(false)
  })

  it('treats nobody as the owner when nothing is configured or nobody is signed in', async () => {
    expect(await isOwnerUid('owner-uid', undefined)).toBe(false)
    expect(await isOwnerUid('', '')).toBe(false)
    expect(await isOwnerUid(null, 'abc')).toBe(false)
  })
})

describe('shoulder program equipment', () => {
  it('uses only bands, dumbbells, bodyweight, a bike, and one step-friendly calf raise', () => {
    const t = PROGRAM_TEMPLATES.find((p) => p.id === 'shoulder-return-5wk')!
    const allowed = new Set(['Band', 'Dumbbell', 'Bodyweight', 'Cardio machine'])
    const outside = new Set<string>()
    for (const r of t.routines) {
      for (const item of r.items) {
        const e = EXERCISES.find((x) => x.id === item.exerciseId)!
        if (!allowed.has(e.equipment)) outside.add(e.id)
      }
    }
    // calf-raise is filed under Machine but its note says a step works.
    expect([...outside]).toEqual(['calf-raise'])
  })
})

describe('shoulder program safeguards', () => {
  it('asks for check-ins and gates every shoulder day from week 2 on, never week 1 or lower days', () => {
    const t = PROGRAM_TEMPLATES.find((p) => p.id === 'shoulder-return-5wk')!
    expect(t.checkIn).toBe(true)
    for (const d of t.schedule) {
      const loaded = d.week >= 2 && /shoulder|test/.test(d.routineKey)
      expect(Boolean(d.gate), `${d.week} ${d.name}`).toBe(loaded)
    }
    expect(new Set(t.schedule.map((d) => d.gate).filter(Boolean)).size).toBe(1)
  })
})
