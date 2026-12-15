-- =============================================================================
-- Banning players (chess-gallery-admin)
--
-- The admin panel bans a player in two ways at once:
--   1. Supabase Auth ban (auth admin API, ban_duration): the session cannot be
--      refreshed. Needs no migration. Players are anonymous, so the app may
--      simply sign in again as a new anonymous user; hence also:
--   2. profiles.banned_at / ban_reason (this migration): a banned player's
--      game writes are refused with 'player_banned' (attempts, moves, saves,
--      guesses, progress, name changes), and they leave the leaderboards.
--
-- The refusal is done by triggers, so the game RPCs keep their bodies. Writes
-- made with the service role (the admin panel) are never refused.
-- The app should show a message for the error 'player_banned'.
-- =============================================================================

alter table public.profiles
  add column banned_at timestamptz,
  add column ban_reason text check (ban_reason is null or char_length(ban_reason) <= 500);

comment on column public.profiles.banned_at is
  'Set by the admin panel. While set, the player''s game writes are refused (player_banned) and they are left off the leaderboards.';

create index profiles_banned_idx on public.profiles (banned_at) where banned_at is not null;

-- -----------------------------------------------------------------------------
-- Refuse a banned player's writes
-- -----------------------------------------------------------------------------
create function private.refuse_banned_player()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
begin
  -- The admin panel (service role) may change anything.
  if coalesce((select auth.role()), '') = 'service_role' then
    return coalesce(new, old);
  end if;

  -- Separate statements: a record field is resolved when its statement runs.
  if tg_table_name = 'profiles' then
    v_user_id := new.id;
  else
    v_user_id := new.user_id;
  end if;

  if exists (select 1 from public.profiles p where p.id = v_user_id and p.banned_at is not null) then
    raise exception 'player_banned' using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function private.refuse_banned_player() from public;

create trigger puzzle_attempts_refuse_banned
before insert or update on public.puzzle_attempts
for each row execute function private.refuse_banned_player();

create trigger guess_attempts_refuse_banned
before insert on public.guess_attempts
for each row execute function private.refuse_banned_player();

create trigger player_progress_refuse_banned
before insert on public.player_progress
for each row execute function private.refuse_banned_player();

-- Name changes (set_display_name); the ban columns themselves are written by the service role only.
create trigger profiles_refuse_banned
before update of display_name on public.profiles
for each row execute function private.refuse_banned_player();

-- -----------------------------------------------------------------------------
-- Leaderboards without banned players
-- -----------------------------------------------------------------------------
create or replace view public.leaderboard_all_time
with (security_invoker = false)
as
select
  l.user_id,
  p.display_name,
  sum(l.amount)::bigint as coins,
  rank() over (order by sum(l.amount) desc) as rank
from public.currency_ledger l
join public.profiles p on p.id = l.user_id
where p.banned_at is null
group by l.user_id, p.display_name
having sum(l.amount) > 0;

create or replace view public.leaderboard_weekly
with (security_invoker = false)
as
select
  l.user_id,
  p.display_name,
  sum(l.amount)::bigint as coins,
  rank() over (order by sum(l.amount) desc) as rank,
  (date_trunc('week', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul') as week_start
from public.currency_ledger l
join public.profiles p on p.id = l.user_id
where l.created_at >= (date_trunc('week', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul')
  and p.banned_at is null
group by l.user_id, p.display_name
having sum(l.amount) > 0;

-- get_leaderboard: body as in 20261214140000_leaderboard.sql, banned players left out.
create or replace function public.get_leaderboard(p_period text, p_limit integer default 50)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_week_start timestamp := date_trunc('week', now() at time zone 'Europe/Istanbul');
  v_limit integer := least(greatest(coalesce(p_limit, 50), 1), 100);
  v_from timestamptz;
  v_ends_at timestamptz;
  v_result jsonb;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  if p_period = 'weekly' then
    v_from := v_week_start at time zone 'Europe/Istanbul';
    v_ends_at := (v_week_start + interval '7 days') at time zone 'Europe/Istanbul';
  elsif p_period = 'all_time' then
    v_from := null;
    v_ends_at := null;
  else
    raise exception 'invalid_period' using errcode = '22023';
  end if;

  with totals as (
    select l.user_id, sum(l.amount)::bigint as coins
    from public.currency_ledger l
    where v_from is null or l.created_at >= v_from
    group by l.user_id
    having sum(l.amount) > 0
  ),
  ranked as (
    select
      t.user_id,
      t.coins,
      p.display_name,
      p.start_level,
      rank() over (order by t.coins desc) as rank,
      -- Order inside a tie, so the list and the podium do not shuffle between loads.
      row_number() over (order by t.coins desc, lower(p.display_name), t.user_id) as position
    from totals t
    join public.profiles p on p.id = t.user_id
    -- Banned players are not on the board (the caller still gets their own row in 'me').
    where p.banned_at is null
  )
  select jsonb_build_object(
    'period', p_period,
    'ends_at', v_ends_at,
    'entries', coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'rank', r.rank,
            'display_name', r.display_name,
            'coins', r.coins,
            'start_level', r.start_level,
            'is_me', r.user_id = v_user_id
          )
          order by r.position
        )
        from ranked r
        where r.position <= v_limit
      ),
      '[]'::jsonb
    ),
    -- The caller, always: rank null and 0 coins when they have earned nothing in the period.
    'me', (
      select jsonb_build_object(
        'rank', r.rank,
        'display_name', p.display_name,
        'coins', coalesce(r.coins, 0),
        'start_level', p.start_level,
        'is_me', true
      )
      from public.profiles p
      left join ranked r on r.user_id = p.id
      where p.id = v_user_id
    )
  )
  into v_result;

  return v_result;
end;
$$;

revoke all on function public.get_leaderboard(text, integer) from public, anon;
grant execute on function public.get_leaderboard(text, integer) to authenticated;
