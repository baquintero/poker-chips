-- =========================================================
-- Per-player rebuy counter
-- =========================================================

alter table public.players
  add column if not exists rebuy_count integer not null default 0
  check (rebuy_count >= 0);
