import { PROGRAM_TEMPLATES, type ProgramTemplate } from '../../data/programs'
import type { Program, ProgramDay, Routine } from '../../types'

// A started program is a copy of its template, so that it can be edited in the
// app. That copy must not freeze the plan: a rehab plan changes week to week.
// When a template ships a newer `version`, the running program can take it in
// place — exercises, sets, notes, schedule and gates are replaced, while
// everything the person has done (ticked days, logged sessions, the reward pot,
// cleared gates, the start date) is kept, because day and routine ids survive.

/** The newer template a program can move to, if any. */
export function planUpdateFor(
  program: Program,
  templates: ProgramTemplate[] = PROGRAM_TEMPLATES,
): ProgramTemplate | undefined {
  const template = templates.find((t) =>
    program.templateId ? t.id === program.templateId : t.version != null && t.name === program.name,
  )
  if (!template || template.version == null) return undefined
  return (program.templateVersion ?? 0) < template.version ? template : undefined
}

export function applyPlanUpdate(
  program: Program,
  routines: Routine[],
  template: ProgramTemplate,
  newId: () => string,
): { program: Program; routines: Routine[] } {
  const mine = new Set([...(program.routineIds ?? []), ...program.days.map((d) => d.routineId)])
  const byId = new Map(routines.map((r) => [r.id, r]))
  const used = new Set<string>()
  const routineKeys: Record<string, string> = {}
  const changed = new Map<string, Routine>()
  const added: Routine[] = []

  for (const tr of template.routines) {
    // Prefer the recorded key; programs started before keys were recorded are
    // matched by routine name instead.
    let id = program.routineKeys?.[tr.key]
    if (!id || !byId.has(id)) {
      id = [...mine].find((rid) => !used.has(rid) && byId.get(rid)?.name === tr.name)
    }
    if (id) {
      changed.set(id, { ...byId.get(id)!, name: tr.name, items: tr.items })
    } else {
      id = newId()
      added.push({ id, name: tr.name, items: tr.items, scheduleDays: tr.scheduleDays })
    }
    used.add(id)
    routineKeys[tr.key] = id
  }

  // Days keep their ids by position, so ticks and logged sessions stay attached.
  const days: ProgramDay[] = template.schedule.map((d, i) => ({
    id: program.days[i]?.id ?? newId(),
    week: d.week,
    name: d.name,
    routineId: routineKeys[d.routineKey] ?? '',
    ...(d.gate ? { gate: d.gate } : {}),
  }))
  const dayIds = new Set(days.map((d) => d.id))

  const next: Program = {
    ...program,
    days,
    completedDayIds: program.completedDayIds.filter((id) => dayIds.has(id)),
    routineIds: Object.values(routineKeys),
    routineKeys,
    templateId: template.id,
    templateVersion: template.version,
  }
  if (template.reward) next.reward = template.reward
  if (template.checkIn) next.checkIn = true

  return { program: next, routines: [...routines.map((r) => changed.get(r.id) ?? r), ...added] }
}
