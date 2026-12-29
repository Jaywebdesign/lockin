-- =============================================================================
-- LOCKIN — Phase 1 verification tests (pgTAP)
-- Run with: npm run test:db   (direct connection; no Docker required)
--        or supabase test db  (local Supabase / Docker)
--
-- Verifies:
--   * profiles are auto-created on signup with the default timezone
--   * Row Level Security isolates users (select / insert / update / delete)
--   * cross-user parent links are rejected by composite FKs and triggers
--   * habit check-ins are unique per habit and local date
--   * habit target_days validation
--   * deleting a goal unlinks tasks cleanly (cascade-safe trigger)
-- =============================================================================

begin;

create extension if not exists pgtap with schema extensions;

select plan(39);

-- -----------------------------------------------------------------------------
-- Fixtures: two auth users (the on_auth_user_created trigger creates profiles)
-- -----------------------------------------------------------------------------

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at
) values
  (
    '00000000-0000-0000-0000-000000000000',
    '11111111-1111-1111-1111-111111111111',
    'authenticated', 'authenticated', 'rls-a@example.test',
    '$2a$10$aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    now(), '{"provider":"email","providers":["email"]}',
    '{"full_name":"User A"}', now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '22222222-2222-2222-2222-222222222222',
    'authenticated', 'authenticated', 'rls-b@example.test',
    '$2a$10$bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
    now(), '{"provider":"email","providers":["email"]}',
    '{"full_name":"User B"}', now(), now()
  );

-- Profiles auto-created by trigger
select is(
  (select count(*)::int from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  1,
  'signup trigger creates a profile for user A'
);

select is(
  (select timezone from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'Africa/Lagos',
  'new profile defaults to Africa/Lagos'
);

select is(
  (select count(*)::int from public.profiles where id = '22222222-2222-2222-2222-222222222222'),
  1,
  'signup trigger creates a profile for user B'
);

-- User B's data, inserted as the table owner (bypasses RLS) so we can attempt
-- cross-user access as user A.
insert into public.goals (id, user_id, title, start_date, target_date)
values (
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb01',
  '22222222-2222-2222-2222-222222222222',
  'B goal', '2026-01-01', '2026-03-31'
);

insert into public.milestones (id, goal_id, user_id, title)
values (
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb02',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb01',
  '22222222-2222-2222-2222-222222222222',
  'B milestone'
);

insert into public.tasks (id, user_id, goal_id, milestone_id, title)
values (
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb05',
  '22222222-2222-2222-2222-222222222222',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb01',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb02',
  'B task'
);

insert into public.habits (id, user_id, title, start_date)
values (
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb03',
  '22222222-2222-2222-2222-222222222222',
  'B habit', '2026-01-01'
);

insert into public.habit_logs (id, habit_id, user_id, completion_date)
values (
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb04',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb03',
  '22222222-2222-2222-2222-222222222222',
  '2026-01-05'
);

-- -----------------------------------------------------------------------------
-- Act as authenticated user A
-- -----------------------------------------------------------------------------

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',
  true
);

-- Goals
select lives_ok(
  $$insert into public.goals (id, user_id, title, start_date, target_date)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa01',
            '11111111-1111-1111-1111-111111111111',
            'A goal one', '2026-01-01', '2026-03-31')$$,
  'user A can create their own goal'
);

select lives_ok(
  $$insert into public.goals (id, user_id, title, start_date, target_date)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa02',
            '11111111-1111-1111-1111-111111111111',
            'A goal two', '2026-01-01', '2026-03-31')$$,
  'user A can create a second goal'
);

select throws_ok(
  $$insert into public.goals (user_id, title, start_date, target_date)
    values ('22222222-2222-2222-2222-222222222222',
            'Spoofed goal', '2026-01-01', '2026-03-31')$$,
  '42501',
  null::text,
  'user A cannot insert a goal owned by user B'
);

select is(
  (select count(*)::int from public.goals),
  2,
  'user A only sees their own goals'
);

