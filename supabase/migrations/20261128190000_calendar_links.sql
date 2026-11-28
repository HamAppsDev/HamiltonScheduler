-- "Add to Google Calendar": a private calendar link for each plan.
--
-- Each plan (a schedule, in one semester) can get a calendar_token: a long random code that is the only
-- key to its calendar feed at https://scheduler.hamapps.dev/api/cal/<token>.ics. Google Calendar (and
-- Apple Calendar, Outlook) fetch that address without signing in, so:
--   - the token is 256 random bits, made only the first time the student opens "Export" on that plan;
--   - only the plan's owner can read it (the existing "read their own schedules" rule);
--   - students can't set it themselves (they may update only `name`); reset_calendar_link() replaces it,
--     which stops the old link from working;
--   - calendar_feed() returns class details for that one plan only: no student names or emails.
-- Deleting a plan deletes its token, so its feed comes back empty and Google clears the classes.

alter table public.schedules
  add column calendar_token text unique check (calendar_token ~ '^[0-9a-f]{64}$');

-- The plan's link code, made on first use. Errors if the plan isn't yours.
create function public.calendar_link(p_schedule_id bigint) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare t text;
begin
  update public.schedules
     set calendar_token = coalesce(calendar_token, encode(extensions.gen_random_bytes(32), 'hex'))
   where id = p_schedule_id and user_id = (select auth.uid())
  returning calendar_token into t;
  if t is null then raise exception 'Schedule not found.' using errcode = 'P0002'; end if;
  return t;
end $$;

-- A new link code for the plan; the old link stops working.
create function public.reset_calendar_link(p_schedule_id bigint) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare t text;
begin
  update public.schedules
     set calendar_token = encode(extensions.gen_random_bytes(32), 'hex')
   where id = p_schedule_id and user_id = (select auth.uid())
  returning calendar_token into t;
  if t is null then raise exception 'Schedule not found.' using errcode = 'P0002'; end if;
  return t;
end $$;

-- What the calendar feed needs for one plan, or null if no plan has that code.
-- Called by the /api/cal Lambda with the public (publishable) key.
create function public.calendar_feed(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'schedule', s.name,
    'term', jsonb_build_object(
      'id', t.id, 'name', t.name, 'is_active', t.is_active,
      'start_date', t.start_date, 'end_date', t.end_date, 'no_class_dates', t.no_class_dates),
    'sections', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', x.id, 'section', x.section, 'instructors', x.instructors, 'status', x.status,
          'days', x.days, 'start_time', x.start_time, 'end_time', x.end_time,
          'building', x.building, 'room', x.room, 'meetings', x.meetings,
          'course', jsonb_build_object('code', c.code, 'title', c.title, 'catalog_url', c.catalog_url))
        order by c.code, x.section)
      from public.schedule_sections ss
      join public.sections x on x.id = ss.section_id
      join public.courses c on c.id = x.course_id
      where ss.schedule_id = s.id), '[]'::jsonb))
  from public.schedules s
  join public.terms t on t.id = s.term_id
  where p_token ~ '^[0-9a-f]{64}$' and s.calendar_token = p_token
$$;

revoke execute on function public.calendar_link(bigint), public.reset_calendar_link(bigint),
  public.calendar_feed(text) from public, anon, authenticated;
grant execute on function public.calendar_link(bigint), public.reset_calendar_link(bigint) to authenticated;
grant execute on function public.calendar_feed(text) to anon;
