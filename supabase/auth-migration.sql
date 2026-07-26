-- ============================================================
-- PrepPilot: Auth migration (run in Supabase SQL Editor)
-- Replaces anonymous public.users with Supabase Auth (auth.users)
-- and enables RLS so each user only sees their own data.
-- ============================================================

-- 1) Wipe demo/anonymous rows that cannot map to auth.users.
--    Safe for hackathon reset; do not run if you need to keep old data.
truncate table
  progress_snapshots,
  responses,
  questions,
  sessions
cascade;

-- 2) Drop FK from sessions → public.users, then drop public.users
alter table sessions drop constraint if exists sessions_user_id_fkey;
drop table if exists users;

-- 3) Point sessions.user_id at auth.users
--    (null rows were cleared by truncate above)
alter table sessions
  alter column user_id set not null;

alter table sessions
  add constraint sessions_user_id_fkey
  foreign key (user_id)
  references auth.users (id)
  on delete cascade;

-- ============================================================
-- 4) Row Level Security
--    API routes that use the service_role key bypass RLS (by design).
--    These policies protect any access made with the anon/authenticated key.
-- ============================================================

alter table sessions enable row level security;
alter table questions enable row level security;
alter table responses enable row level security;
alter table progress_snapshots enable row level security;

-- ---- sessions: owner can CRUD their own rows ----
drop policy if exists "sessions_select_own" on sessions;
create policy "sessions_select_own"
  on sessions for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "sessions_insert_own" on sessions;
create policy "sessions_insert_own"
  on sessions for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "sessions_update_own" on sessions;
create policy "sessions_update_own"
  on sessions for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "sessions_delete_own" on sessions;
create policy "sessions_delete_own"
  on sessions for delete
  to authenticated
  using (user_id = auth.uid());

-- ---- questions: allowed if parent session belongs to auth.uid() ----
drop policy if exists "questions_select_own" on questions;
create policy "questions_select_own"
  on questions for select
  to authenticated
  using (
    exists (
      select 1 from sessions s
      where s.id = questions.session_id
        and s.user_id = auth.uid()
    )
  );

drop policy if exists "questions_insert_own" on questions;
create policy "questions_insert_own"
  on questions for insert
  to authenticated
  with check (
    exists (
      select 1 from sessions s
      where s.id = questions.session_id
        and s.user_id = auth.uid()
    )
  );

drop policy if exists "questions_update_own" on questions;
create policy "questions_update_own"
  on questions for update
  to authenticated
  using (
    exists (
      select 1 from sessions s
      where s.id = questions.session_id
        and s.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from sessions s
      where s.id = questions.session_id
        and s.user_id = auth.uid()
    )
  );

drop policy if exists "questions_delete_own" on questions;
create policy "questions_delete_own"
  on questions for delete
  to authenticated
  using (
    exists (
      select 1 from sessions s
      where s.id = questions.session_id
        and s.user_id = auth.uid()
    )
  );

-- ---- responses: via question → session ownership ----
drop policy if exists "responses_select_own" on responses;
create policy "responses_select_own"
  on responses for select
  to authenticated
  using (
    exists (
      select 1
      from questions q
      join sessions s on s.id = q.session_id
      where q.id = responses.question_id
        and s.user_id = auth.uid()
    )
  );

drop policy if exists "responses_insert_own" on responses;
create policy "responses_insert_own"
  on responses for insert
  to authenticated
  with check (
    exists (
      select 1
      from questions q
      join sessions s on s.id = q.session_id
      where q.id = responses.question_id
        and s.user_id = auth.uid()
    )
  );

drop policy if exists "responses_update_own" on responses;
create policy "responses_update_own"
  on responses for update
  to authenticated
  using (
    exists (
      select 1
      from questions q
      join sessions s on s.id = q.session_id
      where q.id = responses.question_id
        and s.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from questions q
      join sessions s on s.id = q.session_id
      where q.id = responses.question_id
        and s.user_id = auth.uid()
    )
  );

drop policy if exists "responses_delete_own" on responses;
create policy "responses_delete_own"
  on responses for delete
  to authenticated
  using (
    exists (
      select 1
      from questions q
      join sessions s on s.id = q.session_id
      where q.id = responses.question_id
        and s.user_id = auth.uid()
    )
  );

-- ---- progress_snapshots: via session ownership ----
drop policy if exists "snapshots_select_own" on progress_snapshots;
create policy "snapshots_select_own"
  on progress_snapshots for select
  to authenticated
  using (
    exists (
      select 1 from sessions s
      where s.id = progress_snapshots.session_id
        and s.user_id = auth.uid()
    )
  );

drop policy if exists "snapshots_insert_own" on progress_snapshots;
create policy "snapshots_insert_own"
  on progress_snapshots for insert
  to authenticated
  with check (
    exists (
      select 1 from sessions s
      where s.id = progress_snapshots.session_id
        and s.user_id = auth.uid()
    )
  );

drop policy if exists "snapshots_update_own" on progress_snapshots;
create policy "snapshots_update_own"
  on progress_snapshots for update
  to authenticated
  using (
    exists (
      select 1 from sessions s
      where s.id = progress_snapshots.session_id
        and s.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from sessions s
      where s.id = progress_snapshots.session_id
        and s.user_id = auth.uid()
    )
  );

drop policy if exists "snapshots_delete_own" on progress_snapshots;
create policy "snapshots_delete_own"
  on progress_snapshots for delete
  to authenticated
  using (
    exists (
      select 1 from sessions s
      where s.id = progress_snapshots.session_id
        and s.user_id = auth.uid()
    )
  );
