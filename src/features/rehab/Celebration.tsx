import { useMemo } from 'react'
import { Flame, PiggyBank, Star } from 'lucide-react'
import CheckInCard from '../workouts/CheckInCard'

export type Win = {
  /** Money added to the pot by this session. */
  earned: number
  potTotal: number
  streak: number
  newBadges: string[]
  /** Set when this session finished a level. */
  levelDone?: string
  sessionName: string
}

const COLORS = ['#34d399', '#fbbf24', '#38bdf8', '#fb7185', '#a78bfa', '#ffffff']

/** Full-screen payoff after a finished session: what it earned, then the
 * pain question while it is fresh. */
export default function Celebration({ win, programId, onClose }: { win: Win; programId: string; onClose: () => void }) {
  const confetti = useMemo(
    () =>
      Array.from({ length: 44 }, (_, i) => ({
        left: `${(i * 37) % 100}%`,
        color: COLORS[i % COLORS.length],
        delay: `${(i % 11) * 0.12}s`,
        duration: `${2.6 + (i % 5) * 0.45}s`,
        drift: `${((i % 7) - 3) * 22}px`,
      })),
    [],
  )
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/95 backdrop-blur" role="dialog" aria-label="Session complete">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        {confetti.map((c, i) => (
          <span
            key={i}
            className="rehab-confetti"
            style={
              {
                left: c.left,
                background: c.color,
                animationDelay: c.delay,
                animationDuration: c.duration,
                '--drift': c.drift,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      <div className="relative mx-auto flex min-h-full max-w-md flex-col justify-center gap-4 p-5">
        <div className="text-center">
          <div className="rehab-pop mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-emerald-400 text-5xl shadow-[0_0_40px_rgba(52,211,153,.6)]">
            💪
          </div>
          <p className="mt-4 text-3xl font-black text-white">{win.levelDone ? 'Level complete!' : 'Session done!'}</p>
          <p className="text-sm text-slate-300">{win.levelDone ?? win.sessionName}</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rehab-pop rounded-3xl bg-amber-400/15 p-4 text-center" style={{ animationDelay: '.25s' }}>
            <PiggyBank size={26} className="mx-auto text-amber-300" />
            <p className="mt-1 text-3xl font-black text-amber-300">{win.earned > 0 ? `+$${win.earned}` : `$${win.potTotal}`}</p>
            <p className="text-xs text-slate-300">{win.earned > 0 ? `pot is now $${win.potTotal}` : 'already banked today'}</p>
          </div>
          <div className="rehab-pop rounded-3xl bg-orange-400/15 p-4 text-center" style={{ animationDelay: '.4s' }}>
            <Flame size={26} className="rehab-flicker mx-auto text-orange-400" fill="currentColor" />
            <p className="mt-1 text-3xl font-black text-orange-300">{win.streak}</p>
            <p className="text-xs text-slate-300">day streak</p>
          </div>
        </div>

        {win.newBadges.length > 0 && (
          <div className="rehab-pop rounded-3xl border border-amber-300/40 bg-amber-300/10 p-4" style={{ animationDelay: '.55s' }}>
            <p className="text-[11px] font-black uppercase tracking-widest text-amber-300">Milestone unlocked</p>
            {win.newBadges.map((b) => (
              <p key={b} className="mt-1 flex items-center gap-2 text-base font-black text-white">
                <Star size={18} className="text-amber-300" fill="currentColor" /> {b}
              </p>
            ))}
          </div>
        )}

        <CheckInCard programId={programId} compact />

        <button
          type="button"
          onClick={onClose}
          className="rounded-2xl bg-emerald-400 py-4 text-base font-black text-slate-950"
          style={{ boxShadow: '0 6px 0 #047857' }}
        >
          Continue
        </button>
      </div>
    </div>
  )
}
