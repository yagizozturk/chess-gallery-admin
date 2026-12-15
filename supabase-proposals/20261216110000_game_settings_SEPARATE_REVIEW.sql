-- =============================================================================
-- GAME SETTINGS — SEPARATE REVIEW (chess-gallery-admin)
--
-- !! This migration changes game logic used by the mobile app. Review it on
-- !! its own before moving it into chess-gallery/supabase/migrations.
--
-- Values that were constants inside the game functions move to a table the
-- admin panel edits. Every function falls back to today's value when the key
-- is missing or not a number, so applying this migration changes nothing until
-- a value is edited.
--
--   key                    default  used by
--   max_hints_per_puzzle   2        private.save_puzzle_attempt_impl (refuses more)
--   attempt_idle_seconds   600      private.attempt_idle_limit (idle attempts expire)
--   coin_base              10       private.puzzle_coins (coin = base × factors)
--   pick_window_step       150      private.pick_puzzle (± rating window, grows by itself)
--   start_ratings          {beginner 800, easy 1100, medium 1400, hard 1700, expert 2000}
--                                   private.start_rating (onboarding)
--
-- Glicko-2 parameters, the time table and the guess matching stay as they are.
--
-- The app keeps its own copy of the hint limit (MAX_HINTS_PER_PUZZLE in
-- src/features/puzzle/engine/puzzle-engine.ts). public.get_game_config()
-- gives the client-facing values, so the app can read the limit from the
-- server instead; until it does, keep the two in step by hand.
--
-- Function bodies are copied from the latest chess-gallery migrations
-- (20261209180100_puzzle_decisions.sql, 20261209120300_player_rpcs.sql,
-- 20261209120200_scoring_functions.sql) with only the constant replaced.
-- =============================================================================

create table public.game_settings (
  key text primary key check (key ~ '^[a-z][a-z0-9_]*$'),
  value jsonb not null,
  description text,
  updated_at timestamptz not null default now(),
  -- Admin (auth.users id) who last changed it.
  updated_by uuid
);

comment on table public.game_settings is
  'Game tuning values edited in the admin panel. Read by private.setting_*(); a missing key means the built-in default.';

alter table public.game_settings enable row level security;
revoke all on table public.game_settings from anon, authenticated;
grant select, insert, update, delete on table public.game_settings to service_role;

insert into public.game_settings (key, value, description) values
  ('max_hints_per_puzzle', '2', 'Bir puzzle''da alınabilecek en fazla ipucu (uygulamadaki MAX_HINTS_PER_PUZZLE ile aynı tutulmalı).'),
  ('attempt_idle_seconds', '600', 'Hamle yapılmayan başlatılmış denemenin süresi dolma eşiği (saniye).'),
  ('coin_base', '10', 'Puzzle coin formülünün tabanı (coin = taban × zorluk × isabet × süre × seri).'),
  ('pick_window_step', '150', 'Puzzle seçiminde oyuncu rating''i etrafındaki pencere adımı (±).'),
  ('start_ratings', '{"beginner": 800, "easy": 1100, "medium": 1400, "hard": 1700, "expert": 2000}', 'Onboarding seviyesine göre başlangıç rating''i.')
on conflict (key) do nothing;

