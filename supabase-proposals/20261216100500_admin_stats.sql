-- =============================================================================
-- Dashboard figures for the admin panel (chess-gallery-admin)
--
-- admin_stats(p_days): one call for the dashboard. Days are Europe/Istanbul
-- days, like the weekly leaderboard. Admin accounts (app_metadata.role =
-- 'admin') are not counted as players.
--   players            profiles that are not admins
--   onboarded          … with a start level
--   banned             … banned (0 until profiles.banned_at exists)
--   days[]             per day, oldest first:
--     active_players   distinct players with a puzzle attempt (started/saved)
--                      or a guess that day
--     puzzles_solved   attempts completed that day
--     attempts         attempts finished that day (any status but started)
--     guesses          guesses that day
--     new_players      profiles created that day
--     coins            coins earned that day (ledger sum)
-- Only the service role may call it.
-- =============================================================================

create function public.admin_stats(p_days integer default 14)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_days integer := least(greatest(coalesce(p_days, 14), 1), 366);
  v_today date := (now() at time zone 'Europe/Istanbul')::date;
  v_from timestamptz := ((v_today - (v_days - 1))::timestamp at time zone 'Europe/Istanbul');
  v_banned_column boolean := exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'banned_at'
  );
  v_banned bigint := 0;
  v_result jsonb;
begin
  if v_banned_column then
    execute 'select count(*) from public.profiles where banned_at is not null' into v_banned;
  end if;

  with admins as (
    select u.id from auth.users u where u.raw_app_meta_data ->> 'role' = 'admin'
  ),
  players as (
    select p.* from public.profiles p where p.id not in (select id from admins)
  ),
  days as (
    select d::date as day from generate_series(v_today - (v_days - 1), v_today, interval '1 day') as d
  ),
  activity as (
    select (coalesce(a.finished_at, a.started_at, a.created_at) at time zone 'Europe/Istanbul')::date as day, a.user_id
    from public.puzzle_attempts a
    where coalesce(a.finished_at, a.started_at, a.created_at) >= v_from
    union all
    select (g.created_at at time zone 'Europe/Istanbul')::date, g.user_id
    from public.guess_attempts g
    where g.created_at >= v_from
  ),
  per_day as (
    select
      d.day,
      (select count(distinct x.user_id) from activity x where x.day = d.day and x.user_id not in (select id from admins)) as active_players,
      (select count(*) from public.puzzle_attempts a
        where a.status = 'completed' and (a.finished_at at time zone 'Europe/Istanbul')::date = d.day and a.finished_at >= v_from) as puzzles_solved,
      (select count(*) from public.puzzle_attempts a
        where a.status <> 'started' and (a.finished_at at time zone 'Europe/Istanbul')::date = d.day and a.finished_at >= v_from) as attempts,
      (select count(*) from public.guess_attempts g
        where (g.created_at at time zone 'Europe/Istanbul')::date = d.day and g.created_at >= v_from) as guesses,
      (select count(*) from players p
        where (p.created_at at time zone 'Europe/Istanbul')::date = d.day and p.created_at >= v_from) as new_players,
      (select coalesce(sum(l.amount), 0) from public.currency_ledger l
        where (l.created_at at time zone 'Europe/Istanbul')::date = d.day and l.created_at >= v_from) as coins
    from days d
  )
  select jsonb_build_object(
    'players', (select count(*) from players),
    'onboarded', (select count(*) from players where start_level is not null),
    'banned', v_banned,
    'days', coalesce((select jsonb_agg(to_jsonb(pd) order by pd.day) from per_day pd), '[]'::jsonb)
  )
  into v_result;

  return v_result;
end;
$$;

revoke all on function public.admin_stats(integer) from public, anon, authenticated;
grant execute on function public.admin_stats(integer) to service_role;
