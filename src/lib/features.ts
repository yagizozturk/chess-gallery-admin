import "server-only";

import { cache } from "react";

import { adminDbUntyped } from "@/lib/supabase/admin";

export { PROPOSAL_FILES, type Features } from "@/lib/feature-files";
import type { Features } from "@/lib/feature-files";

const MISSING_CODES = new Set(["PGRST205", "PGRST204", "PGRST202", "42P01", "42703", "42883"]);

export function isMissingSchemaError(error: unknown): boolean {
  const code = (error as { code?: string } | null)?.code;
  return typeof code === "string" && MISSING_CODES.has(code);
}

async function exists(query: PromiseLike<{ error: unknown }>): Promise<boolean> {
  const { error } = await query;
  if (!error) return true;
  if (isMissingSchemaError(error)) return false;
  // Any other failure (network, permissions): treat as missing but say why in the server log.
  console.error("[features]", error);
  return false;
}

export const getFeatures = cache(async (): Promise<Features> => {
  const db = adminDbUntyped();
  const [auditTable, coinAdjustment, palette, ban, testGuess, stats, gameSettings] = await Promise.all([
    exists(db.from("admin_audit_log").select("id").limit(1)),
    exists(db.from("currency_ledger").select("note, created_by").limit(1)),
    exists(db.from("sections").select("palette").limit(1)),
    exists(db.from("profiles").select("banned_at, ban_reason").limit(1)),
    exists(db.rpc("admin_test_guess", { p_painting_id: "00000000-0000-0000-0000-000000000000", p_text: "x" })),
    exists(db.rpc("admin_stats", { p_days: 1 })),
    exists(db.from("game_settings").select("key").limit(1)),
  ]);
  return { auditTable, coinAdjustment, palette, ban, testGuess, stats, gameSettings };
});
