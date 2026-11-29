import { describe, expect, it } from 'vitest'
import { calendarName, feedUrl, googleAddUrl, outlookAddUrl, webcalUrl } from './calendarLinks'

const token = 'a1'.repeat(32)
const feed = feedUrl(token, 'https://scheduler.hamapps.dev/')

describe('calendar links', () => {
  it('builds the feed address from the site origin', () => {
    expect(feed).toBe(`https://scheduler.hamapps.dev/api/cal/${token}.ics`)
  })

  it('swaps https for webcal (Apple Calendar)', () => {
    expect(webcalUrl(feed)).toBe(`webcal://scheduler.hamapps.dev/api/cal/${token}.ics`)
  })

  it('opens Google Calendar with the feed filled in', () => {
    const url = new URL(googleAddUrl(feed))
    expect(url.origin + url.pathname).toBe('https://calendar.google.com/calendar/r')
    expect(url.searchParams.get('cid')).toBe(webcalUrl(feed))
  })

  it('opens Outlook with the feed and the plan name', () => {
    const url = new URL(outlookAddUrl(feed, 'Fall 2026 – Plan A & B'))
    expect(url.searchParams.get('url')).toBe(feed)
    expect(url.searchParams.get('name')).toBe('Fall 2026 – Plan A & B')
  })

  it('names the calendar after the semester and plan', () => {
    expect(calendarName('Fall 2026', 'Plan A')).toBe('Fall 2026 – Plan A')
  })
})
