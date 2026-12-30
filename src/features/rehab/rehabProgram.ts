import type { Program } from '../../types'

/** The running program that tracks recovery (check-ins on), preferring the
 * active one. This is what the Rehab tab shows, and why the tab exists. */
export function rehabProgram(programs: Program[], activeProgramId?: string): Program | undefined {
  const rehab = programs.filter((p) => p.checkIn)
  return rehab.find((p) => p.id === activeProgramId) ?? rehab[rehab.length - 1]
}

/** True when a session was started from this program (a scheduled day or its daily routine). */
export function isRehabSession(program: Program | undefined, session: { routineId?: string } | undefined): boolean {
  if (!program || !session?.routineId) return false
  return (program.routineIds ?? []).includes(session.routineId) || program.days.some((d) => d.routineId === session.routineId)
}
