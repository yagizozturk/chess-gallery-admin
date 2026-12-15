/**
 * Hand-written types for tables, columns and functions from supabase-proposals/. They exist in the
 * database only once the user moves those migrations into chess-gallery and applies them, so they are
 * not in the generated src/types/database.ts. Always check src/lib/features.ts before using them.
 */
import type { Json } from "@/types/database";

/** 20261216100000_admin_audit_log.sql */
export type AdminAuditLogRow = {
  id: number | string;
  actor_id: string | null;
  actor_email: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  reason: string | null;
  before: Json | null;
  after: Json | null;
  created_at: string;
};

/** 20261216100100_admin_coin_adjustment.sql: extra currency_ledger columns and reason. */
export type LedgerAdminColumns = { note: string | null; created_by: string | null };
export const ADMIN_ADJUSTMENT_REASON = "admin_adjustment";

/** 20261216100200_section_palette.sql */
export const SECTION_PALETTES = [
  { name: "violet", accent: "#8670C8", accentDark: "#473D85", bandEdge: "#2B2360" },
  { name: "teal", accent: "#2EB8A6", accentDark: "#17675E", bandEdge: "#0C423C" },
  { name: "coral", accent: "#F07A5F", accentDark: "#9A3A28", bandEdge: "#662418" },
  { name: "azure", accent: "#4C93E6", accentDark: "#22528F", bandEdge: "#143561" },
  { name: "rose", accent: "#E06AA3", accentDark: "#8C2E5E", bandEdge: "#5E1A3D" },
  { name: "lime", accent: "#78BE4E", accentDark: "#3D6D22", bandEdge: "#264714" },
] as const;
export type PaletteName = (typeof SECTION_PALETTES)[number]["name"];

/** 20261216100300_player_ban.sql: extra profiles columns. */
export type ProfileBanColumns = { banned_at: string | null; ban_reason: string | null };

/** 20261216100400_admin_test_guess.sql */
export type AdminTestGuessResult = { accepted: boolean; normalized: string };

/** 20261216100500_admin_stats.sql */
export type AdminStatsDay = {
  day: string;
  active_players: number;
  puzzles_solved: number;
  attempts: number;
  guesses: number;
  new_players: number;
  coins: number;
};
export type AdminStats = { players: number; onboarded: number; banned: number; days: AdminStatsDay[] };

/** 20261216110000_game_settings_SEPARATE_REVIEW.sql */
export type GameSettingRow = {
  key: string;
  value: Json;
  description: string | null;
  updated_at: string;
  updated_by: string | null;
};
