import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Calculator, Info, MoreVertical, Repeat, Trash2, Trophy } from 'lucide-react'
import Card from '../../components/Card'
import Button from '../../components/Button'
import Sheet from '../../components/Sheet'
import ExercisePicker from './ExercisePicker'
import ExerciseDetailSheet from './ExerciseDetailSheet'
import SwapExerciseSheet from './SwapExerciseSheet'
import PlateCalculatorSheet from './PlateCalculatorSheet'
import SetRow from './SetRow'
import RestTimerBar from './RestTimerBar'
import { useWorkoutsStore } from '../../store/workouts'
import { useSettingsStore } from '../../store/settings'
import { demoFor } from '../../data/exerciseMedia'
import { getExerciseById } from '../../data/exercises'
import { epley1RM } from '../progress/utils'
import {
  DEFAULT_REST_SEC,
  formatElapsed,
  isWorkingSet,
  lastWeightForExercise,
  lifetimeTonnage,
  previousSessionSets,
  priorBest1RM,
  priorBestSetVolume,
  priorBestWeight,
  totalSetsDone,
  totalVolume,
  weightUnitLabel,
} from './utils'
import { crossedMilestone, detectPRs, type PRBars } from './prDetect'
import PRToast, { type PRCelebration } from './PRToast'
import { beepCountdown, beepDone, primeAudio, vibrate } from '../../lib/beep'
import type { ReactNode } from 'react'
import type { Exercise, SetLog, WorkoutSessionEntry } from '../../types'

type ActiveSessionProps = {
  sessionId: string
  onExit: () => void
  /** Rehab sessions: one exercise on screen at a time, with a big demo, one
   * button to tick the next set, and an always-there "It hurts". */
  focus?: boolean
}

