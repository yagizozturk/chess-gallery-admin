import type { User } from "@supabase/supabase-js";

/** Admins carry app_metadata.role = "admin" (set only with the service role, never by the user). */
export const ADMIN_ROLE = "admin";

export function isAdminUser(user: Pick<User, "app_metadata"> | null | undefined): boolean {
  return user?.app_metadata?.role === ADMIN_ROLE;
}
