-- =============================================================================
-- Guess tester for the admin panel (chess-gallery-admin)
--
-- admin_test_guess(painting_id, text): would this guess be accepted? The same
-- matching as guess_painting (private.guess_matches_painting), without writing
-- anything. Only the service role (the admin panel) may call it: the answer
-- would otherwise leak the painting's name.
-- =============================================================================

create function public.admin_test_guess(p_painting_id uuid, p_text text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_painting_id is null or p_text is null then
    raise exception 'invalid_arguments' using errcode = '22023';
  end if;

  return jsonb_build_object(
    'accepted', private.guess_matches_painting(p_painting_id, p_text),
    'normalized', private.normalize_answer(p_text)
  );
end;
$$;

revoke all on function public.admin_test_guess(uuid, text) from public, anon, authenticated;
grant execute on function public.admin_test_guess(uuid, text) to service_role;
