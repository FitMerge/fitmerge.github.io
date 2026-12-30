import { addDays } from '../../lib/date'

// A morning reminder that works with the app closed. A website cannot schedule
// a notification for later on its own, and a push service would need a server
// plus (on iPhone) the app installed to the home screen. A repeating calendar
// event with an alert needs neither: the phone's own calendar rings.

const pad = (n: number) => String(n).padStart(2, '0')
const compact = (iso: string) => iso.replace(/-/g, '')
const escape = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1')

export type ReminderSpec = {
  /** First morning it rings, YYYY-MM-DD. */
  firstDay: string
  /** Local time, "HH:MM". */
  time: string
  /** How many mornings in a row. */
  days: number
  title: string
  body: string
  /** Opened from the event, so one tap lands on the question. */
  url: string
}

/** An iCalendar file holding one daily event with an alert at its start. Times
 * are "floating" (no time zone), so it rings at that clock time wherever you are. */
export function reminderICS(spec: ReminderSpec): string {
  const [h, m] = spec.time.split(':').map(Number)
  const start = `${compact(spec.firstDay)}T${pad(h)}${pad(m)}00`
  const endMin = h * 60 + m + 5
  const end = `${compact(endMin >= 1440 ? addDays(spec.firstDay, 1) : spec.firstDay)}T${pad(Math.floor(endMin / 60) % 24)}${pad(endMin % 60)}00`
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//FitMerge//Rehab reminder//EN',
    'BEGIN:VEVENT',
    `UID:rehab-morning-${compact(spec.firstDay)}-${pad(h)}${pad(m)}@fitmerge`,
    `DTSTAMP:${start}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `RRULE:FREQ=DAILY;COUNT=${Math.max(1, Math.round(spec.days))}`,
    `SUMMARY:${escape(spec.title)}`,
    `DESCRIPTION:${escape(`${spec.body}\n${spec.url}`)}`,
    `URL:${spec.url}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escape(spec.title)}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n')
}
