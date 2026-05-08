-- =========================================================
-- Multi-winner support: split pot when multiple players tie at showdown
-- =========================================================

alter table public.hands
  add column if not exists winner_ids uuid[] not null default array[]::uuid[];

-- (Existing scalar `winner_id` is kept for backwards compatibility — it
--  stores the FIRST winner of a hand, even when the pot was split.)
