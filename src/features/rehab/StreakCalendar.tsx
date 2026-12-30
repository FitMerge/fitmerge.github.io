import { Check, Flame, Play, Snowflake } from 'lucide-react'
import { getExerciseById } from '../../data/exercises'
import { addDays, todayISO, weekdayIndex } from '../../lib/date'
import { programSessions } from '../workouts/checkIn'
import { streakWithSkip } from '../workouts/game'
import type { RewardPot } from '../workouts/rewardPot'
import type { Program, Routine, WorkoutSession } from '../../types'

type Props = {
  program: Program
  pot: RewardPot | null
  sessions: WorkoutSession[]
  dailyRoutine?: Routine
  onStartDaily: () => void
}

const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
/** Monday = 0, whatever weekdayIndex uses for Sunday. */
const mondayIndex = (iso: string) => (weekdayIndex(iso) + 6) % 7

type Cell = { date: string; state: 'done' | 'skip' | 'missed' | 'today' | 'ahead' | 'before'; daily: boolean }

/** The whole program as a calendar: every day you showed up, the one free miss
 * a week, and today's short routine as a checklist. */
export default function StreakCalendar({ program, pot, sessions, dailyRoutine, onStartDaily }: Props) {
  const today = todayISO()
  const mine = programSessions(program, sessions)
  const shown = pot?.shown ?? new Set(mine.map((s) => s.date))
  const start = pot?.start ?? mine[0]?.date ?? today
  const weeks = Math.max(1, ...program.days.map((d) => d.week))
  const dailyDates = new Set(mine.filter((s) => s.routineId === dailyRoutine?.id).map((s) => s.date))
  const dailyStreak = streakWithSkip(dailyDates, today)

  // Lay the program out from the Monday of its first week.
  const gridStart = addDays(start, -mondayIndex(start))
  const cells: Cell[] = []
  for (let i = 0; i < weeks * 7; i++) {
    const date = addDays(gridStart, i)
    let state: Cell['state']
    if (date < start) state = 'before'
    else if (shown.has(date)) state = 'done'
    else if (date === today) state = 'today'
    else if (date > today) state = 'ahead'
    else state = 'missed'
    cells.push({ date, state, daily: dailyDates.has(date) })
  }
  // The first miss in each week is the free skip day.
  for (let w = 0; w < weeks; w++) {
    const firstMiss = cells.slice(w * 7, w * 7 + 7).find((c) => c.state === 'missed')
    if (firstMiss) firstMiss.state = 'skip'
  }
  const thisWeek = cells.filter((c) => c.date >= addDays(today, -mondayIndex(today)) && c.date <= addDays(today, 6 - mondayIndex(today)))
  const skipUsed = thisWeek.find((c) => c.state === 'skip')

  // Today's short routine, ticked from the session logged today (if any).
  const todays = sessions.filter((s) => s.date === today && s.routineId === dailyRoutine?.id).pop()
  const moveDone = (exerciseId: string) => {
    const e = todays?.entries.find((x) => x.exerciseId === exerciseId)
    return !!e && e.sets.length > 0 && e.sets.every((s) => s.done)
  }
  const allDone = !!todays?.finishedAt

  return (
    <>
      <section className="rehab-hero rehab-rise flex items-center gap-4 rounded-3xl border border-white/10 p-4">
        <Flame
          size={64}
          className={(pot?.streak ?? 0) > 0 ? 'rehab-flicker shrink-0 text-orange-400' : 'shrink-0 text-slate-600'}
          fill={(pot?.streak ?? 0) > 0 ? 'currentColor' : 'none'}
        />
        <div className="min-w-0 flex-1">
          <p className="text-5xl font-black leading-none text-white">{pot?.streak ?? streakWithSkip(shown, today)}</p>
          <p className="text-sm font-bold text-orange-300">day streak</p>
          <p className="mt-1 text-xs text-slate-300">
            {shown.size} of {weeks * 7} days shown up
            {pot ? ` · $${pot.earned} banked` : ''}
          </p>
        </div>
      </section>

      <section className="rehab-rise space-y-3 rounded-3xl border border-white/10 bg-slate-900/70 p-4">
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {LETTERS.map((l, i) => (
            <span key={i} className="text-[10px] font-bold text-slate-500">
              {l}
            </span>
          ))}
          {cells.map((c) => (
            <div
              key={c.date}
              title={c.date}
              className={`relative flex aspect-square items-center justify-center rounded-xl text-xs font-black ${
                c.state === 'done'
                  ? 'bg-amber-400 text-slate-950 shadow-[0_0_10px_rgba(251,191,36,.45)]'
                  : c.state === 'skip'
                    ? 'bg-sky-400/15 text-sky-300'
                    : c.state === 'missed'
                      ? 'bg-rose-500/15 text-rose-300'
                      : c.state === 'today'
                        ? 'border-2 border-dashed border-amber-400 text-amber-300'
                        : c.state === 'before'
                          ? 'text-slate-700'
                          : 'bg-white/5 text-slate-500'
              }`}
            >
              {c.state === 'skip' ? <Snowflake size={14} /> : Number(c.date.slice(8))}
              {c.daily && <span className="absolute bottom-1 h-1 w-1 rounded-full bg-emerald-400" />}
            </div>
          ))}
        </div>
        <p className="text-[11px] text-slate-500">
          <span className="text-amber-300">■</span> showed up · <span className="text-sky-300">■</span> free skip ·{' '}
          <span className="text-rose-300">■</span> missed · <span className="text-emerald-400">●</span> daily routine done
        </p>
      </section>

      <section className="rehab-rise flex items-center gap-3 rounded-2xl border border-sky-400/25 bg-sky-400/10 p-3.5">
        <Snowflake size={26} className="shrink-0 text-sky-300" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-black text-white">{skipUsed ? '0 skip days left this week' : '1 skip day left this week'}</p>
          <p className="text-xs text-slate-300">
            One free miss a week keeps the streak alive.{skipUsed ? ' Already used.' : ''} A missed day still earns no money.
          </p>
        </div>
      </section>

      {dailyRoutine && (
        <section className="rehab-rise space-y-3 rounded-3xl border border-white/10 bg-slate-900/70 p-4">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-lg font-black text-white">Today's {dailyRoutine.items.length}</p>
              <p className="text-xs text-slate-400">10 minutes, every day, rest days too</p>
            </div>
            <span className="rounded-full bg-emerald-400/15 px-2.5 py-1 text-xs font-bold text-emerald-300">
              {dailyStreak}-day run
            </span>
          </div>
          <ul className="space-y-2">
            {dailyRoutine.items.map((it) => {
              const done = allDone || moveDone(it.exerciseId)
              return (
                <li key={it.exerciseId} className="flex items-center gap-3">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                      done ? 'bg-emerald-400 text-slate-950' : 'border-2 border-slate-600'
                    }`}
                  >
                    {done && <Check size={15} strokeWidth={3.5} />}
                  </span>
                  <span className={`flex-1 truncate text-sm ${done ? 'text-slate-400 line-through' : 'text-slate-100'}`}>
                    {getExerciseById(it.exerciseId)?.name ?? it.exerciseId}
                  </span>
                  <span className="shrink-0 text-xs text-slate-500">
                    {it.targetSets} × {it.targetReps}
                  </span>
                </li>
              )
            })}
          </ul>
          {!allDone && (
            <button
              type="button"
              onClick={onStartDaily}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-400 py-3.5 text-sm font-black text-slate-950"
              style={{ boxShadow: '0 5px 0 #047857' }}
            >
              <Play size={16} fill="currentColor" /> {todays ? 'Carry on' : 'Start the daily routine'}
            </button>
          )}
        </section>
      )}
    </>
  )
}
