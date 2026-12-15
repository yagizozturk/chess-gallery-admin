import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { publicEnv } from "@/lib/env";
import type { Database } from "@/types/database";

/**
 * Supabase client acting as the signed-in admin (anon key + session cookies). Used only for auth:
 * reading game data goes through the service role client after requireAdmin().
 */
export async function createSessionClient() {
  const cookieStore = await cookies();
  const { url, anonKey } = publicEnv();
  return createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          for (const { name, value, options } of toSet) cookieStore.set(name, value, options);
        } catch {
          // Called from a server component: cookies cannot be written there; the proxy refreshes them.
        }
      },
    },
  });
}
