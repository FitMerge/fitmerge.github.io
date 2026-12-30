import { useState } from 'react'
import { Check, CheckSquare, Dumbbell, Footprints, Gift, Lock, Play, RotateCcw, Square, Trophy } from 'lucide-react'
import { PAIN_HOLD_ABOVE } from '../workouts/checkIn'
import type { LevelState } from '../workouts/game'
import type { Program, ProgramDay, Routine, WorkoutSession } from '../../types'
import { levelColor } from './theme'

type Props = {
  program: Program
  routines: Routine[]
  sessions: WorkoutSession[]
  levels: LevelState[]
  nextDay?: ProgramDay
  onStart: (day: ProgramDay) => void
  onRepeatWeek: (week: number) => void
}

// Sideways offset of each stop, so the stops wind down the screen like a trail.
const SWAY = [0, 46, 78, 46, 0, -46, -78, -46]

/** What the plan itself asks for before the next level: the safety rules are the
 * unlock conditions. A guide, not a lock; any stop can still be started. */
function unlockRules(program: Program, sessions: WorkoutSession[], prev: LevelState, next: LevelState) {
  const prevIds = new Set(prev.days.map((d) => d.id))
  const done = sessions.filter((s) => s.finishedAt != null && s.programDayId != null && prevIds.has(s.programDayId))
  const pains = done.filter((s) => s.painDuring != null)
  const sores = done.filter((s) => s.sorenessNextDay != null)
  const gates = [...new Set(next.days.map((d) => d.gate).filter((g): g is string => !!g))]
  const rules: { label: string; ok: boolean }[] = []
  if (gates.length > 0) {
    rules.push({ label: 'Doctor or PT says OK to add load', ok: gates.every((g) => (program.gatesCleared ?? []).includes(g)) })
  }
  rules.push({
    label: `Pain stayed at ${PAIN_HOLD_ABOVE} or less`,
    ok: pains.length > 0 && pains.every((s) => s.painDuring! <= PAIN_HOLD_ABOVE && s.painKind !== 'sharp' && s.painKind !== 'site'),
  })
  rules.push({
    label: 'No worse the next morning',
    ok: sores.length > 0 && sores.every((s) => s.sorenessNextDay! <= PAIN_HOLD_ABOVE),
  })
  rules.push({ label: `All ${prev.days.length} workouts done (${prev.done} of ${prev.days.length})`, ok: prev.done >= prev.days.length })
  return rules
}

