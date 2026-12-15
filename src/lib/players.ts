import "server-only";

import { adminDb } from "@/lib/supabase/admin";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A player by profile id or exact display name (names are unique, case-insensitive). */
export async function findPlayer(query: string): Promise<{ id: string; display_name: string | null } | null> {
  const q = query.trim();
  if (!q) return null;
  const db = adminDb();
  if (UUID.test(q)) {
    const { data } = await db.from("profiles").select("id, display_name").eq("id", q).maybeSingle();
    return data;
  }
  const { data } = await db.from("profiles").select("id, display_name").ilike("display_name", q.replace(/[%_\\]/g, (c) => `\\${c}`)).limit(2);
  return data?.length === 1 ? data[0]! : null;
}
