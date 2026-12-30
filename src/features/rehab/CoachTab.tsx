import { useMemo, useState } from 'react'
import { ArrowUp, ClipboardCopy, MessageCircle, RotateCcw, ShieldAlert } from 'lucide-react'
import { useHealthStore } from '../../store/health'
import { useWorkoutsStore } from '../../store/workouts'
import { isoToLabel, todayISO } from '../../lib/date'
import { buildSummary, type LevelState } from '../workouts/game'
import type { RewardPot } from '../workouts/rewardPot'
import type { CoachDecision, Program } from '../../types'

type Props = {
  program: Program
  pot: RewardPot | null
  levels: LevelState[]
  onRepeatWeek: (week: number) => void
}

const CHOICES: { id: CoachDecision['choice']; label: string; cls: string; Icon: typeof ArrowUp }[] = [
  { id: 'up', label: 'Move up', cls: 'bg-emerald-400 text-slate-950', Icon: ArrowUp },
  { id: 'repeat', label: 'Repeat week', cls: 'bg-amber-400 text-slate-950', Icon: RotateCcw },
  { id: 'back', label: 'Back off', cls: 'bg-rose-400 text-slate-950', Icon: ShieldAlert },
]
export const choiceLabel = (c: CoachDecision['choice']) => CHOICES.find((x) => x.id === c)!.label

/** Hand-off: the app writes the summary, the decision is made elsewhere (Claude,
 * your PT), and the answer is recorded here against the week it was about. */
export default function CoachTab({ program, pot, levels, onRepeatWeek }: Props) {
  const routines = useWorkoutsStore((s) => s.routines)
  const sessions = useWorkoutsStore((s) => s.sessions)
  const updateProgram = useWorkoutsStore((s) => s.updateProgram)
  const health = useHealthStore((s) => s.days)
  const [copied, setCopied] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const [choice, setChoice] = useState<CoachDecision['choice'] | null>(null)
  const [note, setNote] = useState('')

  const current = levels.find((l) => l.status === 'current') ?? levels[levels.length - 1]
  const text = useMemo(
    () =>
      `${buildSummary(program, routines, sessions, health, pot, todayISO())}\n\nQuestion: move up to the next level, repeat this week, or back off?`,
    [program, routines, sessions, health, pot],
  )
  const decisions = [...(program.decisions ?? [])].reverse()

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setBlocked(false)
      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      setBlocked(true)
    }
  }

  function save() {
    if (!choice || !current) return
    const entry: CoachDecision = { week: current.week, choice, note: note.trim() || undefined, date: todayISO() }
    updateProgram(program.id, { decisions: [...(program.decisions ?? []), entry] })
    if (choice === 'repeat') onRepeatWeek(current.week)
    setChoice(null)
    setNote('')
  }

  return (
    <>
      <section className="rehab-rise space-y-3 rounded-3xl border border-white/10 bg-slate-900/70 p-4">
        <div className="flex items-center gap-2">
          <MessageCircle size={20} className="text-sky-300" />
          <p className="text-lg font-black text-white">Level {current?.week} wrap-up</p>
        </div>
        <p className="text-xs text-slate-400">Take this to Claude or your PT to decide what is next.</p>
        <textarea
          readOnly
          value={text}
          onFocus={(e) => blocked && e.currentTarget.select()}
          className="h-52 w-full resize-none rounded-2xl bg-black/40 p-3 font-mono text-[11px] leading-relaxed text-slate-300"
        />
        {blocked && <p className="text-xs text-amber-300">Your browser blocked the copy. Tap the text, select all, and copy.</p>}
        <button
          type="button"
          onClick={copy}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-sky-400 py-3.5 text-sm font-black text-slate-950"
          style={{ boxShadow: '0 5px 0 #0369a1' }}
        >
          <ClipboardCopy size={16} /> {copied ? 'Copied' : 'Copy for Claude'}
        </button>
      </section>

      <section className="rehab-rise space-y-3 rounded-3xl border border-white/10 bg-slate-900/70 p-4">
        <p className="text-lg font-black text-white">Record the decision</p>
        <div className="grid grid-cols-3 gap-2">
          {CHOICES.map(({ id, label, cls, Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={choice === id}
              onClick={() => setChoice(id)}
              className={`flex flex-col items-center gap-1 rounded-2xl py-3 text-xs font-black ${
                choice === id ? cls : 'bg-slate-800 text-slate-300'
              }`}
            >
              <Icon size={18} /> {label}
            </button>
          ))}
        </div>
        {choice && (
          <>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Paste the reason here so it stays with the week (optional)"
              className="h-24 w-full rounded-2xl bg-black/40 p-3 text-sm text-slate-100 placeholder:text-slate-600"
            />
            {choice === 'repeat' && (
              <p className="text-xs text-amber-300">
                Saving this unticks level {current?.week}'s workouts so you do them again. The pot and streak are kept.
              </p>
            )}
            <button type="button" onClick={save} className="w-full rounded-2xl bg-white py-3 text-sm font-black text-slate-950">
              Save for level {current?.week}
            </button>
          </>
        )}
        {decisions.length > 0 && (
          <ul className="space-y-2 border-t border-white/10 pt-3">
            {decisions.map((d, i) => (
              <li key={i} className="text-xs text-slate-300">
                <span className="font-black text-white">
                  Level {d.week}: {choiceLabel(d.choice)}
                </span>{' '}
                <span className="text-slate-500">· {isoToLabel(d.date)}</span>
                {d.note && <p className="mt-0.5 whitespace-pre-wrap text-slate-400">{d.note}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
