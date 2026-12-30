import { useMemo, useState } from 'react'
import { Check, ChevronLeft, Lock, Pencil, PiggyBank, RefreshCw } from 'lucide-react'
import Card from '../../components/Card'
import Button from '../../components/Button'
import { useWorkoutsStore } from '../../store/workouts'
import { todayISO } from '../../lib/date'
import { lastWeightForExercise, lastWeightForSide } from './utils'
import { rewardPot } from './rewardPot'
import { gateBlocks, previousWeekDay, programSessions } from './checkIn'
import CheckInCard from './CheckInCard'
import { planUpdateFor } from './planUpdate'
import { levels, milestones, nextStreakGoal, symmetry, symmetryHistory, weekStrip } from './game'
import RehabToday from '../rehab/RehabToday'
import PathMap from '../rehab/PathMap'
import BadgeGrid from '../rehab/BadgeGrid'
import { PainBars, SymmetryTrend } from '../rehab/Charts'
import StreakCalendar from '../rehab/StreakCalendar'
import MorningReminder from '../rehab/MorningReminder'
import CoachTab from '../rehab/CoachTab'
import { Flame, Map as MapIcon, Medal, MessageCircle, Sun, TrendingUp } from 'lucide-react'
import '../rehab/rehab.css'
import ProgramExtras from './ProgramExtras'
import { PROGRAM_TEMPLATES } from '../../data/programs'
import Sheet from '../../components/Sheet'
import type { ProgramDay, WorkoutSessionEntry } from '../../types'

type ProgramDetailProps = {
  programId: string
  onStartSession: () => void
  onEdit?: () => void
  /** Rehab tab layout: no back button, and the sections split across tabs. */
  dashboard?: boolean
  onDone: () => void
  /** Called with the new program's id after "start over". */
  onRestarted?: (programId: string) => void
}

type DashTab = 'today' | 'map' | 'streak' | 'progress' | 'badges' | 'plan'
const DASH_TABS: { id: DashTab; label: string; Icon: typeof Flame }[] = [
  { id: 'today', label: 'Today', Icon: Sun },
  { id: 'map', label: 'Map', Icon: MapIcon },
  { id: 'streak', label: 'Streak', Icon: Flame },
  { id: 'progress', label: 'Progress', Icon: TrendingUp },
  { id: 'badges', label: 'Badges', Icon: Medal },
  { id: 'plan', label: 'Coach', Icon: MessageCircle },
]

