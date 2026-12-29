-- =============================================================================
-- LOCKIN — 0002 Row Level Security policies
-- Every user-owned table is restricted to rows owned by auth.uid().
-- Parent/child ownership (milestone -> goal, habit_log -> habit, task links,
-- notification links) is additionally enforced by constraints/triggers in 0001.
-- =============================================================================

alter table public.profiles enable row level security;
alter table public.goals enable row level security;
alter table public.milestones enable row level security;
alter table public.tasks enable row level security;
alter table public.habits enable row level security;
alter table public.habit_logs enable row level security;
alter table public.notifications enable row level security;
alter table public.weekly_reviews enable row level security;

-- -----------------------------------------------------------------------------
-- profiles (owner key is id)
-- -----------------------------------------------------------------------------

create policy "profiles_select_own"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

create policy "profiles_insert_own"
  on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));

create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- -----------------------------------------------------------------------------
-- goals
-- -----------------------------------------------------------------------------

create policy "goals_select_own"
  on public.goals for select to authenticated
  using (user_id = (select auth.uid()));

create policy "goals_insert_own"
  on public.goals for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "goals_update_own"
  on public.goals for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "goals_delete_own"
  on public.goals for delete to authenticated
  using (user_id = (select auth.uid()));

-- -----------------------------------------------------------------------------
-- milestones
-- -----------------------------------------------------------------------------

create policy "milestones_select_own"
  on public.milestones for select to authenticated
  using (user_id = (select auth.uid()));

create policy "milestones_insert_own"
  on public.milestones for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "milestones_update_own"
  on public.milestones for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "milestones_delete_own"
  on public.milestones for delete to authenticated
  using (user_id = (select auth.uid()));

-- -----------------------------------------------------------------------------
-- tasks
-- -----------------------------------------------------------------------------

create policy "tasks_select_own"
  on public.tasks for select to authenticated
  using (user_id = (select auth.uid()));

create policy "tasks_insert_own"
  on public.tasks for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "tasks_update_own"
  on public.tasks for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "tasks_delete_own"
  on public.tasks for delete to authenticated
  using (user_id = (select auth.uid()));

-- -----------------------------------------------------------------------------
-- habits
-- -----------------------------------------------------------------------------

create policy "habits_select_own"
  on public.habits for select to authenticated
  using (user_id = (select auth.uid()));

create policy "habits_insert_own"
  on public.habits for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "habits_update_own"
  on public.habits for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "habits_delete_own"
  on public.habits for delete to authenticated
  using (user_id = (select auth.uid()));

-- -----------------------------------------------------------------------------
-- habit_logs
-- -----------------------------------------------------------------------------

create policy "habit_logs_select_own"
  on public.habit_logs for select to authenticated
  using (user_id = (select auth.uid()));

create policy "habit_logs_insert_own"
  on public.habit_logs for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "habit_logs_update_own"
  on public.habit_logs for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "habit_logs_delete_own"
  on public.habit_logs for delete to authenticated
  using (user_id = (select auth.uid()));

-- -----------------------------------------------------------------------------
-- notifications
-- -----------------------------------------------------------------------------

create policy "notifications_select_own"
  on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));

create policy "notifications_insert_own"
  on public.notifications for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "notifications_update_own"
  on public.notifications for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "notifications_delete_own"
  on public.notifications for delete to authenticated
  using (user_id = (select auth.uid()));

-- -----------------------------------------------------------------------------
-- weekly_reviews
-- -----------------------------------------------------------------------------

create policy "weekly_reviews_select_own"
  on public.weekly_reviews for select to authenticated
  using (user_id = (select auth.uid()));

create policy "weekly_reviews_insert_own"
  on public.weekly_reviews for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "weekly_reviews_update_own"
  on public.weekly_reviews for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "weekly_reviews_delete_own"
  on public.weekly_reviews for delete to authenticated
  using (user_id = (select auth.uid()));

-- -----------------------------------------------------------------------------
-- Privileges: authenticated users only; anonymous access gets nothing.
-- (RLS still limits every role that is not the table owner / service_role.)
-- -----------------------------------------------------------------------------

revoke all on
  public.profiles,
  public.goals,
  public.milestones,
  public.tasks,
  public.habits,
  public.habit_logs,
  public.notifications,
  public.weekly_reviews
from anon;

grant select, insert, update, delete on
  public.profiles,
  public.goals,
  public.milestones,
  public.tasks,
  public.habits,
  public.habit_logs,
  public.notifications,
  public.weekly_reviews
to authenticated;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.enforce_task_links() from public, anon, authenticated;
revoke execute on function public.enforce_notification_links() from public, anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;
