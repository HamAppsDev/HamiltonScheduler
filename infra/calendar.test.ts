import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { handler, type Feed } from './calendar.ts'

const token = 'c3'.repeat(32)
const path = `/api/cal/${token}.ics`
const feed: Feed = {
  schedule: 'Plan A',
  term: { id: '2027SP', name: 'Spring 2027', is_active: true, start_date: '2027-01-20', end_date: '2027-05-07', no_class_dates: [] },
  sections: [{
    id: 7, course_id: 1, section: '02', instructors: ['A. Prof'], days: 'TR', start_time: '13:00:00', end_time: '14:15:00',
    building: 'Taylor Science', room: '2004', capacity: null, status: 'open', meetings: [], comments: null, types: [],
    course: { id: 1, term_id: '2027SP', code: 'CPSCI 101', title: 'Intro to CS', department: null, credits: 1,
      description: null, cross_listed: [], catalog_url: null, sections: [] },
  }],
}

const fetchMock = vi.fn()
beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  vi.stubEnv('SUPABASE_URL', 'https://db.example')
  vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test')
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); fetchMock.mockReset() })

const reply = (body: unknown, status = 200) => fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status }))

describe('calendar feed', () => {
  it("returns the plan's classes as a private, uncached calendar", async () => {
    reply(feed)
    const res = await handler({ rawPath: path })
    expect(res.statusCode).toBe(200)
    expect(res.headers).toMatchObject({
      'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow',
    })
    expect(res.body).toContain('X-WR-CALNAME:Spring 2027 – Plan A')
    expect(res.body).toContain('SUMMARY:CPSCI 101-02 Intro to CS')
  })

  it('asks the database with the public key and the token', async () => {
    reply(feed)
    await handler({ rawPath: path })
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://db.example/rest/v1/rpc/calendar_feed')
    expect(init.headers.apikey).toBe('sb_publishable_test')
    expect(JSON.parse(init.body)).toEqual({ p_token: token })
  })

  it('returns an empty calendar for an unknown or deleted plan', async () => {
    reply(null)
    const res = await handler({ rawPath: path })
    expect(res.statusCode).toBe(200)
    expect(res.body).toContain('BEGIN:VCALENDAR')
    expect(res.body).not.toContain('BEGIN:VEVENT')
  })

  it('answers 404 without asking the database when the address is not a feed link', async () => {
    for (const p of ['/api/cal/', '/api/cal/abc.ics', `/api/cal/${token.toUpperCase()}.ics`, `/api/cal/${token}`, '/api/cal/../../etc/passwd']) {
      expect((await handler({ rawPath: p })).statusCode).toBe(404)
    }
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("answers 503 when the database fails, so calendar apps keep the copy they have", async () => {
    reply({ message: 'down' }, 500)
    expect((await handler({ rawPath: path })).statusCode).toBe(503)
    fetchMock.mockRejectedValue(new Error('timeout'))
    expect((await handler({ rawPath: path })).statusCode).toBe(503)
  })
})
