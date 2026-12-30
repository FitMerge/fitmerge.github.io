import { useState } from 'react'
import { BellRing, Check } from 'lucide-react'
import { useWorkoutsStore } from '../../store/workouts'
import { addDays, todayISO } from '../../lib/date'
import { reminderICS } from './reminder'
import type { Program } from '../../types'

/** Sets up the next-morning soreness question as a daily phone-calendar alert,
 * so it arrives with the app closed. */
export default function MorningReminder({ program, compact }: { program: Program; compact?: boolean }) {
  const updateProgram = useWorkoutsStore((s) => s.updateProgram)
  const [time, setTime] = useState(program.reminderTime ?? '07:30')
  const added = program.reminderTime != null
  if (compact && added) return null

  // Ring from tomorrow until the morning after the last planned day.
  const weeks = Math.max(1, ...program.days.map((d) => d.week))
  const start = new Date(program.createdAt)
  const startISO = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`
  const lastMorning = addDays(startISO, weeks * 7)
  const first = addDays(todayISO(), 1)
  const days = Math.max(1, Math.round((Date.parse(lastMorning) - Date.parse(first)) / 86400000) + 1)

  const href = `data:text/calendar;charset=utf-8,${encodeURIComponent(
    reminderICS({
      firstDay: first,
      time,
      days,
      title: 'Rehab check: how sore is it this morning?',
      body: 'One tap, 0 to 10. This is what tells the plan whether to move up or hold.',
      url: `${window.location.origin}${window.location.pathname}#/rehab`,
    }),
  )}`

  return (
    <section className="rehab-rise space-y-3 rounded-2xl border border-violet-400/30 bg-violet-400/10 p-3.5">
      <div className="flex items-center gap-3">
        <BellRing size={24} className="shrink-0 text-violet-300" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-black text-white">Morning soreness reminder</p>
          <p className="text-xs text-slate-300">
            {added
              ? `Added for ${program.reminderTime}. Change the time and add it again to move it (delete the old one in your calendar).`
              : 'A daily alert from your phone calendar, so the question reaches you with the app closed.'}
          </p>
        </div>
        {added && <Check size={20} strokeWidth={3} className="shrink-0 text-emerald-400" />}
      </div>
      <div className="flex gap-2">
        <input
          type="time"
          value={time}
          onChange={(e) => e.target.value && setTime(e.target.value)}
          aria-label="Reminder time"
          className="w-28 rounded-xl bg-black/40 px-3 py-2.5 text-sm font-bold text-white"
        />
        <a
          href={href}
          download="rehab-morning-reminder.ics"
          onClick={() => updateProgram(program.id, { reminderTime: time })}
          className="flex flex-1 items-center justify-center rounded-xl bg-violet-400 py-2.5 text-sm font-black text-slate-950"
          style={{ boxShadow: '0 4px 0 #6d28d9' }}
        >
          {added ? 'Add again' : `Add to calendar · ${days} mornings`}
        </a>
      </div>
    </section>
  )
}
