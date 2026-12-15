import "server-only";

import type { User } from "@supabase/supabase-js";
import { cache } from "react";

import { isAdminUser } from "@/lib/roles";
import { adminDb } from "@/lib/supabase/admin";

export type AuthInfo = {
  id: string;
  email: string | null;
  isAnonymous: boolean;
  isAdmin: boolean;
  bannedUntil: string | null;
  lastSignInAt: string | null;
  providers: string[];
  createdAt: string;
};

export function toAuthInfo(user: User): AuthInfo {
  const banned = (user as User & { banned_until?: string | null }).banned_until ?? null;
  return {
    id: user.id,
    email: user.email ?? null,
    isAnonymous: Boolean(user.is_anonymous),
    isAdmin: isAdminUser(user),
    bannedUntil: banned && new Date(banned) > new Date() ? banned : null,
    lastSignInAt: user.last_sign_in_at ?? null,
    providers: (user.identities ?? []).map((i) => i.provider),
    createdAt: user.created_at,
  };
}

/**
 * Every auth user (admin API, 1000 per page). Admin traffic only; fine for tens of thousands of users.
 * Cached per request.
 */
export const listAuthUsers = cache(async (): Promise<Map<string, AuthInfo>> => {
  const map = new Map<string, AuthInfo>();
  for (let page = 1; page < 500; page++) {
    const { data, error } = await adminDb().auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    for (const user of data.users) map.set(user.id, toAuthInfo(user));
    if (data.users.length < 1000) break;
  }
  return map;
});

/** Ids of admin accounts (they get a profile too, through the auth trigger). */
export const getAdminIds = cache(async (): Promise<Set<string>> => {
  const users = await listAuthUsers();
  return new Set([...users.values()].filter((u) => u.isAdmin).map((u) => u.id));
});

export async function getAuthInfo(id: string): Promise<AuthInfo | null> {
  const { data, error } = await adminDb().auth.admin.getUserById(id);
  if (error || !data.user) return null;
  return toAuthInfo(data.user);
}
