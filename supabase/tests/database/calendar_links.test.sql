-- "Add to Google Calendar" links. Run with: supabase test db
begin;
select plan(17);

-- ---------- Test data (as the database owner) ----------
-- Its own far-future term and two students, so it works alongside sample or real data.
update public.terms set is_active = false;
insert into public.terms (id, name, is_active, start_date, end_date, no_class_dates) values
  ('2091SP', 'Spring 2091', true, '2091-01-20', '2091-05-07', '{}');
insert into public.courses (term_id, code, title, department, credits) values
  ('2091SP', 'CPSCI 101', 'Intro to Computer Science', 'Computer Science', 1);
insert into public.sections (course_id, section, days, start_time, end_time, status, instructors)
  select id, '01', 'MWF', '09:00', '09:50', 'open', '{"A. Prof"}' from public.courses where term_id = '2091SP';
insert into auth.users (id, email, raw_app_meta_data) values
  ('33333333-3333-3333-3333-333333333333', 'owner@hamilton.edu', '{"provider":"google"}'),
  ('44444444-4444-4444-4444-444444444444', 'other@hamilton.edu', '{"provider":"google"}');
-- Each gets "My Schedule" for the active term; put the class in the first student's.
select set_config('t.sid', (select id::text from public.schedules
  where user_id = '33333333-3333-3333-3333-333333333333' and term_id = '2091SP'), true);
insert into public.schedule_sections (schedule_id, section_id)
  select current_setting('t.sid')::bigint, s.id from public.sections s
  join public.courses c on c.id = s.course_id where c.term_id = '2091SP';

-- ---------- The plan's owner ----------
set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}';

select set_config('t.first', public.calendar_link(current_setting('t.sid')::bigint), true);
select matches(current_setting('t.first'), '^[0-9a-f]{64}$', 'the link code is 64 random hex characters');
select is(public.calendar_link(current_setting('t.sid')::bigint), current_setting('t.first'),
  'asking again gives the same link');
select throws_ok($$update public.schedules set calendar_token = repeat('a', 64)$$, '42501', null,
  'students cannot set the link code themselves');
select set_config('t.tok', public.reset_calendar_link(current_setting('t.sid')::bigint), true);
select isnt(current_setting('t.tok'), current_setting('t.first'), 'reset makes a new link code');
select is(public.calendar_link(current_setting('t.sid')::bigint), current_setting('t.tok'),
  'after a reset, the new link is the one given');
select throws_ok($$select public.calendar_feed(current_setting('t.tok'))$$, '42501', null,
  'signed-in students do not use the feed function directly');
reset role;

-- ---------- Another student ----------
set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}';
select throws_ok($$select public.calendar_link(current_setting('t.sid')::bigint)$$, 'P0002', 'Schedule not found.',
  'cannot get someone else''s link');
select throws_ok($$select public.reset_calendar_link(current_setting('t.sid')::bigint)$$, 'P0002', 'Schedule not found.',
  'cannot reset someone else''s link');
select is((select count(*)::int from public.schedules where calendar_token = current_setting('t.tok')), 0,
  'cannot see someone else''s link code');
reset role;

-- ---------- The feed (calendar apps, signed out) ----------
set local role anon;
select is(public.calendar_feed(current_setting('t.tok')) ->> 'schedule', 'My Schedule', 'the feed finds the plan by its code');
select is(public.calendar_feed(current_setting('t.tok')) #>> '{sections,0,course,code}', 'CPSCI 101', 'the feed lists the plan''s classes');
select is((select array_agg(k order by k) from jsonb_object_keys(public.calendar_feed(current_setting('t.tok'))) k),
  '{schedule,sections,term}'::text[], 'the feed holds only the plan name, semester and classes (no student details)');
select is(public.calendar_feed(current_setting('t.first')), null, 'the old link stops working after a reset');
select is(public.calendar_feed('not-a-token'), null, 'a made-up code finds nothing');
select throws_ok($$select public.calendar_link(1)$$, '42501', null, 'signed-out visitors cannot make links');
select throws_ok($$select * from public.schedules$$, '42501', null, 'signed-out visitors still cannot read schedules');
reset role;

-- ---------- Deleting the plan ----------
delete from public.schedules where id = current_setting('t.sid')::bigint;
set local role anon;
select is(public.calendar_feed(current_setting('t.tok')), null, 'a deleted plan''s link finds nothing (its calendar empties)');
reset role;

select * from finish();
rollback;
