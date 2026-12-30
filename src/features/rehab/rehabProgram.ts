import type { Program } from '../../types'

/** The running program that tracks recovery (check-ins on), preferring the
 * active one. This is what the Rehab tab shows, and why the tab exists. */
export function rehabProgram(programs: Program[], activeProgramId?: string): Program | undefined {
  const rehab = programs.filter((p) => p.checkIn)
  return rehab.find((p) => p.id === activeProgramId) ?? rehab[rehab.length - 1]
}
