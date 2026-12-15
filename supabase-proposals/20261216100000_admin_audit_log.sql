-- =============================================================================
-- Admin audit log (chess-gallery-admin)
--
-- Every important admin action (deletes, coin adjustments, admin role changes,
-- bans, progress resets, …) is written here by the admin panel with the
-- service role. Players never see it: RLS on, no grant to anon/authenticated.
--
-- Until this migration is applied the panel writes the same records as JSON
-- files to the private storage bucket "admin-audit" and reads them from there.
-- =============================================================================

create table public.admin_audit_log (
  id bigint generated always as identity primary key,
  -- The admin who acted (auth.users id); kept when the admin account goes away.
  actor_id uuid,
  actor_email text,
  -- Dotted verb, e.g. 'user.coins_adjust', 'section.delete', 'user.admin_grant'.
  action text not null check (btrim(action) <> ''),
  -- What was acted on: 'user', 'section', 'puzzle', 'theme', 'achievement', 'settings', …
  target_type text,
  target_id text,
  -- Why (required by the panel for coin adjustments, bans and resets).
  reason text,
  -- State before and after, or the request's parameters.
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now()
);

create index admin_audit_log_created_at_idx on public.admin_audit_log (created_at desc);
create index admin_audit_log_target_idx on public.admin_audit_log (target_type, target_id);
create index admin_audit_log_actor_idx on public.admin_audit_log (actor_id);

comment on table public.admin_audit_log is
  'Admin panel actions. Written and read only with the service role.';

alter table public.admin_audit_log enable row level security;
revoke all on table public.admin_audit_log from anon, authenticated;
grant select, insert on table public.admin_audit_log to service_role;
grant usage, select on sequence public.admin_audit_log_id_seq to service_role;
