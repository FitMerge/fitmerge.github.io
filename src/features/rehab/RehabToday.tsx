import { useEffect, useState } from 'react'
import { Check, ChevronRight, Flame, PiggyBank, Play, Timer } from 'lucide-react'
import { demoFor } from '../../data/exerciseMedia'
import { getExerciseById } from '../../data/exercises'
import { todayISO } from '../../lib/date'
import { weekStrip, type LevelState, type SymmetryRow } from '../workouts/game'
import { choiceLabel } from './CoachTab'
import type { RewardPot } from '../workouts/rewardPot'
import type { Program, ProgramDay, Routine } from '../../types'
import { levelColor } from './theme'

type Props = {
  program: Program
  pot: RewardPot | null
  levels: LevelState[]
  nextDay?: ProgramDay
  nextRoutine?: Routine
  dailyRoutine?: Routine
  doneToday: boolean
  dailyDoneToday: boolean
  onStart: () => void
  onStartDaily: () => void
  onOpenMap: () => void
  /** Latest left-vs-right numbers, once a recovering side is chosen. */
  sym: SymmetryRow[]
  onOpenProgress: () => void
}

/** Rough session length: time under load plus the planned rests. */
function minutes(r: Routine): number {
  const sec = r.items.reduce((t, i) => t + i.targetSets * (40 + i.restSec), 0)
  return Math.max(5, Math.round(sec / 60 / 5) * 5)
}

function Ring({ pct, color, children }: { pct: number; color: string; children: React.ReactNode }) {
  const R = 52
  const C = 2 * Math.PI * R
  // Start empty and fill on mount, so opening the tab shows the progress land.
  const [shown, setShown] = useState(0)
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(pct))
    return () => cancelAnimationFrame(id)
  }, [pct])
  return (
    <div className="relative h-[124px] w-[124px] shrink-0">
      <svg viewBox="0 0 124 124" className="h-full w-full -rotate-90">
        <circle cx="62" cy="62" r={R} fill="none" stroke="rgba(148,163,184,.16)" strokeWidth="10" />
        <circle
          cx="62"
          cy="62"
          r={R}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - Math.min(1, shown))}
          className="rehab-ring"
          style={{ filter: `drop-shadow(0 0 6px ${color})` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  )
}

