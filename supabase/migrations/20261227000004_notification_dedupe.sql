-- Reminder sync can run concurrently (page render + notification bell refresh),
-- so derived in-app reminders need a database-level idempotency key. NULL keys
-- are allowed and stay distinct, so seeded/manual notifications are unaffected.
alter table public.notifications
  add column dedupe_key text
    check (dedupe_key is null or char_length(dedupe_key) between 1 and 200);

create unique index notifications_user_dedupe_key_idx
  on public.notifications (user_id, dedupe_key);
