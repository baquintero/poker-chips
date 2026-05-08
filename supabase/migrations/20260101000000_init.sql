-- =========================================================
-- Royal Felt — Chip Tracker schema + RLS
-- =========================================================

create extension if not exists "uuid-ossp";

-- ---------- TABLES ----------

create table if not exists public.rooms (
  id              uuid primary key default uuid_generate_v4(),
  code            text not null unique check (char_length(code) = 6),
  host_id         uuid not null,
  name            text not null,
  initial_chips   integer not null default 1000 check (initial_chips > 0),
  status          text not null default 'waiting'
                    check (status in ('waiting','playing','ended')),
  allow_rebuy     boolean not null default true,
  created_at      timestamptz not null default now()
);

create index if not exists rooms_code_idx on public.rooms(code);
create index if not exists rooms_status_idx on public.rooms(status);

create table if not exists public.players (
  id              uuid primary key default uuid_generate_v4(),
  room_id         uuid not null references public.rooms(id) on delete cascade,
  user_id         uuid not null,
  display_name    text not null,
  chips           integer not null default 0 check (chips >= 0),
  seat_number     integer not null,
  is_host         boolean not null default false,
  is_eliminated   boolean not null default false,
  joined_at       timestamptz not null default now(),
  unique (room_id, user_id),
  unique (room_id, seat_number)
);

create index if not exists players_room_idx on public.players(room_id);
create index if not exists players_user_idx on public.players(user_id);

create table if not exists public.hands (
  id              uuid primary key default uuid_generate_v4(),
  room_id         uuid not null references public.rooms(id) on delete cascade,
  hand_number     integer not null,
  pot             integer not null default 0 check (pot >= 0),
  status          text not null default 'active'
                    check (status in ('active','completed')),
  winner_id       uuid references public.players(id) on delete set null,
  started_at      timestamptz not null default now(),
  ended_at        timestamptz,
  unique (room_id, hand_number)
);

create index if not exists hands_room_idx on public.hands(room_id);
create index if not exists hands_status_idx on public.hands(status);

create table if not exists public.bets (
  id              uuid primary key default uuid_generate_v4(),
  hand_id         uuid not null references public.hands(id) on delete cascade,
  player_id       uuid not null references public.players(id) on delete cascade,
  amount          integer not null default 0 check (amount >= 0),
  action          text not null
                    check (action in ('bet','call','raise','check','fold')),
  created_at      timestamptz not null default now()
);

create index if not exists bets_hand_idx on public.bets(hand_id);
create index if not exists bets_player_idx on public.bets(player_id);

-- ---------- REALTIME ----------

alter publication supabase_realtime add table public.rooms;
alter publication supabase_realtime add table public.players;
alter publication supabase_realtime add table public.hands;
alter publication supabase_realtime add table public.bets;

-- ---------- HELPER ----------

-- Returns true when the calling user is a member of the given room.
create or replace function public.is_room_member(p_room uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.players
    where room_id = p_room
      and user_id = auth.uid()
  );
$$;

create or replace function public.is_room_host(p_room uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.rooms
    where id = p_room
      and host_id = auth.uid()
  );
$$;

-- ---------- ROW LEVEL SECURITY ----------

alter table public.rooms   enable row level security;
alter table public.players enable row level security;
alter table public.hands   enable row level security;
alter table public.bets    enable row level security;

-- ROOMS
drop policy if exists rooms_select on public.rooms;
create policy rooms_select on public.rooms
  for select
  using (
    -- members can read; also allow lookup by code from anyone authenticated
    auth.role() = 'authenticated'
  );

drop policy if exists rooms_insert on public.rooms;
create policy rooms_insert on public.rooms
  for insert
  with check (host_id = auth.uid());

drop policy if exists rooms_update on public.rooms;
create policy rooms_update on public.rooms
  for update
  using (host_id = auth.uid())
  with check (host_id = auth.uid());

drop policy if exists rooms_delete on public.rooms;
create policy rooms_delete on public.rooms
  for delete
  using (host_id = auth.uid());

-- PLAYERS
-- Authenticated users can read any player row. We keep this loose because:
--   1. To compute the next seat number when joining, the new player must
--      list existing players in the target room *before* they themselves
--      are a member.
--   2. Player rows only contain a display_name and a chip count for a
--      private 6-digit-code room — nothing sensitive.
drop policy if exists players_select on public.players;
create policy players_select on public.players
  for select
  using (auth.role() = 'authenticated');

drop policy if exists players_insert on public.players;
create policy players_insert on public.players
  for insert
  with check (user_id = auth.uid());

drop policy if exists players_update on public.players;
create policy players_update on public.players
  for update
  using (
    user_id = auth.uid() or public.is_room_host(room_id)
  )
  with check (
    user_id = auth.uid() or public.is_room_host(room_id)
  );

drop policy if exists players_delete on public.players;
create policy players_delete on public.players
  for delete
  using (user_id = auth.uid() or public.is_room_host(room_id));

-- HANDS
drop policy if exists hands_select on public.hands;
create policy hands_select on public.hands
  for select
  using (public.is_room_member(room_id));

drop policy if exists hands_insert on public.hands;
create policy hands_insert on public.hands
  for insert
  with check (public.is_room_host(room_id));

drop policy if exists hands_update on public.hands;
create policy hands_update on public.hands
  for update
  using (public.is_room_host(room_id))
  with check (public.is_room_host(room_id));

-- BETS
drop policy if exists bets_select on public.bets;
create policy bets_select on public.bets
  for select
  using (
    exists (
      select 1 from public.hands h
      where h.id = bets.hand_id
        and public.is_room_member(h.room_id)
    )
  );

drop policy if exists bets_insert on public.bets;
create policy bets_insert on public.bets
  for insert
  with check (
    exists (
      select 1 from public.players p
      where p.id = bets.player_id
        and p.user_id = auth.uid()
    )
    or exists (
      select 1 from public.hands h
      where h.id = bets.hand_id
        and public.is_room_host(h.room_id)
    )
  );
