import "server-only";

import { cache } from "react";

import { adminDbUntyped } from "@/lib/supabase/admin";

/**
 * Which migrations from supabase-proposals/ are applied. The panel works without them: a feature that
 * needs one is disabled and says which file it waits for.
 */
export type Features = {
  auditTable: boolean;
  coinAdjustment: boolean;
  palette: boolean;
  ban: boolean;
  testGuess: boolean;
  stats: boolean;
  gameSettings: boolean;
};

export const PROPOSAL_FILES: Record<keyof Features, string> = {
  auditTable: "20261216100000_admin_audit_log.sql",
  coinAdjustment: "20261216100100_admin_coin_adjustment.sql",
  palette: "20261216100200_section_palette.sql",
  ban: "20261216100300_player_ban.sql",
  testGuess: "20261216100400_admin_test_guess.sql",
  stats: "20261216100500_admin_stats.sql",
  gameSettings: "20261216110000_game_settings_SEPARATE_REVIEW.sql",
};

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
