-- =============================================================================
-- Section colour theme (chess-gallery-admin)
--
-- Today the app colours a section by its place on the map: sectionPalettes in
-- src/theme.ts, taken in turn. palette lets the admin pin a section to one of
-- those palettes by name; null keeps today's behaviour.
--
-- The app must read it (get_journey returns it with each section after this
-- migration) and fall back to the place-based palette when it is null or not
-- a name it knows.
-- =============================================================================

alter table public.sections
  add column palette text check (palette is null or palette in ('violet', 'teal', 'coral', 'azure', 'rose', 'lime'));

comment on column public.sections.palette is
  'Name of a palette in sectionPalettes (src/theme.ts). Null: the palette of the section''s place on the map.';

-- get_journey: + palette of each section (body otherwise as in 20261216140000_map_figures.sql).
create or replace function public.get_journey(p_locale text default 'en')
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  -- Checks the caller (not_authenticated, profile_not_found).
  v_journey jsonb := private.journey_json();
  v_user_id uuid := auth.uid();
begin
  return v_journey || jsonb_build_object(
    'sections', coalesce((
      select jsonb_agg(
        s
        || private.section_map_progress(v_user_id, (s ->> 'section_id')::uuid, s ->> 'status' <> 'locked')
        || jsonb_build_object(
          'palette', (select sc.palette from public.sections sc where sc.id = (s ->> 'section_id')::uuid),
          'painting', private.localize_painting(s -> 'painting', p_locale),
          'decorations', coalesce((
            select jsonb_agg(jsonb_build_object('bend', d.bend, 'kind', d.kind, 'path', d.storage_path) order by d.bend)
            from public.section_decorations d
            where d.section_id = (s ->> 'section_id')::uuid
          ), '[]'::jsonb),
          'gate', (
            select jsonb_build_object('kind', g.kind, 'path', g.storage_path, 'aspect', g.aspect)
            from public.section_gates g
            where g.section_id = (s ->> 'section_id')::uuid
          ),
          'name', private.section_name((s ->> 'section_id')::uuid, p_locale))
        order by ord)
      from jsonb_array_elements(v_journey -> 'sections') with ordinality as e (s, ord)
    ), '[]'::jsonb),
    'player', jsonb_build_object(
      -- The same sum as leaderboard_all_time.
      'coins', (select coalesce(sum(l.amount), 0)::bigint from public.currency_ledger l where l.user_id = v_user_id),
      'clean_streak', coalesce((select st.current_clean_streak from public.player_streaks st where st.user_id = v_user_id), 0),
      'day_streak', private.day_streak(v_user_id)
    ),
    'figures', coalesce((
      select jsonb_agg(jsonb_build_object('kind', f.kind, 'path', f.storage_path) order by f.storage_path)
      from public.map_figures f
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.get_journey(text) from public, anon;
grant execute on function public.get_journey(text) to authenticated;
