import { useMemo, useState } from 'react'
import { Award, ClipboardCopy, Scale } from 'lucide-react'
import Card from '../../components/Card'
import Button from '../../components/Button'
import { useWorkoutsStore } from '../../store/workouts'
import { useHealthStore } from '../../store/health'
import { isoToLabel, todayISO } from '../../lib/date'
import { buildSummary, milestones, recoveryRows, symmetry } from './game'
import type { RewardPot } from './rewardPot'
import type { Program } from '../../types'

const TARGET_PCT = 90

/** Milestones, left-vs-right, recovery context and the copy-out summary. */
type Section = 'progress' | 'plan'

export default function ProgramExtras({
  program,
  pot,
  section,
  hideMilestones,
}: {
  program: Program
  pot: RewardPot | null
  /** Show only one group; omit for everything. */
  section?: Section
  /** The Rehab tab draws its own milestone wall. */
  hideMilestones?: boolean
}) {
  const show = (s: Section) => !section || section === s
  const sessions = useWorkoutsStore((s) => s.sessions)
  const routines = useWorkoutsStore((s) => s.routines)
  const updateProgram = useWorkoutsStore((s) => s.updateProgram)
  const health = useHealthStore((s) => s.days)
  const [copied, setCopied] = useState<'yes' | null>(null)
  // Shown when the browser refuses clipboard access, so the text can still be
  // selected and copied by hand.
  const [manual, setManual] = useState<string | null>(null)

  const badges = useMemo(() => milestones(program, sessions, pot), [program, sessions, pot])
  const sym = useMemo(() => symmetry(program, sessions), [program, sessions])
  const rec = useMemo(() => recoveryRows(program, sessions, health), [program, sessions, health])

  async function copy() {
    const text = buildSummary(program, routines, sessions, health, pot, todayISO())
    try {
      await navigator.clipboard.writeText(text)
      setCopied('yes')
      setManual(null)
      window.setTimeout(() => setCopied(null), 2500)
    } catch {
      setManual(text)
    }
  }

  const earned = badges.filter((b) => b.earned).length
  const num = (v?: number) => (v == null ? '–' : Math.round(v))

  return (
    <>
      {show('progress') && !hideMilestones && (
      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award size={18} className="text-amber-400" />
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-400">Milestones</p>
          </div>
          <span className="text-xs text-slate-400">
            {earned} of {badges.length}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {badges.map((b) => (
            <span
              key={b.id}
              className={`rounded-full px-2.5 py-1 text-xs ${
                b.earned ? 'bg-amber-400/20 text-amber-200' : 'bg-slate-800 text-slate-500'
              }`}
            >
              {b.earned ? '★ ' : ''}
              {b.label}
            </span>
          ))}
        </div>
      </Card>
      )}

      {show('progress') && program.checkIn && (
        <Card className="space-y-3">
          <div className="flex items-center gap-2">
            <Scale size={18} className="text-sky-400" />
            <p className="text-xs font-semibold uppercase tracking-wide text-sky-400">Left vs right</p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>Recovering side:</span>
            {(['L', 'R'] as const).map((side) => (
              <button
                key={side}
                type="button"
                onClick={() => updateProgram(program.id, { recoveringSide: side })}
                className={`h-7 w-10 rounded-md font-semibold ${
                  program.recoveringSide === side ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {side === 'L' ? 'Left' : 'Right'}
              </button>
            ))}
          </div>
          {sym.length === 0 ? (
            <p className="text-xs text-slate-500">
              Single-arm moves log a left set and a right set. Once both are ticked, the comparison shows here.
            </p>
          ) : (
            <div className="space-y-2.5">
              {sym.map((r) => (
                <div key={r.exerciseId} className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="truncate text-slate-200">{r.name}</span>
                    <span className="shrink-0 text-slate-400">
                      L {r.left} · R {r.right} {r.unit === 'reps' ? 'reps' : ''}
                      {r.pct != null && (
                        <span className={`ml-1.5 font-semibold ${r.pct >= TARGET_PCT ? 'text-emerald-400' : 'text-amber-300'}`}>
                          {r.pct}%
                        </span>
                      )}
                    </span>
                  </div>
                  {r.pct != null && (
                    <div className="relative h-1.5 rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full ${r.pct >= TARGET_PCT ? 'bg-emerald-500' : 'bg-amber-400'}`}
                        style={{ width: `${Math.min(100, r.pct)}%` }}
                      />
                      <div className="absolute -top-0.5 h-2.5 w-px bg-slate-300" style={{ left: `${TARGET_PCT}%` }} />
                    </div>
                  )}
                </div>
              ))}
              <p className="text-[11px] text-slate-500">The line marks the {TARGET_PCT}% target.</p>
            </div>
          )}
        </Card>
      )}

      {show('progress') && rec.length > 0 && (
        <Card>
          <details>
            <summary className="cursor-pointer text-sm font-semibold text-slate-200">
              Pain and recovery log ({rec.length})
            </summary>
            <table className="mt-3 w-full text-xs">
              <thead>
                <tr className="text-left text-slate-500">
                  <th className="pb-1 font-medium">Date</th>
                  <th className="pb-1 text-right font-medium">Pain</th>
                  <th className="pb-1 text-right font-medium">Sore</th>
                  <th className="pb-1 text-right font-medium">Sleep</th>
                  <th className="pb-1 text-right font-medium">Battery</th>
                  <th className="pb-1 text-right font-medium">HRV</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-300">
                {rec.map((r, i) => (
                  <tr key={i}>
                    <td className="py-1.5">{isoToLabel(r.date)}</td>
                    <td className={`py-1.5 text-right ${r.pain != null && r.pain > 3 ? 'text-rose-300' : ''}`}>{num(r.pain)}</td>
                    <td className="py-1.5 text-right">{num(r.soreness)}</td>
                    <td className="py-1.5 text-right">{num(r.sleep)}</td>
                    <td className="py-1.5 text-right">{num(r.battery)}</td>
                    <td className="py-1.5 text-right">{num(r.hrv)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-[11px] text-slate-500">Sleep, Body Battery and HRV are that day's watch readings.</p>
          </details>
        </Card>
      )}

      {show('plan') && (
      <Card className="space-y-2">
        <p className="text-sm font-semibold text-slate-200">Need a decision on the plan?</p>
        <p className="text-xs text-slate-400">
          Copies your progress, check-ins, left-vs-right numbers and last three sessions as text, ready to paste into
          Claude or send to your PT.
        </p>
        <Button variant="ghost" full onClick={copy}>
          <span className="inline-flex items-center gap-2">
            <ClipboardCopy size={16} />
            {copied === 'yes' ? 'Copied' : 'Copy summary'}
          </span>
        </Button>
        {manual != null && (
          <>
            <p className="text-xs text-amber-300">Your browser blocked the copy. Select the text below and copy it.</p>
            <textarea
              readOnly
              value={manual}
              onFocus={(e) => e.currentTarget.select()}
              className="h-40 w-full rounded-lg bg-slate-950 p-2 text-[11px] text-slate-300"
            />
          </>
        )}
      </Card>
      )}
    </>
  )
}
