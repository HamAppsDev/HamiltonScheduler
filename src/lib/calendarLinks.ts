// Links for subscribing to a plan's calendar feed (served by infra/calendar.ts at /api/cal/<token>.ics).

/** The feed's https address, e.g. https://scheduler.hamapps.dev/api/cal/<token>.ics */
export function feedUrl(token: string, origin: string): string {
  return `${origin.replace(/\/+$/, '')}/api/cal/${token}.ics`
}

/** The same address with webcal://, which opens Apple Calendar (and most desktop calendar apps) to subscribe. */
export function webcalUrl(feed: string): string {
  return feed.replace(/^https?:\/\//, 'webcal://')
}

/** Opens Google Calendar's "Add calendar from URL" prompt with the feed filled in. */
export function googleAddUrl(feed: string): string {
  return `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcalUrl(feed))}`
}

/** Opens Outlook on the web's "Subscribe from web" prompt. */
export function outlookAddUrl(feed: string, name: string): string {
  return `https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(feed)}&name=${encodeURIComponent(name)}`
}

/** Calendar name for a plan, e.g. "Fall 2026 – Plan A". */
export function calendarName(termName: string, planName: string): string {
  return `${termName} – ${planName}`
}
