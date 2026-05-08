-- =========================================================
-- Add betting-round tracking (preflop / flop / turn / river)
-- =========================================================

alter table public.hands
  add column if not exists current_round text not null default 'preflop'
  check (current_round in ('preflop','flop','turn','river','showdown'));

alter table public.bets
  add column if not exists round text not null default 'preflop'
  check (round in ('preflop','flop','turn','river'));

create index if not exists bets_round_idx on public.bets(hand_id, round);
