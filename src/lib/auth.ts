import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { isAdminUser } from "@/lib/roles";
import { createSessionClient } from "@/lib/supabase/server";

export type AdminIdentity = { id: string; email: string | null };

/** The signed-in admin, checked with the Auth server; null when there is none. */
export const currentAdmin = cache(async (): Promise<AdminIdentity | null> => {
  const supabase = await createSessionClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !isAdminUser(user)) return null;
  return { id: user.id, email: user.email ?? null };
});

/** Server-side guard for every panel page and action (the proxy is the first, not the only check). */
export async function requireAdmin(): Promise<AdminIdentity> {
  const admin = await currentAdmin();
  if (!admin) redirect("/login");
  return admin;
}
