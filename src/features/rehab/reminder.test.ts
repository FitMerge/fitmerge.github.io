import { describe, expect, it } from 'vitest'
import { reminderICS } from './reminder'

const spec = { firstDay: '2027-01-02', time: '07:30', days: 34, title: 'Morning check, now', body: 'How sore?', url: 'https://example.test/#/rehab' }

describe('reminderICS', () => {
  const ics = reminderICS(spec)
  it('rings daily at the chosen local time for the chosen number of mornings', () => {
    expect(ics).toContain('DTSTART:20270102T073000')
    expect(ics).toContain('DTEND:20270102T073500')
    expect(ics).toContain('RRULE:FREQ=DAILY;COUNT=34')
  })
  it('has an alert at the start and a link back to the app', () => {
    expect(ics).toContain('BEGIN:VALARM')
    expect(ics).toContain('TRIGGER:PT0M')
    expect(ics).toContain('URL:https://example.test/#/rehab')
  })
  it('escapes commas and uses CRLF line endings', () => {
    expect(ics).toContain('SUMMARY:Morning check\\, now')
    expect(ics.split('\r\n').length).toBeGreaterThan(15)
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true)
  })
  it('rolls the end past midnight for a late time', () => {
    expect(reminderICS({ ...spec, time: '23:58' })).toContain('DTEND:20270103T000300')
  })
  it('never writes a zero-length series', () => {
    expect(reminderICS({ ...spec, days: 0 })).toContain('COUNT=1')
  })
})