select is_empty(
  $$update public.goals set title = 'hacked'
     where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb01'
     returning 1$$,
  'user A cannot update user B''s goal'
);

select is_empty(
  $$delete from public.goals
     where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb01'
     returning 1$$,
  'user A cannot delete user B''s goal'
);

select is(
  (select count(*)::int from public.profiles),
  1,
  'user A only sees their own profile'
);

-- Milestones
select lives_ok(
  $$insert into public.milestones (id, goal_id, user_id, title)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaa103',
            'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa01',
            '11111111-1111-1111-1111-111111111111',
            'A milestone one')$$,
  'user A can add a milestone to their goal'
);

select lives_ok(
  $$insert into public.milestones (id, goal_id, user_id, title)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaa104',
            'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa02',
            '11111111-1111-1111-1111-111111111111',
            'A milestone two')$$,
  'user A can add a milestone to their second goal'
);

select throws_ok(
  $$insert into public.milestones (goal_id, user_id, title)
    values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb01',
            '11111111-1111-1111-1111-111111111111',
            'Cross-user milestone')$$,
  '23503',
  null::text,
  'user A cannot attach a milestone to user B''s goal'
);

-- Tasks
select lives_ok(
  $$insert into public.tasks (id, user_id, goal_id, milestone_id, title)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaa205',
            '11111111-1111-1111-1111-111111111111',
            'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa01',
            'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaa103',
            'A task linked to milestone')$$,
  'user A can create a task linked to their own goal and milestone'
);

select throws_ok(
  $$insert into public.tasks (user_id, goal_id, title)
    values ('11111111-1111-1111-1111-111111111111',
            'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb01',
            'Task pointing at B goal')$$,
  '23503',
  null::text,
  'user A cannot link a task to user B''s goal'
);

select throws_ok(
  $$insert into public.tasks (user_id, goal_id, milestone_id, title)
    values ('11111111-1111-1111-1111-111111111111',
            'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa01',
            'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaa104',
            'Task with mismatched milestone')$$,
  '23514',
  null::text,
  'task milestone must belong to the selected goal'
);

select lives_ok(
  $$insert into public.tasks (id, user_id, milestone_id, title)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaa206',
            '11111111-1111-1111-1111-111111111111',
            'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaa103',
            'A task linked only to milestone')$$,
  'user A can create a task with only a milestone (goal derived)'
);

select is(
  (select goal_id from public.tasks where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaa206'),
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa01'::uuid,
  'task goal is derived from its milestone'
);

select throws_ok(
  $$insert into public.tasks (user_id, milestone_id, title)
    values ('11111111-1111-1111-1111-111111111111',
            'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb02',
            'Task pointing at B milestone')$$,
  '23503',
  null::text,
  'user A cannot link a task to user B''s milestone'
);

select is(
  (select count(*)::int from public.tasks),
  2,
  'user A only sees their own tasks'
);

-- Notifications
select throws_ok(
  $$insert into public.notifications (user_id, title, message, type, related_goal_id)
    values ('11111111-1111-1111-1111-111111111111',
            'Spoofed goal reminder', 'Should fail', 'goal',
            'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb01')$$,
  '23503',
  null::text,
  'user A cannot link a notification to user B''s goal'
);

select throws_ok(
  $$insert into public.notifications (user_id, title, message, type, related_task_id)
    values ('11111111-1111-1111-1111-111111111111',
            'Spoofed task reminder', 'Should fail', 'task',
            'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb05')$$,
  '23503',
  null::text,
  'user A cannot link a notification to user B''s task'
);

select lives_ok(
  $$insert into public.notifications (user_id, title, message, type, related_task_id)
    values ('11111111-1111-1111-1111-111111111111',
            'My reminder', 'Allowed', 'task',
            'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaa205')$$,
  'user A can link a notification to their own task'
);

-- Habits
select lives_ok(
  $$insert into public.habits (id, user_id, title, frequency, target_days, start_date)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaa307',
            '11111111-1111-1111-1111-111111111111',
            'Read daily', 'daily', '[]'::jsonb, '2026-01-01')$$,
  'user A can create a daily habit'
);