export default function ProgramDetail({
  programId,
  onStartSession,
  onEdit,
  onDone,
  onRestarted,
  dashboard,
}: ProgramDetailProps) {
  const [tab, setTab] = useState<DashTab>('today')
  const show = (t: DashTab) => !dashboard || tab === t
  const programs = useWorkoutsStore((s) => s.programs)
  const routines = useWorkoutsStore((s) => s.routines)
  const sessions = useWorkoutsStore((s) => s.sessions)
  const startSession = useWorkoutsStore((s) => s.startSession)
  const setActiveProgram = useWorkoutsStore((s) => s.setActiveProgram)
  const activeSessionId = useWorkoutsStore((s) => s.activeSessionId)
  const updateProgram = useWorkoutsStore((s) => s.updateProgram)
  const applyPlanUpdate = useWorkoutsStore((s) => s.applyPlanUpdate)
  const restartProgram = useWorkoutsStore((s) => s.restartProgram)
  const [confirmRestart, setConfirmRestart] = useState(false)
  const [gatedDay, setGatedDay] = useState<ProgramDay | null>(null)
  const [confirmRepeat, setConfirmRepeat] = useState<number | null>(null)
  const [shownLocked, setShownLocked] = useState<number[]>([])

  const program = programs.find((p) => p.id === programId)

  const orderedDays = useMemo(
    () => (program ? [...program.days].sort((a, b) => a.week - b.week) : []),
    [program],
  )
  const nextDay = useMemo(
    () => orderedDays.find((d) => !program!.completedDayIds.includes(d.id)),
    [orderedDays, program],
  )

  const pot = useMemo(() => (program ? rewardPot(program, sessions, todayISO()) : null), [program, sessions])

  const planUpdate = program ? planUpdateFor(program) : undefined
  const canRestart = Boolean(
    program && PROGRAM_TEMPLATES.some((t) => (program.templateId ? t.id === program.templateId : t.name === program.name)),
  )
  const levelStates = useMemo(() => (program ? levels(program) : []), [program])
  // A routine the program installed but never schedules is its short daily one.
  const dailyRoutine = program
    ? routines.find(
        (r) => (program.routineIds ?? []).includes(r.id) && !program.days.some((d) => d.routineId === r.id),
      )
    : undefined

  if (!program) {
    return (
      <div className="p-4 space-y-4">
        <p className="text-sm text-slate-400">This program is no longer available.</p>
        <Button variant="ghost" full onClick={onDone}>
          Back
        </Button>
      </div>
    )
  }

  // `countsAs` is the program day this session ticks off. Repeating last week
  // behind a gate passes none, so the gated day stays open.
  const sided = (note?: string) => Boolean(program!.checkIn && note && /\b(per|each) (side|leg|arm)\b/i.test(note))

  function startDay(day: ProgramDay, opts: { skipGate?: boolean; repeat?: boolean } = {}) {
    // A workout already in progress is resumed, never replaced: starting another
    // would strand it unfinished with no way back in.
    if (sessions.some((s) => s.id === activeSessionId && s.finishedAt == null)) {
      onStartSession()
      return
    }
    if (!opts.skipGate && !opts.repeat && gateBlocks(program!, day)) {
      setGatedDay(day)
      return
    }
    const routine = routines.find((r) => r.id === day.routineId)
    if (!routine) return
    const entries: WorkoutSessionEntry[] = routine.items.map((item) => ({
      exerciseId: item.exerciseId,
      // Programs that track recovery log single-side work as a left set and a
      // right set, so the two sides can be compared.
      sets: Array.from({ length: item.targetSets * (sided(item.note) ? 2 : 1) }, (_, i) => {
        const side = sided(item.note) ? (i % 2 === 0 ? ('L' as const) : ('R' as const)) : undefined
        return {
          reps: item.targetReps,
          weight: side
            ? lastWeightForSide(sessions, item.exerciseId, side)
            : lastWeightForExercise(sessions, item.exerciseId),
          done: false,
          ...(side ? { side } : {}),
        }
      }),
    }))
    setActiveProgram(program!.id)
    startSession({
      routineId: routine.id,
      ...(opts.repeat ? {} : { programDayId: day.id }),
      name: `${program!.name} · ${day.name}${opts.repeat ? ' (repeat)' : ''}`,
      date: todayISO(),
      startedAt: Date.now(),
      entries,
    })
    onStartSession()
  }

  function startDaily() {
    if (!dailyRoutine) return
    if (sessions.some((s) => s.id === activeSessionId && s.finishedAt == null)) return onStartSession()
    setActiveProgram(program!.id)
    startSession({
      routineId: dailyRoutine.id,
      name: `${program!.name} · ${dailyRoutine.name}`,
      date: todayISO(),
      startedAt: Date.now(),
      entries: dailyRoutine.items.map((item) => ({
        exerciseId: item.exerciseId,
        sets: Array.from({ length: item.targetSets }, () => ({
          reps: item.targetReps,
          weight: lastWeightForExercise(sessions, item.exerciseId),
          done: false,
        })),
      })),
    })
    onStartSession()
  }

  const today = todayISO()
  const scheduled = new Set(program.days.map((d) => d.routineId))
  const doneToday = sessions.some((s) => s.finishedAt != null && s.date === today && s.routineId != null && scheduled.has(s.routineId))
  const dailyDoneToday = sessions.some((s) => s.finishedAt != null && s.date === today && s.routineId === dailyRoutine?.id)

  const doneCount = program.completedDayIds.length
  function repeatWeek(week: number) {
    const ids = new Set(program!.days.filter((d) => d.week === week).map((d) => d.id))
    updateProgram(program!.id, { completedDayIds: program!.completedDayIds.filter((id) => !ids.has(id)) })
  }
  const total = program.days.length
  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0


  return (
    <div className="p-4 pb-24 space-y-4">
      {dashboard ? (
        <>
          <div className="grid grid-cols-6 gap-1 rounded-2xl bg-slate-900 p-1" role="tablist">
            {DASH_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`flex flex-col items-center gap-0.5 rounded-xl py-2 text-[10px] font-black ${
                  tab === t.id ? 'bg-white text-slate-950' : 'text-slate-400 active:bg-slate-800'
                }`}
              >
                <t.Icon size={17} />
                {t.label}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
        <button
          type="button"
          onClick={onDone}
          className="flex items-center gap-1 text-sm text-slate-400 active:text-slate-200"
        >
          <ChevronLeft size={16} /> Back
        </button>

        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-slate-100">{program.name}</h1>
            <p className="text-sm text-slate-400">
              {doneCount}/{total} workouts done
            </p>
          </div>
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              aria-label="Edit program"
              className="shrink-0 w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center text-slate-300 active:bg-slate-700"
            >
              <Pencil size={16} />
            </button>
          )}
        </div>

        <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
          <div className="h-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
        </div>
        </>
      )}

      {show('today') && (
        <>
      {planUpdate && (
        <Card className="space-y-2 border-emerald-500/40">
          <div className="flex items-center gap-2">
            <RefreshCw size={16} className="text-emerald-400" />
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-400">Plan updated</p>
          </div>
          {planUpdate.versionNote && <p className="text-sm text-slate-200">{planUpdate.versionNote}</p>}
          <p className="text-xs text-slate-400">
            Your finished workouts, reward pot and check-ins stay. Edits you made to this program's routines in the
            app are replaced.
          </p>
          <Button variant="primary" full onClick={() => applyPlanUpdate(program.id)}>
            Use the updated plan
          </Button>
        </Card>
      )}

      {dashboard && (
        <RehabToday
          program={program}
          pot={pot}
          levels={levelStates}
          nextDay={nextDay}
          nextRoutine={routines.find((r) => r.id === nextDay?.routineId)}
          dailyRoutine={dailyRoutine}
          doneToday={doneToday}
          dailyDoneToday={dailyDoneToday}
          onStart={() => nextDay && startDay(nextDay)}
          onStartDaily={startDaily}
          onOpenMap={() => setTab('map')}
          sym={symmetry(program, sessions)}
          onOpenProgress={() => setTab('progress')}
        />
      )}

      {dashboard && <MorningReminder program={program} compact />}

      {!dashboard && pot && (
        <Card className="space-y-2 border-amber-500/30">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <PiggyBank size={18} className="text-amber-400" />
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-400">Reward pot</p>
            </div>
            {pot.streak > 0 && <span className="text-xs text-slate-400">{pot.streak}-day streak</span>}
          </div>
          <p className="text-2xl font-bold text-slate-100">
            ${pot.earned} <span className="text-sm font-normal text-slate-500">of ${pot.cap}</span>
          </p>
          <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div className="h-full bg-amber-400 transition-all" style={{ width: `${(pot.earned / pot.cap) * 100}%` }} />
          </div>
          <div className="flex justify-between">
            {weekStrip(pot.shown, todayISO(), pot.start).map((d) => (
              <div key={d.date} className="flex flex-col items-center gap-1">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold ${
                    d.state === 'done'
                      ? 'bg-amber-400 text-slate-950'
                      : d.state === 'today'
                        ? 'border border-amber-400 text-amber-300'
                        : d.state === 'missed'
                          ? 'bg-slate-800 text-rose-300'
                          : 'bg-slate-800 text-slate-500'
                  }`}
                >
                  {d.state === 'done' ? '$' : d.letter}
                </span>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-400">
            {pot.earned >= pot.cap
              ? 'Pot is full. Go spend it on something fun.'
              : pot.todayDone
                ? `Today's $${pot.perDay} is banked.`
                : pot.todayNeedsFullSession
                  ? `Today's $${pot.perDay} is waiting: finish today's full workout.`
                  : `Today's $${pot.perDay} is waiting: rest day, so the daily routine earns it.`}
          </p>
        </Card>
      )}

      <CheckInCard programId={program.id} />

      {!dashboard && nextDay && (
        <Card className="bg-gradient-to-br from-emerald-500/15 to-slate-900 border-emerald-500/30 space-y-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-400">Up next</p>
            <p className="text-lg font-bold text-slate-100">{nextDay.name}</p>
            <p className="text-xs text-slate-400">
              {program.levels?.[nextDay.week - 1]
                ? `Level ${nextDay.week} · ${program.levels[nextDay.week - 1].title}`
                : `Week ${nextDay.week}`}
            </p>
            {program.levels?.[nextDay.week - 1] && (
              <p className="mt-2 rounded-lg bg-slate-900/60 p-2 text-xs text-slate-200">
                <span className="font-semibold text-emerald-400">Focus: </span>
                {program.levels[nextDay.week - 1].focus}
              </p>
            )}
          </div>
          <Button variant="primary" full onClick={() => startDay(nextDay)}>
            Start workout
          </Button>
        </Card>
      )}

      {!dashboard && !nextDay && (
        <Card className="text-center space-y-1">
          <p className="text-sm font-semibold text-emerald-400">Program complete 🎉</p>
          <p className="text-xs text-slate-400">Nice work — every workout is done.</p>
        </Card>
      )}

      {!dashboard && dailyRoutine && (
        <Card className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-slate-100">{dailyRoutine.name}</p>
            <p className="text-xs text-slate-500">Every day, including rest days</p>
          </div>
          <Button variant="ghost" onClick={startDaily}>
            Start
          </Button>
        </Card>
      )}
        </>
      )}

      {dashboard && tab === 'map' && (
        <PathMap
          program={program}
          routines={routines}
          sessions={sessions}
          levels={levelStates}
          nextDay={nextDay}
          onStart={startDay}
          onRepeatWeek={repeatWeek}
        />
      )}

      {dashboard && tab === 'streak' && (
        <>
          <StreakCalendar program={program} pot={pot} sessions={sessions} dailyRoutine={dailyRoutine} onStartDaily={startDaily} />
          <MorningReminder program={program} />
        </>
      )}

      {dashboard && tab === 'badges' && (
        <>
          <BadgeGrid
            badges={milestones(program, sessions, pot)}
            next={nextStreakGoal(program, sessions)}
            onMark={(id, date) => {
              const next = { ...(program.selfBadges ?? {}) }
              if (date) next[id] = date
              else delete next[id]
              updateProgram(program.id, { selfBadges: next })
            }}
          />
          <section className="rehab-rise space-y-1.5 rounded-3xl bg-emerald-400/10 p-4 text-sm text-slate-200">
            <p className="text-lg font-black text-emerald-300">Program total</p>
            <p className="flex justify-between">
              <span>Workouts done</span>
              <b>
                {doneCount} of {program.days.length}
              </b>
            </p>
            <p className="flex justify-between">
              <span>Days shown up</span>
              <b>{pot?.daysShownUp ?? 0}</b>
            </p>
            {pot && (
              <p className="flex justify-between">
                <span>Banked</span>
                <b className="text-amber-300">
                  ${pot.earned} of ${pot.cap}
                </b>
              </p>
            )}
          </section>
        </>
      )}

      {dashboard && tab === 'plan' && <CoachTab program={program} pot={pot} levels={levelStates} onRepeatWeek={repeatWeek} />}

      {!dashboard &&
        levelStates.map((level) => {
        const hidden = level.status === 'locked' && !shownLocked.includes(level.week)
        return (
          <div key={level.week} className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="flex items-center gap-1.5 text-sm font-semibold text-slate-200">
                  {level.status === 'locked' && <Lock size={13} className="text-slate-500" />}
                  {level.status === 'complete' && <Check size={14} className="text-emerald-400" strokeWidth={3} />}
                  {level.title ? `Level ${level.week} · ${level.title}` : `Week ${level.week}`}
                </h2>
                <p className="text-xs text-slate-500">
                  {level.done} of {level.days.length} done
                  {level.status === 'locked' ? ` · unlocks after level ${level.week - 1}` : ''}
                </p>
              </div>
              {level.done > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (confirmRepeat !== level.week) return setConfirmRepeat(level.week)
                    const ids = new Set(level.days.map((d) => d.id))
                    updateProgram(program.id, {
                      completedDayIds: program.completedDayIds.filter((id) => !ids.has(id)),
                    })
                    setConfirmRepeat(null)
                  }}
                  className="shrink-0 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs text-slate-300 active:bg-slate-700"
                >
                  {confirmRepeat === level.week ? 'Tap again to repeat' : 'Repeat week'}
                </button>
              )}
            </div>
            {hidden ? (
              <button
                type="button"
                onClick={() => setShownLocked([...shownLocked, level.week])}
                className="w-full rounded-xl border border-dashed border-slate-700 py-3 text-xs text-slate-500 active:bg-slate-800/40"
              >
                Locked. Show the workouts anyway
              </button>
            ) : (
              <div className="space-y-2">
                {level.days.map((day) => {
                  const done = program.completedDayIds.includes(day.id)
                  const isNext = nextDay?.id === day.id
                  const routine = routines.find((r) => r.id === day.routineId)
                  return (
                    <Card key={day.id} className={`flex items-center gap-3 ${isNext ? 'border-emerald-500/40' : ''}`}>
                      <div
                        className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                          done ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {done ? <Check size={16} strokeWidth={3} /> : <span className="text-xs">{day.week}</span>}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-100">{day.name}</p>
                        <p className="truncate text-xs text-slate-500">
                          {routine?.name ?? 'Missing routine'}
                          {done ? ' · done' : ''}
                        </p>
                      </div>
                      {!done && (
                        <Button variant={isNext ? 'primary' : 'ghost'} onClick={() => startDay(day)}>
                          Start
                        </Button>
                      )}
                    </Card>
                  )
                })}
              </div>
            )}
          </div>
        )
        })}

      {dashboard && tab === 'progress' && (
        <>
          <SymmetryTrend points={symmetryHistory(program, sessions)} />
          <PainBars
            values={programSessions(program, sessions)
              .filter((s) => s.painDuring != null)
              .map((s) => ({ date: s.date, pain: s.painDuring! }))}
          />
        </>
      )}
      {show('progress') && <ProgramExtras program={program} pot={pot} section="progress" hideMilestones={dashboard} />}
      {!dashboard && <ProgramExtras program={program} pot={pot} section="plan" />}

      {show('plan') && canRestart && onRestarted && (
        <div className="space-y-1.5 pt-2">
          <button
            type="button"
            onClick={() => {
              if (!confirmRestart) return setConfirmRestart(true)
              const id = restartProgram(program.id)
              setConfirmRestart(false)
              if (id) onRestarted(id)
            }}
            className={`w-full rounded-xl py-3 text-sm font-medium ${
              confirmRestart ? 'bg-rose-500/20 text-rose-200' : 'bg-slate-800/60 text-slate-400'
            }`}
          >
            {confirmRestart ? 'Tap again to erase and start over' : 'Start over from day one'}
          </button>
          <p className="text-center text-[11px] text-slate-500">
            Erases this program's logged sessions, check-ins and reward pot, then starts the latest plan fresh.
          </p>
        </div>
      )}

      <Sheet open={gatedDay != null} onClose={() => setGatedDay(null)} title="Before you add load">
        {gatedDay && (
          <div className="space-y-3 p-1">
            <p className="text-sm text-slate-200">Week {gatedDay.week} adds load. Confirm this first:</p>
            <p className="rounded-xl bg-slate-800/60 p-3 text-sm font-medium text-slate-100">{gatedDay.gate}</p>
            <Button
              variant="primary"
              full
              onClick={() => {
                const day = gatedDay
                updateProgram(program.id, { gatesCleared: [...(program.gatesCleared ?? []), day.gate!] })
                setGatedDay(null)
                startDay(day, { skipGate: true })
              }}
            >
              Yes, I have the go-ahead
            </Button>
            {previousWeekDay(program, gatedDay) && (
              <Button
                variant="ghost"
                full
                onClick={() => {
                  const prev = previousWeekDay(program, gatedDay)!
                  setGatedDay(null)
                  startDay(prev, { repeat: true })
                }}
              >
                Not yet. Repeat week {gatedDay.week - 1} today
              </Button>
            )}
            <p className="text-xs text-slate-500">You will only be asked this once.</p>
          </div>
        )}
      </Sheet>
    </div>
  )
}
