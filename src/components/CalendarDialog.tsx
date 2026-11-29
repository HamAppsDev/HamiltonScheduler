import { useEffect, useRef, useState } from 'react'
import * as api from '../lib/api'
import { calendarName, feedUrl, googleAddUrl, outlookAddUrl, webcalUrl } from '../lib/calendarLinks'
import type { Schedule, Term } from '../lib/types'
import CiciCalendar from './CiciCalendar'

interface Props {
  term: Term
  schedule: Schedule
  classCount: number
  onClose: () => void
  /** Saves the plan's link code in the planner's list (so the "changes take a few hours" note shows). */
  onToken: (token: string) => void
  onDownload: () => void
}

/**
 * The Export popup: Cici, one big "Add to my Google Calendar" button, and the note about update delays.
 * The button subscribes Google Calendar to this plan's private feed (/api/cal/<token>.ics), so later
 * changes to the plan show up there on their own.
 */
export default function CalendarDialog({ term, schedule, classCount, onClose, onToken, onDownload }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [token, setToken] = useState<string | null>(schedule.calendar_token ?? null)
  const [error, setError] = useState<string | null>(null)
  const saveToken = useRef(onToken)
  saveToken.current = onToken

  useEffect(() => {
    ref.current?.showModal()
  }, [])

  useEffect(() => {
    if (token) return
    let live = true
    api.calendarLink(schedule.id)
      .then((t) => { if (live) { setToken(t); saveToken.current(t) } })
      .catch((e) => { if (live) setError(api.friendlyError(e)) })
    return () => { live = false }
  }, [schedule.id, token])

  async function reset() {
    if (!window.confirm('Make a new link for this plan?\n\nThe old one stops working, so you\'ll need to add the plan to your calendar again (and remove the old one there).')) return
    try {
      const t = await api.resetCalendarLink(schedule.id)
      setToken(t); onToken(t)
    } catch (e) {
      setError(api.friendlyError(e))
    }
  }

  const name = calendarName(term.name, schedule.name)
  const feed = token ? feedUrl(token, window.location.origin) : null

  return (
    <dialog ref={ref} className="cal-dialog" onClose={onClose} aria-labelledby="cal-title"
      onClick={(e) => { if (e.target === e.currentTarget) ref.current?.close() }}>
      <button className="cal-x" onClick={() => ref.current?.close()} aria-label="Close">×</button>
      <CiciCalendar className="cal-cici" />
      <h2 id="cal-title">Add “{schedule.name}” to your Google&nbsp;Calendar</h2>
      <p className="cal-sub">{term.name} · {classCount} class{classCount === 1 ? '' : 'es'}, every week, breaks skipped</p>

      {error ? (
        <p className="cal-error" role="alert">Couldn't make your calendar link: {error}</p>
      ) : feed ? (
        <a className="primary cal-go" href={googleAddUrl(feed)} target="_blank" rel="noopener noreferrer" autoFocus>
          Add to my Google Calendar
        </a>
      ) : (
        <span className="primary cal-go is-loading" aria-busy="true">Getting your link…</span>
      )}

      <div className="cal-note">
        <p><strong>Heads up:</strong> changes you make to this plan later can take a few hours to show up in Google Calendar.</p>
      </div>

      <p className="cal-more">
        {feed ? <>
          <a href={webcalUrl(feed)}>Apple Calendar</a>
          <a href={outlookAddUrl(feed, name)} target="_blank" rel="noopener noreferrer">Outlook</a>
        </> : null}
        <button className="link" onClick={onDownload}>Download file</button>
        {token ? <button className="link" onClick={reset}>Reset link</button> : null}
      </p>
    </dialog>
  )
}