select throws_ok(
  $$insert into public.habits (user_id, title, frequency, target_days, start_date)
    values ('11111111-1111-1111-1111-111111111111',
            'Bad habit', 'weekly', '[1, 1]'::jsonb, '2026-01-01')$$,
  '23514',
  null::text,
  'duplicate target days are rejected'
);

select throws_ok(
  $$insert into public.habits (user_id, title, frequency, target_days, start_date)
    values ('11111111-1111-1111-1111-111111111111',
            'Bad habit', 'weekly', '[]'::jsonb, '2026-01-01')$$,
  '23514',
  null::text,
  'weekly habits require at least one target day'
);

select throws_ok(
  $$insert into public.habits (user_id, title, frequency, target_days, start_date)
    values ('11111111-1111-1111-1111-111111111111',
            'Bad habit', 'weekly', '["1"]'::jsonb, '2026-01-01')$$,
  '23514',
  null::text,
  'target days must be numbers, not strings'
);

select throws_ok(
  $$insert into public.habits (user_id, title, frequency, target_days, start_date)
    values ('11111111-1111-1111-1111-111111111111',
            'Bad habit', 'weekly', '[8]'::jsonb, '2026-01-01')$$,
  '23514',
  null::text,
  'target days must be ISO weekdays 1..7'
);

-- Habit check-ins
select lives_ok(
  $$insert into public.habit_logs (habit_id, user_id, completion_date)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaa307',
            '11111111-1111-1111-1111-111111111111',
            '2026-01-05')$$,
  'user A can check in a habit'
);

select throws_ok(
  $$insert into public.habit_logs (habit_id, user_id, completion_date)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaa307',
            '11111111-1111-1111-1111-111111111111',
            '2026-01-05')$$,
  '23505',
  null::text,
  'duplicate check-in for the same habit and date is prevented'
);

select throws_ok(
  $$insert into public.habit_logs (habit_id, user_id, completion_date)
    values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb03',
            '11111111-1111-1111-1111-111111111111',
            '2026-01-06')$$,
  '23503',
  null::text,
  'user A cannot check in user B''s habit'
);

select is(
  (select count(*)::int from public.habit_logs),
  1,
  'user A only sees their own habit logs'
);

-- No claims -> no identity -> nothing visible
select set_config('request.jwt.claims', '', true);

select is(
  (select count(*)::int from public.goals),
  0,
  'authenticated role without a JWT subject sees no goals'
);

-- -----------------------------------------------------------------------------
-- Back to owner role: confirm cross-user delete attempts changed nothing
-- -----------------------------------------------------------------------------

reset role;

select is(
  (select count(*)::int from public.goals where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb01'),
  1,
  'user B''s goal still exists after user A''s update and delete attempts'
);

select is(
  (select title from public.goals where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb01'),
  'B goal',
  'user B''s goal title is unchanged after user A''s update attempt'
);

-- -----------------------------------------------------------------------------
-- Cascade behaviour: deleting a goal with milestones unlinks its tasks cleanly
-- -----------------------------------------------------------------------------

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',
  true
);

select lives_ok(
  $$insert into public.tasks (id, user_id, milestone_id, title)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaa207',
            '11111111-1111-1111-1111-111111111111',
            'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaa104',
            'A task under goal two')$$,
  'user A can add a task to the second goal''s milestone'
);

reset role;

select lives_ok(
  $$delete from public.goals where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa02'$$,
  'user A''s second goal can be deleted (owner cascade)'
);

select is(
  (select goal_id from public.tasks where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaa207'),
  null::uuid,
  'deleting a goal clears goal_id on its tasks'
);

select is(
  (select milestone_id from public.tasks where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaa207'),
  null::uuid,
  'deleting a goal clears milestone_id on its tasks'
);

select * from finish();

rollback;
