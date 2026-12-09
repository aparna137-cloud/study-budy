-- ============================================================================
-- DUO — Two-Person Study & Progress Tracker
-- Complete PostgreSQL / Supabase Schema, Row Level Security, RPCs & Realtime
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. PROFILES
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  participant_key text unique not null check (participant_key in ('aparna', 'shreya')),
  display_name text not null,
  nickname text not null,
  discipline text not null,
  tracking_start_date date not null default '2026-12-01',
  timezone text not null default 'Asia/Kolkata',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 2. GOALS (Private by default; owner-only RLS on base table)
-- ----------------------------------------------------------------------------
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text not null default '',
  category text not null default 'General',
  start_date date not null default current_date,
  target_date date not null,
  target_value numeric not null default 100 check (target_value > 0),
  unit text not null default 'units',
  current_progress numeric not null default 0 check (current_progress >= 0),
  status text not null default 'not_started' check (
    status in ('not_started', 'in_progress', 'on_hold', 'completed')
  ),
  personal_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_goals_user_id on public.goals(user_id);

-- ----------------------------------------------------------------------------
-- 3. STUDY SESSIONS (Shared daily study record; owner-only mutation)
-- ----------------------------------------------------------------------------
create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  participant_key text not null check (participant_key in ('aparna', 'shreya')),
  session_date date not null,
  subject text not null,
  topic text not null,
  task_description text not null default '',
  start_time time not null,
  end_time time not null,
  duration_minutes integer not null check (duration_minutes > 0),
  additional_info text not null default '',
  questions_attempted integer check (questions_attempted is null or questions_attempted >= 0),
  questions_solved integer check (questions_solved is null or questions_solved >= 0),
  problems_solved integer check (problems_solved is null or problems_solved >= 0),
  category text not null default 'Theory' check (
    category in (
      'Theory',
      'Problem Solving',
      'Revision',
      'Coding/Practical',
      'Mock Test',
      'Project Work',
      'Other'
    )
  ),
  linked_goal_id uuid references public.goals(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_study_sessions_user_date
  on public.study_sessions(user_id, session_date);
create index if not exists idx_study_sessions_participant_date
  on public.study_sessions(participant_key, session_date);

-- Prevent exact duplicate session submissions
create unique index if not exists idx_study_sessions_no_exact_dup
  on public.study_sessions(user_id, session_date, start_time, end_time, subject, topic);

-- ----------------------------------------------------------------------------
-- 4. DAILY STATUS (Explicit "No Study" marker; absence = "No Entry")
-- ----------------------------------------------------------------------------
create table if not exists public.daily_status (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  participant_key text not null check (participant_key in ('aparna', 'shreya')),
  status_date date not null,
  status text not null check (status in ('no_study')),
  note text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, status_date)
);

create index if not exists idx_daily_status_participant_date
  on public.daily_status(participant_key, status_date);

-- ----------------------------------------------------------------------------
-- 5. GOAL PROGRESS HISTORY (Prevents double-counting via unique session index)
-- ----------------------------------------------------------------------------
create table if not exists public.goal_progress_history (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  linked_session_id uuid references public.study_sessions(id) on delete set null,
  delta_amount numeric not null,
  new_total numeric not null,
  note text not null default '',
  recorded_at timestamptz not null default now()
);

create unique index if not exists idx_goal_progress_unique_session
  on public.goal_progress_history(goal_id, linked_session_id)
  where linked_session_id is not null;

