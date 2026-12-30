import { useMemo } from 'react'
import { Activity } from 'lucide-react'
import Card from '../../components/Card'
import { useWorkoutsStore } from '../../store/workouts'
import { isoToLabel, todayISO } from '../../lib/date'
import { pendingCheckIns, progressionAdvice, programSessions } from './checkIn'
import type { PainKind } from '../../types'

const PAIN_KINDS: { id: PainKind; label: string; warn?: boolean }[] = [
  { id: 'effort', label: 'Muscle effort' },
  { id: 'ache', label: 'Dull ache' },
  { id: 'sharp', label: 'Sharp', warn: true },
  { id: 'site', label: 'At the injury', warn: true },
]

type Props = {
  programId: string
  /** Home screen: show only when a question is waiting, with no history. */
  compact?: boolean
}

function Scale({ value, onPick }: { value?: number; onPick: (n: number) => void }) {
  return (
    <div className="grid grid-cols-11 gap-1">
      {Array.from({ length: 11 }, (_, n) => (
        <button
          key={n}
          type="button"
          onClick={() => onPick(n)}
          aria-label={`${n} out of 10`}
          className={`h-9 rounded-md text-xs font-semibold ${
            value === n
              ? 'bg-emerald-500 text-slate-950'
              : n > 3
                ? 'bg-rose-500/15 text-rose-300 active:bg-rose-500/30'
                : 'bg-slate-800 text-slate-300 active:bg-slate-700'
          }`}
        >
          {n}
        </button>
      ))}
    </div>
  )
}

/** Pain and next-morning soreness questions, the resulting advice, and a log. */
export default function CheckInCard({ programId, compact }: Props) {
  const program = useWorkoutsStore((s) => s.programs.find((p) => p.id === programId))
  const sessions = useWorkoutsStore((s) => s.sessions)
  const updateSession = useWorkoutsStore((s) => s.updateSession)

  const pending = useMemo(() => (program ? pendingCheckIns(program, sessions, todayISO()) : {}), [program, sessions])
  const advice = useMemo(() => (program ? progressionAdvice(program, sessions) : null), [program, sessions])
  const history = useMemo(
    () =>
      program
        ? programSessions(program, sessions)
            .filter((s) => s.painDuring != null || s.sorenessNextDay != null)
            .slice(-14)
        : [],
    [program, sessions],
  )

  if (!program?.checkIn) return null
  // Once today's pain has a number above zero, ask what it felt like.
  const mine = programSessions(program, sessions)
  const latest = mine[mine.length - 1]
  const kindFor =
    latest && latest.date === todayISO() && (latest.painDuring ?? 0) > 0 && latest.painKind == null ? latest : undefined
  const asking = pending.pain || pending.soreness || kindFor
  if (compact && !asking) return null
  if (!asking && !advice) return null

  return (
    <Card className="space-y-3 border-sky-500/30">
      <div className="flex items-center gap-2">
        <Activity size={18} className="text-sky-400" />
        <p className="text-xs font-semibold uppercase tracking-wide text-sky-400">Check-in</p>
      </div>

      {pending.soreness && (
        <div className="space-y-1.5">
          <p className="text-sm text-slate-100">
            How sore is it this morning, after {isoToLabel(pending.soreness.date)}'s session?
          </p>
          <Scale onPick={(n) => updateSession(pending.soreness!.id, { sorenessNextDay: n })} />
        </div>
      )}

      {pending.pain && (
        <div className="space-y-1.5">
          <p className="text-sm text-slate-100">Worst pain during {isoToLabel(pending.pain.date)}'s session?</p>
          <Scale onPick={(n) => updateSession(pending.pain!.id, { painDuring: n })} />
        </div>
      )}

      {kindFor && (
        <div className="space-y-1.5">
          <p className="text-sm text-slate-100">What kind of pain was it?</p>
          <div className="grid grid-cols-2 gap-1.5">
            {PAIN_KINDS.map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => updateSession(kindFor.id, { painKind: k.id })}
                className={`rounded-lg py-2.5 text-xs font-semibold ${
                  k.warn ? 'bg-rose-500/15 text-rose-300' : 'bg-slate-800 text-slate-200'
                }`}
              >
                {k.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {(pending.pain || pending.soreness) && <p className="text-[11px] text-slate-500">0 is none, 10 is the worst you can imagine.</p>}

      {advice && (
        <p className={`text-xs ${advice.hold ? 'text-rose-300' : 'text-slate-400'}`}>
          {advice.reason}
          {advice.hold ? ' Worth raising with your doctor or PT.' : ''}
        </p>
      )}

      {!compact && history.length > 0 && (
        <div className="space-y-1">
          <div className="flex items-end gap-1.5 h-16">
            {history.map((s) => (
              <div key={s.id} className="flex-1 flex items-end justify-center gap-0.5 h-full" title={s.date}>
                <div
                  className="w-1.5 rounded-t bg-rose-400"
                  style={{ height: `${Math.max(4, (s.painDuring ?? 0) * 10)}%`, opacity: s.painDuring == null ? 0.15 : 1 }}
                />
                <div
                  className="w-1.5 rounded-t bg-sky-400"
                  style={{
                    height: `${Math.max(4, (s.sorenessNextDay ?? 0) * 10)}%`,
                    opacity: s.sorenessNextDay == null ? 0.15 : 1,
                  }}
                />
              </div>
            ))}
          </div>
          <p className="text-[11px] text-slate-500">
            <span className="text-rose-400">■</span> pain during · <span className="text-sky-400">■</span> soreness next
            morning · last {history.length} sessions
          </p>
        </div>
      )}
    </Card>
  )
}
