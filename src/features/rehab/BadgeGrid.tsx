import { useState } from 'react'
import {
  ArrowBigUp, ArrowUpFromLine, Coins, Crown, Dumbbell, Flame, Footprints, Hand, Lock, LockOpen, Moon, Scale, Smile, Star, Trophy,
} from 'lucide-react'
import { isoToLabel, todayISO } from '../../lib/date'
import type { Milestone } from '../workouts/game'

function iconFor(id: string) {
  if (id === 'first') return Footprints
  if (id.startsWith('run')) return Flame
  if (id === 'level5') return Trophy
  if (id.startsWith('level')) return Star
  if (id.startsWith('pot')) return Coins
  if (id === 'calm5') return Smile
  if (id === 'cleared') return LockOpen
  if (id === 'self-sleep') return Moon
  if (id === 'self-overhead') return ArrowUpFromLine
  if (id === 'self-pushup') return ArrowBigUp
  if (id === 'self-pullup') return Dumbbell
  if (id === 'sym-one') return Scale
  if (id === 'sym-all') return Trophy
  return Crown
}

const isRecovery = (id: string) => id === 'calm5' || id === 'cleared' || id.startsWith('self-') || id.startsWith('sym-')

type Props = {
  badges: Milestone[]
  next?: { label: string; have: number; need: number }
  /** Mark or clear a hand-marked badge. */
  onMark: (id: string, date: string | null) => void
}

/** Milestones as two walls of medals: recovery moments first (some marked by
 * hand), then showing up. Lit when earned, a dim outline until then. */
export default function BadgeGrid({ badges, next, onMark }: Props) {
  const [picked, setPicked] = useState<string | null>(null)
  const [justEarned, setJustEarned] = useState<string | null>(null)
  const earned = badges.filter((b) => b.earned).length
  const groups = [
    { title: 'Getting function back', hint: 'Tap a dashed one with a hand the day it happens.', list: badges.filter((b) => isRecovery(b.id)) },
    { title: 'Showing up', hint: '', list: badges.filter((b) => !isRecovery(b.id)) },
  ]
  const open = badges.find((b) => b.id === picked)

  return (
    <section className="rehab-rise space-y-4 rounded-3xl border border-white/10 bg-slate-900/70 p-4">
      <div className="flex items-end justify-between">
        <p className="text-lg font-black text-white">Milestones</p>
        <p className="text-xs text-slate-400">
          <span className="text-base font-black text-amber-300">{earned}</span> of {badges.length}
        </p>
      </div>

      {groups.map((g) => (
        <div key={g.title} className="space-y-3">
          <div>
            <p className="text-[11px] font-black uppercase tracking-widest text-slate-400">{g.title}</p>
            {g.hint && <p className="text-[11px] text-slate-500">{g.hint}</p>}
          </div>
          <div className="grid grid-cols-4 gap-x-2 gap-y-4">
            {g.list.map((b) => {
              const Icon = iconFor(b.id)
              const medal = (
                <>
                  <div
                    className={`relative flex h-14 w-14 items-center justify-center rounded-full ${
                      b.earned
                        ? `bg-gradient-to-b ${isRecovery(b.id) ? 'from-emerald-300 to-emerald-500 text-emerald-950 shadow-[0_0_18px_rgba(52,211,153,.5)]' : 'from-amber-300 to-amber-500 text-amber-950 shadow-[0_0_18px_rgba(251,191,36,.5)]'} ${justEarned === b.id ? 'rehab-pop' : ''}`
                        : `border-2 border-dashed ${b.manual ? 'border-emerald-500/60 text-emerald-500/70' : 'border-slate-700 text-slate-700'}`
                    }`}
                  >
                    <Icon size={24} fill={b.earned ? 'currentColor' : 'none'} fillOpacity={0.25} />
                    {!b.earned && (
                      <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-slate-800 text-slate-400">
                        {b.manual ? <Hand size={11} /> : <Lock size={11} />}
                      </span>
                    )}
                  </div>
                  <span className={`text-[10px] leading-tight ${b.earned ? 'font-semibold text-slate-100' : 'text-slate-500'}`}>
                    {b.label}
                    {b.date && <span className="block font-normal text-slate-500">{isoToLabel(b.date)}</span>}
                  </span>
                </>
              )
              return b.manual ? (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setPicked(picked === b.id ? null : b.id)}
                  aria-pressed={b.earned}
                  className="flex flex-col items-center gap-1.5 text-center"
                >
                  {medal}
                </button>
              ) : (
                <div key={b.id} className="flex flex-col items-center gap-1.5 text-center">
                  {medal}
                </div>
              )
            })}
          </div>
          {open && g.list.includes(open) && (
            <div className="space-y-2 rounded-2xl bg-black/30 p-3">
              <p className="text-sm font-black text-white">{open.label}</p>
              {open.earned ? (
                <button
                  type="button"
                  onClick={() => {
                    onMark(open.id, null)
                    setPicked(null)
                  }}
                  className="w-full rounded-xl bg-slate-800 py-2.5 text-xs font-bold text-slate-300"
                >
                  Marked by mistake. Remove it
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onMark(open.id, todayISO())
                    setJustEarned(open.id)
                    setPicked(null)
                  }}
                  className="w-full rounded-xl bg-emerald-400 py-3 text-sm font-black text-slate-950"
                  style={{ boxShadow: '0 4px 0 #047857' }}
                >
                  It happened. Mark it today
                </button>
              )}
            </div>
          )}
        </div>
      ))}

      {next && (
        <div className="space-y-1.5 rounded-2xl bg-black/30 p-3">
          <div className="flex justify-between text-xs">
            <span className="text-slate-300">
              Next: <span className="font-bold text-white">{next.label}</span>
            </span>
            <span className="font-bold text-amber-300">{Math.max(0, next.need - next.have)} to go</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-400"
              style={{ width: `${Math.min(100, (next.have / next.need) * 100)}%` }}
            />
          </div>
        </div>
      )}
    </section>
  )
}
