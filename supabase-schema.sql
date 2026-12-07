-- جمهورنا database schema for Supabase (Postgres)
-- Run this script in Supabase Dashboard > SQL Editor.
-- The frontend uses anonymous Supabase Auth; enable Anonymous Sign-Ins in Auth settings.

create table if not exists public.match_predictions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  match_id text not null check (char_length(match_id) between 1 and 100),
  choice text not null check (choice in ('home', 'draw', 'away')),
  created_at timestamptz not null default now(),
  unique (user_id, match_id)
);

create table if not exists public.fan_supports (
  user_id uuid primary key references auth.users(id) on delete cascade,
  team_name text not null check (team_name in ('الترجي الرياضي', 'النادي الإفريقي', 'النجم الساحلي', 'النادي الصفاقسي')),
  created_at timestamptz not null default now()
);

alter table public.match_predictions enable row level security;
alter table public.fan_supports enable row level security;

-- A visitor may read and change only their own prediction. Prediction totals are not exposed.
create policy "Users read own predictions" on public.match_predictions
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users insert own predictions" on public.match_predictions
  for insert to authenticated with check ((select auth.uid()) = user_id);

-- Fan support choices are public for rendering the leaderboard; each user controls only their row.
create policy "Anyone can read fan support" on public.fan_supports
  for select to authenticated using (true);
create policy "Users insert own fan support" on public.fan_supports
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update own fan support" on public.fan_supports
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users delete own fan support" on public.fan_supports
  for delete to authenticated using ((select auth.uid()) = user_id);

create index if not exists match_predictions_match_id_idx on public.match_predictions (match_id);
grant select, insert on public.match_predictions to authenticated;
grant select, insert, update, delete on public.fan_supports to authenticated;
