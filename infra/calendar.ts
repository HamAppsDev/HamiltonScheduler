// Calendar feed for scheduler.hamapps.dev (AWS Lambda behind CloudFront at /api/cal/*).
//
//   GET /api/cal/<token>.ics   → the plan's classes as a calendar (text/calendar)
//
// Google Calendar, Apple Calendar and Outlook fetch this address on their own schedule, without
// signing in, so the 64-character token is the only key (see the calendar_links migration). The
// feed holds class details only: course, section, times, rooms, instructors. No student names or emails.
//
// - Unknown or deleted token → an empty calendar (so a deleted plan's classes disappear from Google,
//   and a guessed token looks exactly like a deleted one).
// - Database trouble → 503, so calendar apps keep the copy they already have instead of wiping it.
//
// Uses only the PUBLIC (publishable) key; the database function decides what it may return.

import { buildIcs, emptyIcs } from '../src/lib/ics.ts'
import { calendarName } from '../src/lib/calendarLinks.ts'
import type { SectionWithCourse, Term } from '../src/lib/types.ts'
import type { UrlEvent, UrlResult } from './auth.ts'

const PATH = /^\/api\/cal\/([0-9a-f]{64})\.ics$/

export interface Feed { schedule: string; term: Term; sections: SectionWithCourse[] }

const HEADERS = {
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'no-referrer',
}

export function feedResponse(feed: Feed | null, now = new Date()): UrlResult {
  const body = feed
    ? buildIcs(feed.term, feed.sections, now, { name: calendarName(feed.term.name, feed.schedule), feed: true })
    : emptyIcs()
  return {
    statusCode: 200,
    headers: { ...HEADERS, 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'inline; filename="schedule.ics"' },
    body,
  }
}

export async function handler(event: UrlEvent): Promise<UrlResult> {
  const token = PATH.exec(event.rawPath)?.[1]
  if (!token) return { statusCode: 404, headers: { ...HEADERS, 'Content-Type': 'text/plain' }, body: 'Not found' }

  try {
    const res = await fetch(`${process.env.SUPABASE_URL}/rest/v1/rpc/calendar_feed`, {
      method: 'POST',
      headers: { apikey: process.env.SUPABASE_PUBLISHABLE_KEY!, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_token: token }),
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) throw new Error(`calendar_feed: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`)
    return feedResponse((await res.json()) as Feed | null)
  } catch (e) {
    console.error(e) // never logs the token
    return { statusCode: 503, headers: { ...HEADERS, 'Content-Type': 'text/plain', 'Retry-After': '3600' }, body: 'Try again later' }
  }
}