-- ----------------------------------------------------------------------------
-- 6. GOAL SHARES (Per-goal selective sharing controls)
-- ----------------------------------------------------------------------------
create table if not exists public.goal_shares (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null unique references public.goals(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  shared_with_user_id uuid not null references public.profiles(id) on delete cascade,
  share_title boolean not null default true,
  share_target boolean not null default true,
  share_progress boolean not null default true,
  share_percentage boolean not null default true,
  share_updates boolean not null default true,
  share_notes boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (owner_id <> shared_with_user_id)
);

-- ----------------------------------------------------------------------------
-- 7. SHARED PREFERENCES
-- ----------------------------------------------------------------------------
create table if not exists public.shared_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  tracking_start_date date not null default '2026-12-01',
  timezone text not null default 'Asia/Kolkata',
  daily_target_minutes integer not null default 180 check (daily_target_minutes > 0),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- UPDATED_AT TRIGGER
-- ----------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
for each row execute function public.handle_updated_at();

drop trigger if exists trg_goals_updated_at on public.goals;
create trigger trg_goals_updated_at before update on public.goals
for each row execute function public.handle_updated_at();

drop trigger if exists trg_study_sessions_updated_at on public.study_sessions;
create trigger trg_study_sessions_updated_at before update on public.study_sessions
for each row execute function public.handle_updated_at();

drop trigger if exists trg_goal_shares_updated_at on public.goal_shares;
create trigger trg_goal_shares_updated_at before update on public.goal_shares
for each row execute function public.handle_updated_at();

drop trigger if exists trg_shared_preferences_updated_at on public.shared_preferences;
create trigger trg_shared_preferences_updated_at before update on public.shared_preferences
for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.study_sessions enable row level security;
alter table public.daily_status enable row level security;
alter table public.goals enable row level security;
alter table public.goal_progress_history enable row level security;
alter table public.goal_shares enable row level security;
alter table public.shared_preferences enable row level security;

-- PROFILES: Authenticated users can view both profiles; only edit own
drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- STUDY SESSIONS: Both authenticated participants can read; only owner mutates
drop policy if exists "study_sessions_select_authenticated" on public.study_sessions;
create policy "study_sessions_select_authenticated"
  on public.study_sessions for select
  to authenticated
  using (true);

drop policy if exists "study_sessions_insert_own" on public.study_sessions;
create policy "study_sessions_insert_own"
  on public.study_sessions for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "study_sessions_update_own" on public.study_sessions;
create policy "study_sessions_update_own"
  on public.study_sessions for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "study_sessions_delete_own" on public.study_sessions;
create policy "study_sessions_delete_own"
  on public.study_sessions for delete
  to authenticated
  using (auth.uid() = user_id);

-- DAILY STATUS: Both authenticated participants can read; only owner mutates
drop policy if exists "daily_status_select_authenticated" on public.daily_status;
create policy "daily_status_select_authenticated"
  on public.daily_status for select
  to authenticated
  using (true);

drop policy if exists "daily_status_insert_own" on public.daily_status;
create policy "daily_status_insert_own"
  on public.daily_status for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "daily_status_update_own" on public.daily_status;
create policy "daily_status_update_own"
  on public.daily_status for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "daily_status_delete_own" on public.daily_status;
create policy "daily_status_delete_own"
  on public.daily_status for delete
  to authenticated
  using (auth.uid() = user_id);

-- GOALS: STRICTLY PRIVATE TO OWNER ON BASE TABLE
-- Recipients NEVER get direct SELECT on public.goals, preventing personal_notes leakage.
-- Shared projections are served exclusively through get_shared_goals_for_me().
drop policy if exists "goals_owner_only_all" on public.goals;
create policy "goals_owner_only_all"
  on public.goals for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- GOAL PROGRESS HISTORY: STRICTLY PRIVATE TO OWNER ON BASE TABLE
drop policy if exists "goal_progress_history_owner_only_all" on public.goal_progress_history;
create policy "goal_progress_history_owner_only_all"
  on public.goal_progress_history for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- GOAL SHARES: Owner manages; recipient can inspect share records targeting them
drop policy if exists "goal_shares_select_owner_or_recipient" on public.goal_shares;
create policy "goal_shares_select_owner_or_recipient"
  on public.goal_shares for select
  to authenticated
  using (auth.uid() = owner_id or auth.uid() = shared_with_user_id);

drop policy if exists "goal_shares_insert_owner" on public.goal_shares;
create policy "goal_shares_insert_owner"
  on public.goal_shares for insert
  to authenticated
  with check (
    auth.uid() = owner_id
    and exists (
      select 1 from public.goals g
      where g.id = goal_id and g.user_id = auth.uid()
    )
  );

drop policy if exists "goal_shares_update_owner" on public.goal_shares;
create policy "goal_shares_update_owner"
  on public.goal_shares for update
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "goal_shares_delete_owner" on public.goal_shares;
create policy "goal_shares_delete_owner"
  on public.goal_shares for delete
  to authenticated
  using (auth.uid() = owner_id);

-- SHARED PREFERENCES: Owner mutates, authenticated users can read tracking window
drop policy if exists "shared_preferences_select_authenticated" on public.shared_preferences;
create policy "shared_preferences_select_authenticated"
  on public.shared_preferences for select
  to authenticated
  using (true);

drop policy if exists "shared_preferences_owner_write" on public.shared_preferences;
create policy "shared_preferences_owner_write"
  on public.shared_preferences for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- SECURE FIELD-FILTERED RPC FOR SHARED GOALS (Enforces column-level privacy)
-- ----------------------------------------------------------------------------
create or replace function public.get_shared_goals_for_me()
returns table (
  share_id uuid,
  goal_id uuid,
  owner_id uuid,
  owner_participant_key text,
  owner_display_name text,
  title text,
  description text,
  category text,
  start_date date,
  target_date date,
  target_value numeric,
  unit text,
  current_progress numeric,
  completion_percentage numeric,
  status text,
  personal_notes text,
  share_target boolean,
  share_progress boolean,
  share_percentage boolean,
  share_updates boolean,
  share_notes boolean,
  progress_updates jsonb
)
language sql
security definer
set search_path = public
as $$
  select
    gs.id as share_id,
    g.id as goal_id,
    gs.owner_id,
    p.participant_key as owner_participant_key,
    p.display_name as owner_display_name,
    g.title,
    g.description,
    g.category,
    g.start_date,
    g.target_date,
    case when gs.share_target then g.target_value else null end as target_value,
    case when gs.share_target then g.unit else null end as unit,
    case when gs.share_progress then g.current_progress else null end as current_progress,
    case
      when gs.share_percentage then round((least(g.current_progress / nullif(g.target_value, 0), 1) * 100)::numeric, 1)
      else null
    end as completion_percentage,
    g.status,
    case when gs.share_notes then g.personal_notes else null end as personal_notes,
    gs.share_target,
    gs.share_progress,
    gs.share_percentage,
    gs.share_updates,
    gs.share_notes,
    case
      when gs.share_updates then coalesce(
        (
          select jsonb_agg(
            jsonb_build_object(
              'id', h.id,
              'delta_amount', h.delta_amount,
              'new_total', h.new_total,
              'note', h.note,
              'recorded_at', h.recorded_at
            )
            order by h.recorded_at desc
          )
          from public.goal_progress_history h
          where h.goal_id = g.id
        ),
        '[]'::jsonb
      )
      else '[]'::jsonb
    end as progress_updates
  from public.goal_shares gs
  join public.goals g on g.id = gs.goal_id
  join public.profiles p on p.id = gs.owner_id
  where gs.shared_with_user_id = auth.uid();
$$;

revoke all on function public.get_shared_goals_for_me() from public;
grant execute on function public.get_shared_goals_for_me() to authenticated;

-- ----------------------------------------------------------------------------
-- SHARED GOAL REALTIME NOTIFICATION TRIGGER
-- Keeps goals & personal_notes strictly private on base tables while notifying
-- recipients via goal_shares whenever a shared goal's progress/status updates.
-- ----------------------------------------------------------------------------
create or replace function public.notify_shared_goal_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_goal_id uuid;
begin
  target_goal_id := case
    when tg_table_name = 'goals' then new.id
    when tg_op = 'DELETE' then old.goal_id
    else new.goal_id
  end;

  update public.goal_shares
  set updated_at = now()
  where goal_id = target_goal_id;

  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_goals_notify_shares on public.goals;
create trigger trg_goals_notify_shares
after update of title, description, category, target_date, target_value, unit, current_progress, status, personal_notes
on public.goals
for each row execute function public.notify_shared_goal_update();

drop trigger if exists trg_goal_history_notify_shares on public.goal_progress_history;
create trigger trg_goal_history_notify_shares
after insert or delete on public.goal_progress_history
for each row execute function public.notify_shared_goal_update();

-- ----------------------------------------------------------------------------
-- REALTIME PUBLICATION
-- ----------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'study_sessions'
  ) then
    alter publication supabase_realtime add table public.study_sessions;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'daily_status'
  ) then
    alter publication supabase_realtime add table public.daily_status;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'goal_shares'
  ) then
    alter publication supabase_realtime add table public.goal_shares;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'profiles'
  ) then
    alter publication supabase_realtime add table public.profiles;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'shared_preferences'
  ) then
    alter publication supabase_realtime add table public.shared_preferences;
  end if;
end $$;
