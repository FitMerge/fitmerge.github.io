import { Coins, Crown, Flame, Footprints, Lock, Star, Trophy } from 'lucide-react'
import type { Milestone } from '../workouts/game'

function iconFor(id: string) {
  if (id === 'first') return Footprints
  if (id.startsWith('run')) return Flame
  if (id === 'level5') return Trophy
  if (id.startsWith('level')) return Star
  if (id.startsWith('pot')) return Coins
  return Crown
}

/** Milestones as a wall of medals: lit when earned, a dim outline until then. */
export default function BadgeGrid({ badges, next }: { badges: Milestone[]; next?: { label: string; have: number; need: number } }) {
  const earned = badges.filter((b) => b.earned).length
  return (
    <section className="rehab-rise space-y-4 rounded-3xl border border-white/10 bg-slate-900/70 p-4">
      <div className="flex items-end justify-between">
        <p className="text-lg font-black text-white">Milestones</p>
        <p className="text-xs text-slate-400">
          <span className="text-base font-black text-amber-300">{earned}</span> of {badges.length}
        </p>
      </div>
      <div className="grid grid-cols-4 gap-x-2 gap-y-4">
        {badges.map((b) => {
          const Icon = iconFor(b.id)
          return (
            <div key={b.id} className="flex flex-col items-center gap-1.5 text-center">
              <div
                className={`relative flex h-14 w-14 items-center justify-center rounded-full ${
                  b.earned
                    ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-amber-950 shadow-[0_0_18px_rgba(251,191,36,.5)]'
                    : 'border-2 border-dashed border-slate-700 text-slate-700'
                }`}
              >
                <Icon size={24} fill={b.earned ? 'currentColor' : 'none'} fillOpacity={0.25} />
                {!b.earned && (
                  <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-slate-800 text-slate-500">
                    <Lock size={11} />
                  </span>
                )}
              </div>
              <span className={`text-[10px] leading-tight ${b.earned ? 'font-semibold text-slate-100' : 'text-slate-500'}`}>
                {b.label}
              </span>
            </div>
          )
        })}
      </div>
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
