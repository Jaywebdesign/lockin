-- =============================================================================
-- LOCKIN — 0003 Harden cross-table ownership links
--
-- The child tables already enforced ownership with composite foreign keys
-- (milestones -> goals, habit_logs -> habits). Tasks and notifications still
-- used single-column FKs plus RLS-dependent triggers, which could be bypassed
-- by referencing another user's row id because RLS hides that row from the
-- trigger's lookup.
--
-- This migration adds composite FKs so the database itself guarantees that
-- a task / notification can only reference goals, milestones and tasks owned
-- by the same user. ON DELETE SET NULL targets only the nullable link column
-- (PostgreSQL 15+ column list) so user_id stays intact.
-- =============================================================================

-- Parent keys needed by the composite FKs.
alter table public.milestones
  add constraint milestones_id_user_unique unique (id, user_id);

alter table public.tasks
  add constraint tasks_id_user_unique unique (id, user_id);

-- -----------------------------------------------------------------------------
-- tasks: goal + milestone links must belong to the task's owner
-- -----------------------------------------------------------------------------

alter table public.tasks
  drop constraint tasks_goal_id_fkey,
  drop constraint tasks_milestone_id_fkey;

alter table public.tasks
  add constraint tasks_goal_owner_fk
    foreign key (goal_id, user_id)
    references public.goals (id, user_id)
    on delete set null (goal_id),
  add constraint tasks_milestone_owner_fk
    foreign key (milestone_id, user_id)
    references public.milestones (id, user_id)
    on delete set null (milestone_id);

-- -----------------------------------------------------------------------------
-- notifications: related task + goal links must belong to the recipient
-- -----------------------------------------------------------------------------

alter table public.notifications
  drop constraint notifications_related_task_id_fkey,
  drop constraint notifications_related_goal_id_fkey;

alter table public.notifications
  add constraint notifications_task_owner_fk
    foreign key (related_task_id, user_id)
    references public.tasks (id, user_id)
    on delete set null (related_task_id),
  add constraint notifications_goal_owner_fk
    foreign key (related_goal_id, user_id)
    references public.goals (id, user_id)
    on delete set null (related_goal_id);

-- -----------------------------------------------------------------------------
-- Make the task consistency trigger cascade-safe.
--
-- When a goal is deleted, the composite FK sets tasks.goal_id to NULL. If the
-- task still carries a milestone at that instant, the old trigger would try
-- to re-derive goal_id from the milestone. Detect "goal link was cleared while
-- milestone unchanged" and clear the milestone link too (cascades or a user
-- explicitly unlinking the goal). Composite FKs remain the hard ownership
-- guarantee; this trigger only keeps goal/milestone pairs consistent.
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
  if tg_op = 'UPDATE'
     and new.goal_id is null
     and old.goal_id is not null
     and new.milestone_id is not distinct from old.milestone_id then
    new.milestone_id := null;
    return new;
  end if;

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

revoke execute on function public.enforce_task_links() from public, anon, authenticated;