export default function RehabToday({
  program,
  pot,
  levels,
  nextDay,
  nextRoutine,
  dailyRoutine,
  doneToday,
  dailyDoneToday,
  onStart,
  onStartDaily,
  onOpenMap,
  sym,
  onOpenProgress,
}: Props) {
  const rows = sym.filter((r) => r.pct != null).slice(0, 3)
  const decision = program.decisions?.[program.decisions.length - 1]
  const current = levels.find((l) => l.status === 'current') ?? levels[levels.length - 1]
  const color = levelColor(current?.week ?? 1)
  const done = program.completedDayIds.length
  const total = program.days.length
  const thumbs = (nextRoutine?.items ?? [])
    .map((i) => ({ id: i.exerciseId, demo: demoFor(i.exerciseId), name: getExerciseById(i.exerciseId)?.name ?? '' }))
    .filter((t) => t.demo?.kind === 'gif')

  return (
    <>
      <section className="rehab-hero rehab-rise overflow-hidden rounded-3xl border border-white/10 p-4">
        <div className="flex items-center gap-4">
          <Ring pct={total ? done / total : 0} color={color.main}>
            <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">Level</span>
            <span className="text-4xl font-black leading-none text-white">{current?.week ?? 1}</span>
            <span className="mt-0.5 text-[10px] text-slate-400">
              {done}/{total}
            </span>
          </Ring>
          <div className="min-w-0 flex-1 space-y-2">
            <div>
              <p className="truncate text-lg font-extrabold leading-tight text-white">{current?.title ?? program.name}</p>
              <button type="button" onClick={onOpenMap} className="flex items-center text-xs text-slate-300">
                {current ? `${current.done} of ${current.days.length} this level` : ''} <ChevronRight size={13} />
              </button>
            </div>
            <div className="flex gap-2">
              <div className="flex flex-1 items-center gap-2 rounded-2xl bg-black/30 px-2.5 py-2">
                <Flame
                  size={22}
                  className={pot && pot.streak > 0 ? 'rehab-flicker text-orange-400' : 'text-slate-600'}
                  fill={pot && pot.streak > 0 ? 'currentColor' : 'none'}
                />
                <div className="leading-none">
                  <p className="text-xl font-black text-white">{pot?.streak ?? 0}</p>
                  <p className="text-[10px] text-slate-400">day streak</p>
                </div>
              </div>
              {pot && (
                <div className="flex flex-1 items-center gap-2 rounded-2xl bg-black/30 px-2.5 py-2">
                  <PiggyBank size={22} className="text-amber-400" />
                  <div className="leading-none">
                    <p className="text-xl font-black text-amber-300">${pot.earned}</p>
                    <p className="text-[10px] text-slate-400">of ${pot.cap}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {pot && (
          <div className="mt-4 flex justify-between">
            {weekStrip(pot.shown, todayISO(), pot.start).map((d) => (
              <div key={d.date} className="flex flex-col items-center gap-1">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold ${
                    d.state === 'done'
                      ? 'bg-amber-400 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,.55)]'
                      : d.state === 'today'
                        ? 'border-2 border-dashed border-amber-400 text-amber-300'
                        : d.state === 'missed'
                          ? 'bg-rose-500/15 text-rose-300'
                          : 'bg-white/5 text-slate-500'
                  }`}
                >
                  {d.state === 'done' ? '$' : d.letter}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {nextDay && nextRoutine ? (
        <section
          className="rehab-rise space-y-3 rounded-3xl border p-4"
          style={{ borderColor: `${color.main}55`, background: `linear-gradient(170deg, ${color.soft}, #0b1322 70%)`, animationDelay: '80ms' }}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-widest" style={{ color: color.main }}>
                {doneToday ? 'Up next' : "Today's mission"}
              </p>
              <p className="truncate text-2xl font-black leading-tight text-white">{nextDay.name}</p>
            </div>
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-black/40 px-2.5 py-1 text-xs text-slate-200">
              <Timer size={13} /> ~{minutes(nextRoutine)} min
            </span>
          </div>

          {thumbs.length > 0 && (
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
              {thumbs.map((t) => (
                <div key={t.id} className="w-[76px] shrink-0">
                  <div className="h-[76px] w-[76px] overflow-hidden rounded-2xl bg-white">
                    <img
                      src={t.demo!.url}
                      alt=""
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-contain"
                      onError={(e) => ((e.currentTarget.parentElement!.parentElement as HTMLElement).style.display = 'none')}
                    />
                  </div>
                  <p className="mt-1 line-clamp-2 text-center text-[10px] leading-tight text-slate-400">{t.name}</p>
                </div>
              ))}
            </div>
          )}

          <p className="text-xs text-slate-300">
            {nextRoutine.items.length} exercises
            {current?.focus ? (
              <>
                {' · '}
                <span className="text-slate-100">{current.focus}</span>
              </>
            ) : null}
          </p>

          <button
            type="button"
            onClick={onStart}
            className={`flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-base font-black text-slate-950 ${
              doneToday ? '' : 'rehab-shimmer'
            }`}
            style={{ background: color.main, boxShadow: `0 6px 0 ${color.dark}` }}
          >
            <Play size={18} fill="currentColor" /> {doneToday ? 'Start the next one early' : `Start ${nextDay.name}`}
          </button>
          {doneToday && (
            <p className="flex items-center justify-center gap-1.5 text-xs font-semibold text-emerald-300">
              <Check size={14} strokeWidth={3} /> Today's workout is done
              {pot ? `. $${pot.perDay} banked.` : '.'}
            </p>
          )}
        </section>
      ) : (
        <section className="rehab-rise rounded-3xl border border-amber-400/40 bg-amber-400/10 p-5 text-center">
          <p className="text-3xl">🏆</p>
          <p className="text-lg font-black text-white">Program complete</p>
          <p className="text-xs text-slate-300">Every workout is done. Go spend the pot.</p>
        </section>
      )}

      {decision && (
        <p className="rounded-2xl border border-sky-400/25 bg-sky-400/10 px-3.5 py-2.5 text-xs text-slate-200">
          <span className="font-black text-sky-300">Coach call, level {decision.week}:</span> {choiceLabel(decision.choice)}
          {decision.note ? `. ${decision.note}` : ''}
        </p>
      )}

      {rows.length > 0 && (
        <button
          type="button"
          onClick={onOpenProgress}
          className="rehab-rise block w-full space-y-2.5 rounded-2xl border border-white/10 bg-slate-900/70 p-3.5 text-left"
        >
          <span className="flex justify-between text-[11px] font-black uppercase tracking-widest text-slate-400">
            <span>Recovering side vs the other</span>
            <span>goal 90%</span>
          </span>
          {rows.map((r) => (
            <span key={r.exerciseId} className="grid grid-cols-[5.5rem_1fr_2.5rem] items-center gap-2 text-xs">
              <span className="truncate text-slate-300">{r.name}</span>
              <span className="relative h-2.5 rounded-full bg-slate-800">
                <span
                  className={`block h-full rounded-full ${r.pct! >= 90 ? 'bg-emerald-400' : 'bg-amber-400'}`}
                  style={{ width: `${Math.min(100, r.pct!)}%` }}
                />
                <span className="absolute -top-1 left-[90%] h-[18px] w-0.5 bg-white" />
              </span>
              <span className="text-right font-black text-white">{r.pct}%</span>
            </span>
          ))}
        </button>
      )}

      {dailyRoutine && (
        <button
          type="button"
          onClick={onStartDaily}
          className="rehab-rise flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-slate-900/70 p-3 text-left active:bg-slate-800"
          style={{ animationDelay: '140ms' }}
        >
          <span
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
              dailyDoneToday ? 'bg-emerald-500 text-slate-950' : 'border-2 border-dashed border-slate-500 text-slate-400'
            }`}
          >
            {dailyDoneToday ? <Check size={20} strokeWidth={3} /> : <Play size={16} fill="currentColor" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-bold text-white">{dailyRoutine.name}</span>
            <span className="block text-xs text-slate-400">
              {dailyDoneToday ? 'Done today' : `${dailyRoutine.items.length} moves · every day, rest days too`}
            </span>
          </span>
          <ChevronRight size={18} className="text-slate-500" />
        </button>
      )}
    </>
  )
}
