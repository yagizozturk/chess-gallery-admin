import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { publicEnv } from "@/lib/env";
import type { Database } from "@/types/database";

export type AdminClient = SupabaseClient<Database>;

let client: AdminClient | null = null;

/**
 * Service role client: bypasses RLS. Server only (server components, server actions, route handlers),
 * and only after requireAdmin(). The key never reaches the browser: this module is server-only and the
 * variable has no NEXT_PUBLIC_ prefix.
 */
export function adminDb(): AdminClient {
  if (client) return client;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) throw new Error("SUPABASE_SERVICE_ROLE_KEY tanımlı değil (.env.local)");
  client = createClient<Database>(publicEnv().url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return client;
}

/**
 * The same service role client without table types, for tables and columns that only exist once a
 * migration from supabase-proposals/ is applied (see src/lib/features.ts and src/types/proposals.ts).
 */
export function adminDbUntyped(): SupabaseClient {
  return adminDb() as unknown as SupabaseClient;
}