-- -----------------------------------------------------------------------------
-- Readers
-- -----------------------------------------------------------------------------
create function private.setting(p_key text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select gs.value from public.game_settings gs where gs.key = p_key;
$$;

-- An integer setting, or p_default when it is missing or not an integer.
create function private.setting_int(p_key text, p_default integer)
returns integer
language plpgsql
stable
set search_path = ''
as $$
declare
  v_value jsonb := private.setting(p_key);
begin
  if v_value is null or jsonb_typeof(v_value) <> 'number' then
    return p_default;
  end if;
  return (v_value #>> '{}')::numeric::integer;
exception when others then
  return p_default;
end;
$$;

revoke all on function private.setting(text) from public;
revoke all on function private.setting_int(text, integer) from public;

-- -----------------------------------------------------------------------------
-- Starting rating (was immutable with the values in a CASE)
-- -----------------------------------------------------------------------------
create or replace function private.start_rating(p_level public.start_level)
returns double precision
language sql
stable
set search_path = ''
as $$
  select coalesce(
    (
      select (v #>> '{}')::double precision
      from (select private.setting('start_ratings') -> p_level::text as v) s
      where jsonb_typeof(s.v) = 'number'
    ),
    case p_level
      when 'beginner' then 800
      when 'easy' then 1100
      when 'medium' then 1400
      when 'hard' then 1700
      when 'expert' then 2000
    end::double precision
  );
$$;

-- -----------------------------------------------------------------------------
-- Idle limit (was immutable, 10 minutes)
-- -----------------------------------------------------------------------------
create or replace function private.attempt_idle_limit()
returns interval
language sql
stable
set search_path = ''
as $$
  select make_interval(secs => greatest(private.setting_int('attempt_idle_seconds', 600), 60));
$$;

-- -----------------------------------------------------------------------------
-- Coins: base from the settings
-- -----------------------------------------------------------------------------
create or replace function private.puzzle_coins(
  p_puzzle_rating double precision,
  p_player_rating double precision,
  p_player_moves integer,
  p_wrong_move_count integer,
  p_hint_count integer,
  p_duration_ms integer,
  p_clean_streak integer
)
returns jsonb
language plpgsql
stable -- jsonb_build_object is stable
set search_path = ''
as $$
declare
  c_base constant integer := private.setting_int('coin_base', 10);
  v_moves double precision := greatest(p_player_moves, 1);
  v_difficulty double precision;
  v_accuracy double precision;
  v_time double precision;
  v_streak double precision;
  v_coins integer;
begin
  v_difficulty := least(1.5, greatest(0.5, 1 + (p_puzzle_rating - p_player_rating) / 400));
  v_accuracy := least(100, greatest(0,
    100
    - least(p_wrong_move_count / v_moves, 1) * 70
    - least(p_hint_count / v_moves, 1) * 50
  ));
  v_time := private.time_factor(p_duration_ms, p_puzzle_rating);
  v_streak := least(1 + 0.1 * greatest(p_clean_streak, 0), 1.5);
  -- numeric round: halves go away from zero (double precision round would go to even).
  v_coins := round((c_base * v_difficulty * v_accuracy / 100 * v_time * v_streak)::numeric)::integer;

  return jsonb_build_object(
    'coins', v_coins,
    'base', c_base,
    'difficulty', round(v_difficulty::numeric, 3),
    'accuracy', round(v_accuracy::numeric, 1),
    'time', round(v_time::numeric, 3),
    'streak', round(v_streak::numeric, 2)
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- Puzzle choice: window step from the settings
-- -----------------------------------------------------------------------------
create or replace function private.pick_puzzle(p_user_id uuid, p_rating double precision)
returns uuid
language plpgsql
volatile
set search_path = ''
as $$
declare
  c_window_step constant integer := greatest(private.setting_int('pick_window_step', 150), 1);
  c_max_window constant integer := 3500;
  v_window integer := c_window_step;
  v_puzzle_id uuid;
begin
  while v_puzzle_id is null and v_window <= c_max_window loop
    select p.id into v_puzzle_id
    from public.puzzles p
    where p.is_active
      and abs(p.rating - p_rating) <= v_window
      and not exists (
        select 1 from public.puzzle_attempts a
        where a.user_id = p_user_id and a.puzzle_id = p.id and a.status = 'completed'
      )
      -- Not already waiting on another chapter.
      and not exists (
        select 1 from public.puzzle_attempts a
        where a.user_id = p_user_id and a.puzzle_id = p.id and a.status = 'started'
      )
    order by
      exists (select 1 from public.puzzle_attempts a where a.user_id = p_user_id and a.puzzle_id = p.id),
      random()
    limit 1;

    v_window := v_window + c_window_step;
  end loop;

  return v_puzzle_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- Saving an attempt: hint limit from the settings
-- -----------------------------------------------------------------------------
create or replace function private.save_puzzle_attempt_impl(
  p_attempt_id uuid,
  p_status public.attempt_status,
  p_client_duration_ms integer,
  p_correct_move_count integer,
  p_wrong_move_count integer,
  p_hint_count integer,
  p_max_correct_streak integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_max_count constant integer := 1000;
  c_max_hints constant integer := private.setting_int('max_hints_per_puzzle', 2);
  c_max_duration_ms constant integer := 86400000; -- one day; longer counts as one day
  c_client_tolerance_ms constant integer := 5000;
  v_user_id uuid := auth.uid();
  v_rating public.player_ratings;
  v_streak public.player_streaks;
  v_attempt public.puzzle_attempts;
  v_tile record;
  v_duration_ms integer;
  v_puzzle_rating smallint;
  v_puzzle_rd smallint;
  v_player_moves integer;
  v_chapter public.chapters;
  v_section public.sections;
  v_chapter_done boolean;
  v_first_attempt boolean;
  v_solved_before boolean;
  v_completed boolean := p_status = 'completed';
  v_clean boolean;
  v_new record;
  v_rating_after double precision;
  v_coin_breakdown jsonb;
  v_puzzle_coins integer := 0;
  v_final_bonus integer := 0;
  v_chapter_completed boolean := false;
  v_tiles_open integer;
  v_revealed_tile integer;
  v_guess_unlocked boolean := false;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  if p_attempt_id is null or p_status is null or p_client_duration_ms is null
     or p_correct_move_count is null or p_wrong_move_count is null or p_hint_count is null
     or p_max_correct_streak is null then
    raise exception 'invalid_arguments' using errcode = '22023';
  end if;

  -- 'started' and 'expired' are set by the server only.
  if p_status not in ('completed', 'failed', 'abandoned') then
    raise exception 'invalid_status' using errcode = '22023';
  end if;

  if least(p_client_duration_ms, p_correct_move_count, p_wrong_move_count, p_hint_count, p_max_correct_streak) < 0
     or greatest(p_correct_move_count, p_wrong_move_count, p_hint_count, p_max_correct_streak) > c_max_count
     or p_hint_count > c_max_hints then
    raise exception 'invalid_attempt_counters' using errcode = '22023';
  end if;

  -- One save per player at a time: the row lock serializes "first attempt / first solve" checks.
  select * into v_rating from public.player_ratings where user_id = v_user_id for update;
  if not found then
    raise exception 'onboarding_required' using errcode = '55000';
  end if;

  select * into v_attempt from public.puzzle_attempts where id = p_attempt_id and user_id = v_user_id for update;
  if not found then
    raise exception 'attempt_not_found' using errcode = 'P0002';
  end if;

  if v_attempt.status <> 'started' then
    raise exception 'attempt_already_finished' using errcode = '55000';
  end if;

  if v_attempt.started_at is null then
    raise exception 'attempt_not_started' using errcode = '55000';
  end if;

  -- Idle too long: the next assignment expires it and restarts the puzzle.
  if private.attempt_is_idle(v_attempt) then
    raise exception 'attempt_expired' using errcode = '55000';
  end if;

  v_duration_ms := least(c_max_duration_ms, floor(extract(epoch from (now() - v_attempt.started_at)) * 1000))::integer;

  if p_client_duration_ms > v_duration_ms + c_client_tolerance_ms then
    raise exception 'invalid_duration' using errcode = '22023';
  end if;

  select p.rating, p.rating_deviation, private.player_move_count(ms.moves)
  into v_puzzle_rating, v_puzzle_rd, v_player_moves
  from public.puzzles p
  join public.move_sequences ms on ms.id = p.move_sequence_id
  where p.id = v_attempt.puzzle_id;

  if p_correct_move_count > v_player_moves
     or p_max_correct_streak > p_correct_move_count
     or (v_completed and p_correct_move_count <> v_player_moves) then
    raise exception 'invalid_attempt_counters' using errcode = '22023';
  end if;

  select c.* into v_chapter from public.chapters c where c.id = v_attempt.chapter_id;
  select * into v_section from public.sections where id = v_chapter.section_id;

  if not v_section.is_active then
    raise exception 'chapter_not_found' using errcode = 'P0002';
  end if;

  v_chapter_done := exists (
    select 1 from public.player_progress where user_id = v_user_id and chapter_id = v_chapter.id
  );

  -- Expired attempts are not tries: the puzzle is still rated on the next one.
  v_first_attempt := not exists (
    select 1 from public.puzzle_attempts
    where user_id = v_user_id and puzzle_id = v_attempt.puzzle_id
      and status not in ('started', 'expired') and id <> v_attempt.id
  );
  v_solved_before := exists (
    select 1 from public.puzzle_attempts
    where user_id = v_user_id and puzzle_id = v_attempt.puzzle_id and status = 'completed'
  );

  -- A chapter is completed with a puzzle the player has not solved before (assignment guarantees it; belt and braces).
  if v_completed and not v_chapter_done and v_solved_before then
    raise exception 'puzzle_already_solved' using errcode = '55000';
  end if;

  v_clean := v_completed and p_wrong_move_count = 0 and p_hint_count = 0;

  insert into public.player_streaks (user_id) values (v_user_id) on conflict (user_id) do nothing;
  select * into v_streak from public.player_streaks where user_id = v_user_id for update;

  -- Rating: clean solve 1, solve with help 0.5, failed or abandoned 0
  v_rating_after := v_rating.rating;
  if v_first_attempt then
    select * into v_new
    from private.glicko2_update(
      v_rating.rating, v_rating.rd, v_rating.volatility,
      v_puzzle_rating, coalesce(v_puzzle_rd, 75),
      case when v_clean then 1 when v_completed then 0.5 else 0 end
    );

    update public.player_ratings
    set rating = v_new.rating, rd = v_new.rd, volatility = v_new.volatility, updated_at = now()
    where user_id = v_user_id;

    v_rating_after := v_new.rating;
  end if;

  -- Coins: first successful solve of this puzzle
  if v_completed and not v_solved_before then
    v_coin_breakdown := private.puzzle_coins(
      v_puzzle_rating, v_rating.rating, v_player_moves,
      p_wrong_move_count, p_hint_count, v_duration_ms, v_streak.current_clean_streak
    );
    v_puzzle_coins := (v_coin_breakdown ->> 'coins')::integer;
  end if;

  -- Progress: the tile opens (guess state and final bonus in private.on_tile_opened)
  if v_completed and not v_chapter_done then
    insert into public.player_progress (user_id, chapter_id, puzzle_id)
    values (v_user_id, v_chapter.id, v_attempt.puzzle_id);
    v_chapter_completed := true;

    select * into v_tile from private.on_tile_opened(v_user_id, v_section, v_chapter);
    v_tiles_open := v_tile.tiles_open;
    v_revealed_tile := v_tile.revealed_tile_index;
    v_guess_unlocked := v_tile.guess_unlocked;
    v_final_bonus := v_tile.final_bonus;
  end if;

  -- Streak: like the rating, only the first attempt at a puzzle counts (replays cannot build a streak)
  if v_first_attempt then
    update public.player_streaks
    set current_clean_streak = case when v_clean then current_clean_streak + 1 else 0 end,
        best_clean_streak = case when v_clean then greatest(best_clean_streak, current_clean_streak + 1) else best_clean_streak end,
        updated_at = now()
    where user_id = v_user_id
    returning * into v_streak;
  end if;

  -- Attempt and ledger
  update public.puzzle_attempts
  set status = p_status,
      finished_at = now(),
      duration_ms = v_duration_ms,
      client_duration_ms = p_client_duration_ms,
      correct_move_count = p_correct_move_count,
      wrong_move_count = p_wrong_move_count,
      hint_count = p_hint_count,
      max_correct_streak = p_max_correct_streak,
      rating_before = v_rating.rating,
      rating_after = v_rating_after,
      coins_earned = v_puzzle_coins + v_final_bonus
  where id = v_attempt.id;

  if v_puzzle_coins > 0 then
    insert into public.currency_ledger (user_id, amount, reason, attempt_id)
    values (v_user_id, v_puzzle_coins, 'puzzle', v_attempt.id);
  end if;

  if v_final_bonus > 0 then
    insert into public.currency_ledger (user_id, amount, reason, attempt_id)
    values (v_user_id, v_final_bonus, 'final_bonus', v_attempt.id);
  end if;

  return jsonb_build_object(
    'attempt_id', v_attempt.id,
    'duration_ms', v_duration_ms,
    'clean', v_clean,
    'rated', v_first_attempt,
    'rating_before', v_rating.rating,
    'rating_after', v_rating_after,
    'rating_delta', v_rating_after - v_rating.rating,
    'coins', jsonb_build_object(
      'puzzle', v_puzzle_coins,
      'final_bonus', v_final_bonus,
      'total', v_puzzle_coins + v_final_bonus,
      'breakdown', v_coin_breakdown
    ),
    'streak', jsonb_build_object(
      'current', v_streak.current_clean_streak,
      'best', v_streak.best_clean_streak
    ),
    'chapter_completed', v_chapter_completed,
    'section_completed', v_chapter_completed and v_tiles_open = v_section.grid_rows * v_section.grid_cols,
    'revealed_tile_index', v_revealed_tile,
    'guess_unlocked', v_guess_unlocked,
    'next_chapter_id', private.next_chapter_id(v_user_id, v_chapter.id)
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- Client-facing values: the app can read the hint limit instead of a constant
-- -----------------------------------------------------------------------------
create function public.get_game_config()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'max_hints_per_puzzle', private.setting_int('max_hints_per_puzzle', 2),
    'attempt_idle_seconds', extract(epoch from private.attempt_idle_limit())::integer
  );
$$;

revoke all on function private.start_rating(public.start_level) from public;
revoke all on function private.attempt_idle_limit() from public;
revoke all on function public.get_game_config() from public, anon;
grant execute on function public.get_game_config() to authenticated;