export default function PathMap({ program, routines, sessions, levels, nextDay, onStart, onRepeatWeek }: Props) {
  const [open, setOpen] = useState<string | null>(nextDay?.id ?? null)
  const [confirmRepeat, setConfirmRepeat] = useState<number | null>(null)
  let step = 0

  return (
    <div className="space-y-6">
      {levels.map((level, li) => {
        const c = levelColor(level.week)
        const locked = level.status === 'locked'
        const prev = levels[li - 1]
        const rules = locked && prev?.status === 'current' ? unlockRules(program, sessions, prev, level) : null
        return (
          <section key={level.week} className="space-y-4">
            <div
              className="flex items-center justify-between gap-3 rounded-2xl p-3.5"
              style={{
                background: locked ? 'rgba(30,41,59,.6)' : c.main,
                boxShadow: locked ? 'none' : `0 5px 0 ${c.dark}`,
                color: locked ? '#94a3b8' : '#04121f',
              }}
            >
              <div className="min-w-0">
                <p className="text-[11px] font-black uppercase tracking-widest opacity-75">
                  Level {level.week} · {level.done}/{level.days.length}
                </p>
                <p className="truncate text-lg font-black leading-tight">{level.title ?? `Week ${level.week}`}</p>
                {level.focus && !locked && <p className="mt-0.5 text-xs font-medium opacity-80">{level.focus}</p>}
                {locked && <p className="mt-0.5 text-xs">Finish level {level.week - 1} to unlock</p>}
              </div>
              {locked ? (
                <Lock size={22} className="shrink-0" />
              ) : level.done > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    if (confirmRepeat !== level.week) return setConfirmRepeat(level.week)
                    onRepeatWeek(level.week)
                    setConfirmRepeat(null)
                  }}
                  className="flex shrink-0 items-center gap-1 rounded-xl bg-black/20 px-2.5 py-2 text-[11px] font-bold"
                >
                  <RotateCcw size={13} /> {confirmRepeat === level.week ? 'Tap again' : 'Repeat'}
                </button>
              ) : null}
            </div>

            {rules && (
              <div className="rounded-2xl border border-white/10 bg-slate-900 p-3.5">
                <p className="text-[11px] font-black uppercase tracking-widest text-slate-400">To unlock</p>
                <ul className="mt-2 space-y-2">
                  {rules.map((r) => (
                    <li key={r.label} className="flex items-center gap-2.5 text-sm">
                      {r.ok ? (
                        <CheckSquare size={18} className="shrink-0 text-emerald-400" />
                      ) : (
                        <Square size={18} className="shrink-0 text-slate-600" />
                      )}
                      <span className={r.ok ? 'text-slate-100' : 'text-slate-400'}>{r.label}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-col items-center gap-5">
              {level.days.map((day) => {
                const x = SWAY[step++ % SWAY.length]
                const done = program.completedDayIds.includes(day.id)
                const isNext = nextDay?.id === day.id
                const routine = routines.find((r) => r.id === day.routineId)
                const isTest = /test/i.test(day.name)
                const isLower = /lower/i.test(day.name)
                const Icon = done ? Check : isTest ? Trophy : locked && !isNext ? Lock : isLower ? Footprints : Dumbbell
                const lit = done || isNext
                return (
                  <div key={day.id} className="flex w-full flex-col items-center">
                    <div className={`relative ${isNext ? 'mt-8' : ''}`} style={{ transform: `translateX(${x}px)` }}>
                      {isNext && (
                        <>
                          <span className="rehab-pulse absolute inset-0 rounded-full" style={{ background: c.main }} />
                          <span
                            className="rehab-float absolute -top-9 left-1/2 -ml-8 w-16 rounded-xl bg-white py-1 text-center text-[11px] font-black text-slate-900 shadow-lg"
                          >
                            START
                          </span>
                        </>
                      )}
                      <button
                        type="button"
                        aria-label={`${day.name}${done ? ', done' : ''}`}
                        onClick={() => setOpen(open === day.id ? null : day.id)}
                        className="rehab-node relative flex items-center justify-center rounded-full"
                        style={
                          {
                            width: isNext ? 78 : 66,
                            height: isNext ? 78 : 66,
                            background: lit ? c.main : '#1e293b',
                            color: lit ? '#04121f' : '#64748b',
                            boxShadow: `0 6px 0 ${lit ? c.dark : '#0f172a'}`,
                            '--edge': lit ? c.dark : '#0f172a',
                          } as React.CSSProperties
                        }
                      >
                        <Icon size={isNext ? 32 : 26} strokeWidth={done ? 3.5 : 2.25} />
                      </button>
                    </div>

                    {open === day.id && (
                      <div className="rehab-pop mt-4 w-full rounded-2xl border border-white/10 bg-slate-900 p-3.5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-base font-black text-white">{day.name}</p>
                            <p className="truncate text-xs text-slate-400">
                              {routine ? `${routine.items.length} exercises · ${routine.name}` : 'Missing routine'}
                            </p>
                          </div>
                          {done ? (
                            <span className="flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300">
                              <Check size={14} strokeWidth={3} /> Done
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onStart(day)}
                              className="flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-black text-slate-950"
                              style={{ background: c.main, boxShadow: `0 4px 0 ${c.dark}` }}
                            >
                              <Play size={14} fill="currentColor" /> Start
                            </button>
                          )}
                        </div>
                        {locked && !done && (
                          <p className="mt-2 text-[11px] text-slate-500">
                            This level is still locked. You can start it anyway if that is the plan.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}

              {/* Each level ends on a reward stop. */}
              <div
                className={`flex h-14 w-14 items-center justify-center rounded-2xl ${
                  level.status === 'complete' ? 'rehab-pop bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-600'
                }`}
                style={{ transform: `translateX(${SWAY[step++ % SWAY.length]}px) rotate(-6deg)` }}
                title={`Level ${level.week} reward`}
              >
                {level.week === levels.length ? <Trophy size={26} /> : <Gift size={26} />}
              </div>
            </div>
          </section>
        )
      })}
    </div>
  )
}
