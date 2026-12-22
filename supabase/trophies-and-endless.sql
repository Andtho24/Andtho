-- Run once in Supabase (SQL Editor) BEFORE the redesign goes live. Safe to run again.
-- Deletes nothing and changes no existing games.

-- 1) Allow the new status "ongoing" (Endless games)
alter table public.games drop constraint if exists games_status_check;
alter table public.games add constraint games_status_check
  check (status in ('playing', 'completed', 'ongoing', 'planned', 'backlog'));

-- 2) Single trophies from the PSN sync, for "Recent trophies"
create table if not exists public.psn_trophies (
  id         text primary key,            -- PSN title id + trophy id
  game_id    text not null references public.games (id) on delete cascade,
  name       text not null,
  detail     text,
  type       text not null default 'bronze' check (type in ('bronze', 'silver', 'gold', 'platinum')),
  rarity     numeric,                     -- % of players
  hidden     boolean not null default false,
  earned_at  timestamptz not null
);
create index if not exists psn_trophies_earned_idx on public.psn_trophies (earned_at desc);

-- Everyone can read. Only the sync (service key) can write.
alter table public.psn_trophies enable row level security;
drop policy if exists "Everyone can read trophies" on public.psn_trophies;
create policy "Everyone can read trophies" on public.psn_trophies for select using (true);
revoke insert, update, delete on public.psn_trophies from anon, authenticated;
grant select on public.psn_trophies to anon, authenticated;
grant all on public.psn_trophies to service_role;