export default function ActiveSession({ sessionId, onExit, focus }: ActiveSessionProps) {
  const sessions = useWorkoutsStore((s) => s.sessions)
  const routines = useWorkoutsStore((s) => s.routines)
  const updateSession = useWorkoutsStore((s) => s.updateSession)
  const removeSession = useWorkoutsStore((s) => s.removeSession)
  const setActiveSessionId = useWorkoutsStore((s) => s.setActiveSessionId)
  const completeProgramDay = useWorkoutsStore((s) => s.completeProgramDay)
  const rest = useWorkoutsStore((s) => s.restTimer)
  const startRestTimer = useWorkoutsStore((s) => s.startRestTimer)
  const addRestTime = useWorkoutsStore((s) => s.addRestTime)
  const clearRestTimer = useWorkoutsStore((s) => s.clearRestTimer)
  const units = useSettingsStore((s) => s.units)
  const restTimerSound = useSettingsStore((s) => s.restTimerSound)
  const setRestTimerSound = useSettingsStore((s) => s.setRestTimerSound)

  const session = sessions.find((s) => s.id === sessionId)
  const routine = useMemo(
    () => (session?.routineId ? routines.find((r) => r.id === session.routineId) : undefined),
    [routines, session?.routineId],
  )

  const [now, setNow] = useState(() => Date.now())
  const [pickerOpen, setPickerOpen] = useState(false)
  const [finishOpen, setFinishOpen] = useState(false)
  const [oneAtATime, setOneAtATime] = useState(!!focus)
  // -1 follows the first exercise that still has sets left.
  const [focusPick, setFocusPick] = useState(-1)
  const [hurtOpen, setHurtOpen] = useState(false)
  const [detailId, setDetailId] = useState<string | null>(null)
  // When set, the comparable-swap sheet is open for this exercise.
  const [swapId, setSwapId] = useState<string | null>(null)
  // Exercise ids whose action row / note editor is expanded.
  const [expandedActions, setExpandedActions] = useState<Set<string>>(() => new Set())
  const [plateWeight, setPlateWeight] = useState<number | null>(null)
  const [prCelebration, setPrCelebration] = useState<PRCelebration | null>(null)
  // Guards the rest-timer alert so it dings exactly once per timer, and gives each
  // PR celebration a unique id. lastCountdownSecond stops a 3/2/1 blip repeating.
  // Both are seeded from the timer's actual state so that coming back to a rest
  // that already finished while you were on another page does not re-ring it.
  const restAlerted = useRef(rest !== undefined && rest.endsAt <= Date.now())
  const lastCountdownSecond = useRef<number | null>(null)
  const prSeq = useRef(0)

  // One clock for the page: the elapsed header and the rest countdown are both
  // read off it, and both are differences against a stored timestamp, so a tick
  // that is late (or missing entirely, while the app is backgrounded) costs
  // nothing but a stale pixel until the next one lands.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  const restSecondsLeft = rest ? Math.ceil((rest.endsAt - now) / 1000) : null

  // Waking from a backgrounded tab: catch the display up immediately instead of
  // showing the pre-suspend value until the next interval tick.
  useEffect(() => {
    const wake = () => setNow(Date.now())
    document.addEventListener('visibilitychange', wake)
    window.addEventListener('focus', wake)
    return () => {
      document.removeEventListener('visibilitychange', wake)
      window.removeEventListener('focus', wake)
    }
  }, [])

  // 3-2-1 countdown blips, then the higher "go" tone + buzz at zero (if sound on).
  useEffect(() => {
    if (restSecondsLeft === null) return
    const s = restSecondsLeft
    if (s > 3) lastCountdownSecond.current = null // reset so +15s re-arms the countdown
    if (restTimerSound && (s === 3 || s === 2 || s === 1) && lastCountdownSecond.current !== s) {
      lastCountdownSecond.current = s
      beepCountdown()
    }
    if (s <= 0 && !restAlerted.current) {
      restAlerted.current = true
      if (restTimerSound) {
        beepDone()
        vibrate([120, 60, 120])
      }
    }
  }, [restSecondsLeft, restTimerSound])

  // Per-exercise reference data: previous session's sets (ghost hints) and the
  // est-1RM bar a new set must clear to count as a personal record.
  const prevByExercise = useMemo(() => {
    const map: Record<string, SetLog[] | null> = {}
    for (const e of session?.entries ?? []) {
      map[e.exerciseId] = previousSessionSets(sessions, e.exerciseId, session?.id)
    }
    return map
  }, [sessions, session?.entries, session?.id])

  const priorBestByExercise = useMemo(() => {
    const map: Record<string, number> = {}
    for (const e of session?.entries ?? []) {
      map[e.exerciseId] = priorBest1RM(sessions, e.exerciseId, session?.id)
    }
    return map
  }, [sessions, session?.entries, session?.id])

  // All-time bars (weight / est-1RM / best-set volume) a completed set must beat
  // to trigger a personal-record celebration.
  const priorBarsByExercise = useMemo(() => {
    const map: Record<string, PRBars> = {}
    for (const e of session?.entries ?? []) {
      map[e.exerciseId] = {
        best1rm: priorBest1RM(sessions, e.exerciseId, session?.id),
        bestWeight: priorBestWeight(sessions, e.exerciseId, session?.id),
        bestVolume: priorBestSetVolume(sessions, e.exerciseId, session?.id),
      }
    }
    return map
  }, [sessions, session?.entries, session?.id])

  // Lifetime tonnage per exercise from finished sessions — the base a milestone
  // (10k, 25k, 50k…) is measured against as you complete sets.
  const lifetimeBaseByExercise = useMemo(() => {
    const map: Record<string, number> = {}
    for (const e of session?.entries ?? []) {
      map[e.exerciseId] = lifetimeTonnage(sessions, e.exerciseId, session?.id)
    }
    return map
  }, [sessions, session?.entries, session?.id])

  // Exercises where this session's best working set beats the previous all-time best.
  const prSet = useMemo(() => {
    const map: Record<string, number> = {} // exerciseId -> set index of the PR set
    for (const e of session?.entries ?? []) {
      const prior = priorBestByExercise[e.exerciseId] ?? 0
      if (prior <= 0) continue
      let bestIdx = -1
      let bestVal = prior
      e.sets.forEach((s, i) => {
        if (!isWorkingSet(s)) return
        const est = epley1RM(s.weight, s.reps)
        if (est > bestVal) {
          bestVal = est
          bestIdx = i
        }
      })
      if (bestIdx >= 0) map[e.exerciseId] = bestIdx
    }
    return map
  }, [session?.entries, priorBestByExercise])

  const newPRs = useMemo(() => {
    return Object.entries(prSet).map(([exerciseId, idx]) => {
      const entry = session?.entries.find((e) => e.exerciseId === exerciseId)
      const set = entry?.sets[idx]
      return {
        name: getExerciseById(exerciseId)?.name ?? 'Exercise',
        weight: set?.weight ?? 0,
        reps: set?.reps ?? 0,
      }
    })
  }, [prSet, session?.entries])

  if (!session) {
    return (
      <div className="p-4 space-y-4">
        <p className="text-sm text-slate-400">This workout session is no longer available.</p>
        <Button variant="ghost" full onClick={onExit}>
          Back to workouts
        </Button>
      </div>
    )
  }

  function restSecFor(exerciseId: string): number {
    const item = routine?.items.find((it) => it.exerciseId === exerciseId)
    return item?.restSec ?? DEFAULT_REST_SEC
  }

  function patchEntries(next: WorkoutSessionEntry[]) {
    updateSession(session!.id, { entries: next })
  }

  function patchSet(exerciseId: string, setIdx: number, patch: Partial<SetLog>) {
    // Entering a weight cascades to the later sets you haven't completed yet, so
    // you don't re-type the same load for every set of an exercise.
    const cascadeWeight = 'weight' in patch ? (patch.weight as number) : undefined
    patchEntries(
      session!.entries.map((e) =>
        e.exerciseId === exerciseId
          ? {
              ...e,
              sets: e.sets.map((s, i) => {
                if (i === setIdx) return { ...s, ...patch }
                // Left and right are loaded separately, so a weight only carries
                // down to later sets on the same side.
                if (cascadeWeight !== undefined && i > setIdx && !s.done && s.side === e.sets[setIdx]?.side) {
                  return { ...s, weight: cascadeWeight }
                }
                return s
              }),
            }
          : e,
      ),
    )
  }

  function addSet(exerciseId: string) {
    const entry = session!.entries.find((e) => e.exerciseId === exerciseId)
    const last = entry?.sets[entry.sets.length - 1]
    const routineItem = routine?.items.find((it) => it.exerciseId === exerciseId)
    const make = (from: SetLog | undefined, side?: 'L' | 'R'): SetLog => ({
      reps: from?.reps ?? routineItem?.targetReps ?? 10,
      weight: from?.weight ?? lastWeightForExercise(sessions, exerciseId),
      done: false,
      ...(side ? { side } : {}),
    })
    // Sided work adds a left and a right set together, each copying its own side.
    const lastOf = (side: 'L' | 'R') => [...(entry?.sets ?? [])].reverse().find((s) => s.side === side)
    const added = last?.side ? [make(lastOf('L'), 'L'), make(lastOf('R'), 'R')] : [make(last)]
    patchEntries(
      session!.entries.map((e) => (e.exerciseId === exerciseId ? { ...e, sets: [...e.sets, ...added] } : e)),
    )
  }

  function addExerciseEntry(exercise: Exercise) {
    if (session!.entries.some((e) => e.exerciseId === exercise.id)) return
    const weight = lastWeightForExercise(sessions, exercise.id)
    const newEntry: WorkoutSessionEntry = {
      exerciseId: exercise.id,
      sets: Array.from({ length: 3 }, () => ({ reps: 10, weight, done: false })),
    }
    patchEntries([...session!.entries, newEntry])
  }

  // Swap an exercise for a comparable one, keeping its logged sets in place.
  function swapExercise(fromId: string, exercise: Exercise) {
    if (fromId !== exercise.id && !session!.entries.some((e) => e.exerciseId === exercise.id)) {
      patchEntries(session!.entries.map((e) => (e.exerciseId === fromId ? { ...e, exerciseId: exercise.id } : e)))
    }
  }

  function moveEntry(exerciseId: string, dir: -1 | 1) {
    const idx = session!.entries.findIndex((e) => e.exerciseId === exerciseId)
    const target = idx + dir
    if (idx < 0 || target < 0 || target >= session!.entries.length) return
    const next = [...session!.entries]
    ;[next[idx], next[target]] = [next[target], next[idx]]
    patchEntries(next)
  }

  function removeEntry(exerciseId: string) {
    patchEntries(session!.entries.filter((e) => e.exerciseId !== exerciseId))
  }

  function setEntryNote(exerciseId: string, note: string) {
    patchEntries(
      session!.entries.map((e) => (e.exerciseId === exerciseId ? { ...e, note: note || undefined } : e)),
    )
  }

  function toggleActions(exerciseId: string) {
    setExpandedActions((prev) => {
      const next = new Set(prev)
      if (next.has(exerciseId)) next.delete(exerciseId)
      else next.add(exerciseId)
      return next
    })
  }

  function handleCheckedOn(exerciseId: string, setIdx: number) {
    // Start the rest timer, and prime audio now (this is a user gesture) so the
    // end-of-rest ding is allowed to play later.
    const total = restSecFor(exerciseId)
    restAlerted.current = false
    lastCountdownSecond.current = null
    primeAudio()
    startRestTimer(total)
    checkForPRs(exerciseId, setIdx)
  }

  // Celebrate when the just-completed set beats a personal record — bars are the
  // max of all-time history and what's already been hit earlier this session.
  function checkForPRs(exerciseId: string, setIdx: number) {
    const entry = session!.entries.find((e) => e.exerciseId === exerciseId)
    const set = entry?.sets[setIdx]
    if (!entry || !set || (set.type && set.type !== 'normal')) return
    const priors = priorBarsByExercise[exerciseId] ?? { best1rm: 0, bestWeight: 0, bestVolume: 0 }
    // Fold in the best already logged earlier this session so escalating sets each
    // celebrate a genuinely new record rather than re-firing.
    const bars: PRBars = { ...priors }
    entry.sets.forEach((s, i) => {
      if (i === setIdx || !s.done || !isWorkingSet(s)) return
      bars.best1rm = Math.max(bars.best1rm, epley1RM(s.weight, s.reps))
      bars.bestWeight = Math.max(bars.bestWeight, s.weight)
      bars.bestVolume = Math.max(bars.bestVolume, s.weight * s.reps)
    })
    const hits = detectPRs(set.weight, set.reps, bars)

    // Lifetime-tonnage milestone: does completing this set push the exercise's
    // all-time total across a round number (10k, 25k, 50k…)?
    let sessionDoneVolume = 0
    entry.sets.forEach((s, i) => {
      if (i !== setIdx && isWorkingSet(s)) sessionDoneVolume += s.weight * s.reps
    })
    const before = (lifetimeBaseByExercise[exerciseId] ?? 0) + sessionDoneVolume
    const milestone = crossedMilestone(before, before + set.weight * set.reps)
    if (milestone) hits.push({ kind: 'milestone', value: milestone })

    if (hits.length > 0) {
      setPrCelebration({ id: ++prSeq.current, exerciseName: getExerciseById(exerciseId)?.name ?? 'Exercise', hits })
      vibrate(60)
    }
  }

  function finishSession() {
    updateSession(session!.id, { finishedAt: Date.now() })
    if (session!.programDayId) completeProgramDay(session!.programDayId)
    setActiveSessionId(undefined)
    onExit()
  }

  function discardSession() {
    removeSession(session!.id)
    setActiveSessionId(undefined)
    onExit()
  }

  const elapsedMs = now - session.startedAt
  const setsDone = totalSetsDone(session)
  const volume = totalVolume(session)
  const totalSets = session.entries.reduce((n, e) => n + e.sets.length, 0)
  const progressPct = totalSets > 0 ? Math.round((setsDone / totalSets) * 100) : 0

  const entryCount = session.entries.length
  const firstOpen = session.entries.findIndex((e) => e.sets.some((s) => !s.done))
  const focusIdx = Math.min(entryCount - 1, focusPick >= 0 ? focusPick : firstOpen >= 0 ? firstOpen : entryCount - 1)
  const focusEntry = oneAtATime ? session.entries[focusIdx] : undefined
  const focusDemo = focusEntry ? demoFor(focusEntry.exerciseId) : undefined
  const focusNextSet = focusEntry ? focusEntry.sets.findIndex((s) => !s.done) : -1
  const focusIsLast = focusIdx >= entryCount - 1

  function focusAdvance() {
    if (!focusEntry) return
    if (focusNextSet >= 0) {
      patchSet(focusEntry.exerciseId, focusNextSet, { done: true })
      handleCheckedOn(focusEntry.exerciseId, focusNextSet)
    } else if (focusIsLast) setFinishOpen(true)
    else setFocusPick(focusIdx + 1)
  }

  function flagHurt() {
    if (!focusEntry) return
    updateSession(session!.id, { hurt: [...new Set([...(session!.hurt ?? []), focusEntry.exerciseId])] })
    setHurtOpen(true)
  }

  return (
    <div className="p-4 pb-24 space-y-4">
      <header className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-slate-100 truncate">{session.name}</h1>
            <p className="text-xs text-slate-400 tabular-nums">
              {formatElapsed(elapsedMs)} · {setsDone}/{totalSets} sets ·{' '}
              {Math.round(volume).toLocaleString()} {weightUnitLabel(units)}
            </p>
          </div>
          <Button variant="primary" onClick={() => setFinishOpen(true)}>
            Finish
          </Button>
        </div>
        {focus && entryCount > 0 && (
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-300">
              {oneAtATime ? `Exercise ${focusIdx + 1} of ${entryCount}` : `${entryCount} exercises`}
            </span>
            <button type="button" onClick={() => setOneAtATime(!oneAtATime)} className="font-semibold text-emerald-400">
              {oneAtATime ? 'Show the whole list' : 'One at a time'}
            </button>
          </div>
        )}
        <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-emerald-500 transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      {focusEntry && focusDemo && (
        <button
          type="button"
          onClick={() => setDetailId(focusEntry.exerciseId)}
          className="block w-full overflow-hidden rounded-3xl bg-white"
          aria-label="Open the full guide"
        >
          {focusDemo.kind === 'video' ? (
            <video src={focusDemo.url} autoPlay muted loop playsInline className="mx-auto h-56 object-contain" />
          ) : (
            <img
              key={focusDemo.url}
              src={focusDemo.url}
              alt=""
              referrerPolicy="no-referrer"
              onError={(e) => ((e.currentTarget.parentElement as HTMLElement).style.display = 'none')}
              className="mx-auto h-56 object-contain"
            />
          )}
          <span className="block bg-slate-900 py-1.5 text-[11px] text-slate-400">Tap for the full guide</span>
        </button>
      )}

      <div className="space-y-3">
        {session.entries.length === 0 ? (
          <p className="text-sm text-slate-500">No exercises yet. Add one to get started.</p>
        ) : (
          session.entries.map((entry, entryIdx) => {
            const exercise = getExerciseById(entry.exerciseId)
            const prevSets = prevByExercise[entry.exerciseId] ?? null
            const prIdx = prSet[entry.exerciseId]
            const actionsOpen = expandedActions.has(entry.exerciseId)
            const topWeight = Math.max(0, ...entry.sets.map((s) => s.weight))
            const routineNote = routine?.items.find((it) => it.exerciseId === entry.exerciseId)?.note
            const displayNote = entry.note ?? routineNote
            if (focusEntry && entryIdx !== focusIdx) return null
            return (
              <Card key={entry.exerciseId}>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <button
                    type="button"
                    onClick={() => setDetailId(entry.exerciseId)}
                    className="flex min-w-0 items-center gap-1.5 text-left"
                  >
                    {!focusEntry && demoFor(entry.exerciseId)?.kind === 'gif' && (
                      <img
                        src={demoFor(entry.exerciseId)!.url}
                        alt=""
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={(e) => (e.currentTarget.style.display = 'none')}
                        className="mr-1 h-11 w-11 shrink-0 rounded-xl bg-white object-contain"
                      />
                    )}
                    <h3 className="truncate text-sm font-semibold text-slate-100">
                      {exercise?.name ?? 'Unknown exercise'}
                    </h3>
                    <Info size={13} className="shrink-0 text-slate-500" />
                  </button>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-xs text-slate-500 tabular-nums">
                      {entry.sets.filter((s) => s.done).length}/{entry.sets.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleActions(entry.exerciseId)}
                      aria-label="Exercise options"
                      className={`flex h-7 w-7 items-center justify-center rounded-full ${
                        actionsOpen ? 'bg-slate-700 text-slate-200' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      <MoreVertical size={15} />
                    </button>
                  </div>
                </div>

                {actionsOpen && (
                  <div className="mb-2 space-y-2 rounded-lg bg-slate-800/50 p-2">
                    <div className="flex flex-wrap gap-1.5">
                      <ActionBtn icon={<ArrowUp size={13} />} label="Up" disabled={entryIdx === 0} onClick={() => moveEntry(entry.exerciseId, -1)} />
                      <ActionBtn icon={<ArrowDown size={13} />} label="Down" disabled={entryIdx === session.entries.length - 1} onClick={() => moveEntry(entry.exerciseId, 1)} />
                      <ActionBtn icon={<Repeat size={13} />} label="Swap" onClick={() => setSwapId(entry.exerciseId)} />
                      <ActionBtn icon={<Calculator size={13} />} label="Plates" onClick={() => setPlateWeight(topWeight)} />
                      <ActionBtn icon={<Trash2 size={13} />} label="Remove" danger onClick={() => removeEntry(entry.exerciseId)} />
                    </div>
                    <input
                      type="text"
                      value={entry.note ?? ''}
                      onChange={(e) => setEntryNote(entry.exerciseId, e.target.value)}
                      placeholder="Add a note (form cue, tweak…)"
                      className="w-full rounded-lg bg-slate-900 px-2.5 py-2 text-xs text-slate-200 placeholder:text-slate-600 outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                )}

                {displayNote && !actionsOpen && (
                  <p className="mb-2 rounded-md bg-slate-800/40 px-2 py-1 text-[11px] italic text-slate-400">
                    {displayNote}
                  </p>
                )}

                <div className="grid grid-cols-[2rem_1fr_1fr_1fr_2.25rem] gap-1.5 px-0.5 pb-1 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                  <span className="text-center">Set</span>
                  <span className="text-center">Prev</span>
                  <span className="text-center">{weightUnitLabel(units)}</span>
                  <span className="text-center">Reps</span>
                  <span />
                </div>
                <div className="divide-y divide-slate-800">
                  {entry.sets.map((set, idx) => (
                    <SetRow
                      key={idx}
                      index={idx}
                      set={set}
                      units={units}
                      previous={
                        set.side
                          ? prevSets?.filter((p) => p.side === set.side)[
                              entry.sets.slice(0, idx).filter((s) => s.side === set.side).length
                            ]
                          : prevSets?.[idx]
                      }
                      isPR={prIdx === idx}
                      onChange={(patch) => patchSet(entry.exerciseId, idx, patch)}
                      onCheckedOn={() => handleCheckedOn(entry.exerciseId, idx)}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => addSet(entry.exerciseId)}
                  className="w-full mt-2 rounded-lg bg-slate-800 active:bg-slate-700 py-2 text-xs font-medium text-slate-300"
                >
                  + Add set
                </button>
              </Card>
            )
          })
        )}

        {focusEntry && (
          <div className="space-y-2">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={flagHurt}
                className="flex-1 rounded-2xl border border-rose-400/40 bg-rose-500/10 py-4 text-sm font-black text-rose-300"
              >
                It hurts
              </button>
              <button
                type="button"
                onClick={focusAdvance}
                className="flex-[2] rounded-2xl bg-emerald-400 py-4 text-base font-black text-slate-950"
                style={{ boxShadow: '0 6px 0 #047857' }}
              >
                {focusNextSet >= 0
                  ? `Set ${focusNextSet + 1}${focusEntry.sets[focusNextSet].side ? ` ${focusEntry.sets[focusNextSet].side}` : ''} done`
                  : focusIsLast
                    ? 'Finish session'
                    : 'Next exercise'}
              </button>
            </div>
            <div className="flex justify-between text-xs font-semibold text-slate-400">
              <button type="button" disabled={focusIdx === 0} onClick={() => setFocusPick(focusIdx - 1)} className="py-2 disabled:opacity-30">
                ‹ Previous
              </button>
              <button type="button" disabled={focusIsLast} onClick={() => setFocusPick(focusIdx + 1)} className="py-2 disabled:opacity-30">
                Skip ahead ›
              </button>
            </div>
          </div>
        )}

        {!session.routineId && (
          <Button variant="ghost" full onClick={() => setPickerOpen(true)}>
            + Add exercise
          </Button>
        )}
      </div>

      {rest && restSecondsLeft !== null && (
        <RestTimerBar
          secondsLeft={restSecondsLeft}
          totalSeconds={rest.totalSeconds}
          soundOn={restTimerSound}
          onToggleSound={() => {
            primeAudio()
            setRestTimerSound(!restTimerSound)
          }}
          onAddTime={() => {
            restAlerted.current = false
            addRestTime(15)
          }}
          onSkip={() => clearRestTimer()}
        />
      )}

      <ExercisePicker open={pickerOpen} onClose={() => setPickerOpen(false)} onPick={addExerciseEntry} />

      <SwapExerciseSheet
        open={swapId !== null}
        fromExerciseId={swapId}
        onClose={() => setSwapId(null)}
        onSwap={(exercise) => {
          if (swapId) swapExercise(swapId, exercise)
          setSwapId(null)
        }}
      />

      <PRToast celebration={prCelebration} units={units} onDone={() => setPrCelebration(null)} />

      <ExerciseDetailSheet exerciseId={detailId} onClose={() => setDetailId(null)} rehab={focus} />

      <Sheet open={hurtOpen} onClose={() => setHurtOpen(false)} title="Stop and check">
        <div className="space-y-3">
          <p className="text-sm text-slate-300">
            Flagged. A dull working ache at 3 or under is expected. Sharp or pinpoint pain at the injury means stop this
            move.
          </p>
          <Button variant="ghost" full onClick={() => setHurtOpen(false)}>
            It's an ache. Ease off and carry on
          </Button>
          <Button
            variant="primary"
            full
            onClick={() => {
              if (focusEntry) setEntryNote(focusEntry.exerciseId, 'Stopped: it hurt')
              if (!focusIsLast) setFocusPick(focusIdx + 1)
              setHurtOpen(false)
            }}
          >
            Skip this move
          </Button>
          <Button
            variant="danger"
            full
            onClick={() => {
              setHurtOpen(false)
              setFinishOpen(true)
            }}
          >
            End the session here
          </Button>
        </div>
      </Sheet>

      <PlateCalculatorSheet
        open={plateWeight !== null}
        onClose={() => setPlateWeight(null)}
        initialWeight={plateWeight ?? undefined}
      />

      <Sheet open={finishOpen} onClose={() => setFinishOpen(false)} title="Finish workout?">
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-slate-800/60 py-3">
              <p className="text-lg font-bold text-slate-100 tabular-nums">{formatElapsed(elapsedMs)}</p>
              <p className="text-xs text-slate-500">Duration</p>
            </div>
            <div className="rounded-xl bg-slate-800/60 py-3">
              <p className="text-lg font-bold text-slate-100">{setsDone}</p>
              <p className="text-xs text-slate-500">Sets done</p>
            </div>
            <div className="rounded-xl bg-slate-800/60 py-3">
              <p className="text-lg font-bold text-slate-100">{Math.round(volume)}</p>
              <p className="text-xs text-slate-500">Volume ({weightUnitLabel(units)})</p>
            </div>
          </div>

          {newPRs.length > 0 && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-amber-300">
                <Trophy size={15} /> {newPRs.length} new personal record{newPRs.length > 1 ? 's' : ''}!
              </p>
              <ul className="mt-1.5 space-y-0.5">
                {newPRs.map((pr, i) => (
                  <li key={i} className="text-xs text-slate-300">
                    <span className="font-medium text-slate-100">{pr.name}</span> · {pr.weight} ×{' '}
                    {pr.reps} {weightUnitLabel(units)}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <Button variant="primary" full onClick={finishSession}>
            Confirm finish
          </Button>
          <Button variant="ghost" full onClick={() => setFinishOpen(false)}>
            Keep going
          </Button>
          <Button variant="danger" full onClick={discardSession}>
            Discard workout
          </Button>
        </div>
      </Sheet>
    </div>
  )
}

function ActionBtn({
  icon,
  label,
  onClick,
  disabled,
  danger,
}: {
  icon: ReactNode
  label: string
  onClick: () => void
  disabled?: boolean
  danger?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium disabled:opacity-30 ${
        danger ? 'bg-red-500/15 text-red-400' : 'bg-slate-700/70 text-slate-200'
      }`}
    >
      {icon}
      {label}
    </button>
  )
}
