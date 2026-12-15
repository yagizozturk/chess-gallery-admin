-- =============================================================================
-- Manual coin adjustments (chess-gallery-admin)
--
-- The admin panel corrects a player's balance with a ledger row of reason
-- 'admin_adjustment' (positive or negative amount, never taking the balance
-- below zero; the panel checks that). The reason text is required and stored
-- in note; created_by is the admin. Like every ledger row, adjustments count
-- in the balance and in both leaderboards (weekly by created_at).
--
-- The new enum value is not used in this migration, so it may sit in the same
-- file as the columns.
-- =============================================================================

alter type public.currency_reason add value if not exists 'admin_adjustment';

alter table public.currency_ledger
  add column note text check (note is null or char_length(note) <= 500),
  add column created_by uuid;

comment on column public.currency_ledger.note is
  'Why the row was written by hand (admin_adjustment); null for rows the game writes.';
comment on column public.currency_ledger.created_by is
  'Admin (auth.users id) who wrote an admin_adjustment row; null for rows the game writes.';
