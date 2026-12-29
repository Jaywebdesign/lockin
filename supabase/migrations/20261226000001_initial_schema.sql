-- =============================================================================
-- LOCKIN — 0001 Initial schema
-- Tables: profiles, goals, milestones, tasks, habits, habit_logs,
--         notifications, weekly_reviews
-- Includes: constraints, ownership guard triggers, updated_at triggers,
--           new-user profile trigger, indexes.
-- RLS policies live in 0002_rls_policies.sql.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Helper functions
-- -----------------------------------------------------------------------------

-- Keeps updated_at fresh on row changes.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Validates an IANA timezone name (e.g. Africa/Lagos).
create or replace function public.is_valid_timezone(tz text)
returns boolean
language sql
stable
set search_path = public
as $$
  select exists (
    select 1 from pg_timezone_names where name = tz
  );
$$;

-- Validates habit target_days: JSON array of unique integers 1..7
-- (ISO weekdays, Monday = 1 ... Sunday = 7).
create or replace function public.is_valid_target_days(days jsonb)
returns boolean
language plpgsql
immutable
set search_path = public
as $$
declare
  elem jsonb;
  day_text text;
  seen integer[] := '{}';
  day_num integer;
begin
  if days is null or jsonb_typeof(days) <> 'array' then
    return false;
  end if;

  for elem in select jsonb_array_elements(days) loop
    if jsonb_typeof(elem) <> 'number' then
      return false;
    end if;

    day_text := elem #>> '{}';
    if day_text not in ('1', '2', '3', '4', '5', '6', '7') then
      return false;
    end if;

    day_num := day_text::integer;
    if day_num = any(seen) then
      return false;
    end if;

    seen := array_append(seen, day_num);
  end loop;

  return true;
end;
$$;

-- -----------------------------------------------------------------------------
-- profiles
-- -----------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (full_name is null or char_length(full_name) <= 120),
  timezone text not null default 'Africa/Lagos'
    check (public.is_valid_timezone(timezone)),
  focus_areas jsonb not null default '[]'::jsonb
    check (jsonb_typeof(focus_areas) = 'array'),
  daily_planning_time time,
  weekly_review_day smallint
    check (weekly_review_day is null or weekly_review_day between 1 and 7),
  weekly_review_time time,
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- goals
-- -----------------------------------------------------------------------------

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  description text
    check (description is null or char_length(description) <= 2000),
  start_date date not null,
  target_date date not null,
  status text not null default 'active'
    check (status in ('active', 'paused', 'completed', 'archived')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint goals_target_after_start check (target_date >= start_date),
  -- Supports composite FKs from child tables so ownership always matches.
  constraint goals_id_user_unique unique (id, user_id)
);

-- -----------------------------------------------------------------------------
-- milestones
-- -----------------------------------------------------------------------------

create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  description text
    check (description is null or char_length(description) <= 2000),
  due_date date,
  status text not null default 'pending'
    check (status in ('pending', 'in_progress', 'completed')),
  position integer not null default 0 check (position >= 0),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Guarantees the milestone owner matches the owning goal's owner.
  constraint milestones_goal_owner_fk
    foreign key (goal_id, user_id)
    references public.goals (id, user_id) on delete cascade
);

-- -----------------------------------------------------------------------------
-- tasks
-- -----------------------------------------------------------------------------

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  goal_id uuid references public.goals (id) on delete set null,
  milestone_id uuid references public.milestones (id) on delete set null,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  description text
    check (description is null or char_length(description) <= 4000),
  due_date date,
  due_time time,
  priority text not null default 'medium'
    check (priority in ('low', 'medium', 'high')),
  status text not null default 'pending'
    check (status in ('pending', 'completed')),
  completed_at timestamptz,
  reminder_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tasks_due_time_requires_date
    check (due_time is null or due_date is not null)
);

-- -----------------------------------------------------------------------------
-- habits
-- -----------------------------------------------------------------------------

create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  description text
    check (description is null or char_length(description) <= 2000),
  frequency text not null default 'daily'
    check (frequency in ('daily', 'weekly')),
  -- Array of ISO weekday numbers (Monday = 1 ... Sunday = 7).
  -- Empty for daily habits; at least one day required for weekly habits.
  target_days jsonb not null default '[]'::jsonb,
  reminder_time time,
  start_date date not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint habits_target_days_valid
    check (public.is_valid_target_days(target_days)),
  constraint habits_weekly_requires_days
    check (frequency = 'daily' or jsonb_array_length(target_days) >= 1),
  constraint habits_id_user_unique unique (id, user_id)
);

-- -----------------------------------------------------------------------------
-- habit_logs
-- -----------------------------------------------------------------------------

create table public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  completion_date date not null,
  completed_at timestamptz not null default now(),
  -- Prevents duplicate check-ins for the same habit on the same local date.
  constraint habit_logs_one_per_day unique (habit_id, completion_date),
  -- Guarantees the log owner matches the owning habit's owner.
  constraint habit_logs_habit_owner_fk
    foreign key (habit_id, user_id)
    references public.habits (id, user_id) on delete cascade
);

