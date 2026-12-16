// Client-safe: the feature flags' shape and the proposal file each one waits for (detection is in features.ts).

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