-- -----------------------------------------------------------------------------
-- notifications
-- -----------------------------------------------------------------------------

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  message text not null check (char_length(btrim(message)) between 1 and 1000),
  type text not null default 'system'
    check (type in ('task', 'habit', 'goal', 'system')),
  scheduled_at timestamptz,
  sent_at timestamptz,
  read_at timestamptz,
  status text not null default 'pending'
    check (status in ('pending', 'sent', 'failed', 'cancelled')),
  related_task_id uuid references public.tasks (id) on delete set null,
  related_goal_id uuid references public.goals (id) on delete set null,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- weekly_reviews
-- -----------------------------------------------------------------------------

create table public.weekly_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  week_start date not null,
  accomplishments text
    check (accomplishments is null or char_length(accomplishments) <= 4000),
  challenges text
    check (challenges is null or char_length(challenges) <= 4000),
  improvements text
    check (improvements is null or char_length(improvements) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint weekly_reviews_one_per_week unique (user_id, week_start)
);

-- -----------------------------------------------------------------------------
-- Ownership guard: tasks may only link to the user's own goals/milestones.
-- If a task has a milestone but no goal, the goal is derived from the milestone.
-- A missing parent is left for the foreign key to handle (covers ON DELETE SET
-- NULL during cascades).
-- -----------------------------------------------------------------------------

create or replace function public.enforce_task_links()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_milestone_goal uuid;
  v_milestone_user uuid;
  v_goal_user uuid;
begin
  if new.milestone_id is not null then
    select m.goal_id, m.user_id
      into v_milestone_goal, v_milestone_user
      from public.milestones m
     where m.id = new.milestone_id;

    if found then
      if v_milestone_user <> new.user_id then
        raise exception 'Milestone does not belong to this user'
          using errcode = '42501';
      end if;

      if new.goal_id is null then
        new.goal_id := v_milestone_goal;
      elsif new.goal_id <> v_milestone_goal then
        raise exception 'Milestone does not belong to the selected goal'
          using errcode = '23514';
      end if;
    end if;
  end if;

  if new.goal_id is not null then
    select g.user_id into v_goal_user
      from public.goals g
     where g.id = new.goal_id;

    if found and v_goal_user <> new.user_id then
      raise exception 'Goal does not belong to this user'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

create trigger tasks_enforce_links
  before insert or update of goal_id, milestone_id, user_id on public.tasks
  for each row execute function public.enforce_task_links();

-- -----------------------------------------------------------------------------
-- Ownership guard: notifications may only reference the user's own records.
-- -----------------------------------------------------------------------------

create or replace function public.enforce_notification_links()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_owner uuid;
begin
  if new.related_task_id is not null then
    select t.user_id into v_owner
      from public.tasks t
     where t.id = new.related_task_id;
    if found and v_owner <> new.user_id then
      raise exception 'Related task does not belong to this user'
        using errcode = '42501';
    end if;
  end if;

  if new.related_goal_id is not null then
    select g.user_id into v_owner
      from public.goals g
     where g.id = new.related_goal_id;
    if found and v_owner <> new.user_id then
      raise exception 'Related goal does not belong to this user'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

create trigger notifications_enforce_links
  before insert or update of related_task_id, related_goal_id, user_id
  on public.notifications
  for each row execute function public.enforce_notification_links();

-- -----------------------------------------------------------------------------
-- updated_at triggers
-- -----------------------------------------------------------------------------

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger goals_set_updated_at
  before update on public.goals
  for each row execute function public.set_updated_at();

create trigger milestones_set_updated_at
  before update on public.milestones
  for each row execute function public.set_updated_at();

create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

create trigger habits_set_updated_at
  before update on public.habits
  for each row execute function public.set_updated_at();

create trigger weekly_reviews_set_updated_at
  before update on public.weekly_reviews
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Create a profile automatically when a new auth user signs up.
-- Default timezone: Africa/Lagos (overridable via signup metadata, validated).
-- -----------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_timezone text;
begin
  v_timezone := new.raw_user_meta_data ->> 'timezone';

  if v_timezone is null or not public.is_valid_timezone(v_timezone) then
    v_timezone := 'Africa/Lagos';
  end if;

  insert into public.profiles (id, full_name, timezone)
  values (
    new.id,
    nullif(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''),
    v_timezone
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- Indexes for common access paths
-- -----------------------------------------------------------------------------

create index goals_user_status_idx on public.goals (user_id, status);
create index goals_user_target_date_idx on public.goals (user_id, target_date);

create index milestones_goal_position_idx on public.milestones (goal_id, position);
create index milestones_user_idx on public.milestones (user_id);

create index tasks_user_due_date_idx on public.tasks (user_id, due_date);
create index tasks_user_status_idx on public.tasks (user_id, status);
create index tasks_goal_idx on public.tasks (goal_id);
create index tasks_milestone_idx on public.tasks (milestone_id);
create index tasks_user_reminder_idx on public.tasks (user_id, reminder_at)
  where reminder_at is not null;

create index habits_user_active_idx on public.habits (user_id, is_active);

create index habit_logs_user_date_idx on public.habit_logs (user_id, completion_date);

create index notifications_user_created_idx on public.notifications (user_id, created_at desc);
create index notifications_user_unread_idx on public.notifications (user_id)
  where read_at is null;
create index notifications_due_idx on public.notifications (status, scheduled_at)
  where scheduled_at is not null;
