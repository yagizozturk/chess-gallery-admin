import { z } from "zod";

const int = (min: number, max: number) => z.coerce.number().int("Must be a whole number").min(min, `At least ${min}`).max(max, `At most ${max}`);

/** Built-in values (the constants in the game's SQL functions); also what a missing key means. */
export const SETTING_DEFAULTS = {
  max_hints_per_puzzle: 2,
  attempt_idle_seconds: 600,
  coin_base: 10,
  pick_window_step: 150,
  start_ratings: { beginner: 800, easy: 1100, medium: 1400, hard: 1700, expert: 2000 },
};

export const SettingsForm = z.object({
  max_hints_per_puzzle: int(0, 10),
  attempt_idle_seconds: int(60, 86400),
  coin_base: int(1, 1000),
  pick_window_step: int(25, 1000),
  start_ratings: z.object({
    beginner: int(100, 3500),
    easy: int(100, 3500),
    medium: int(100, 3500),
    hard: int(100, 3500),
    expert: int(100, 3500),
  }),
});
export type SettingsInput = z.input<typeof SettingsForm>;
export type SettingsValues = z.output<typeof SettingsForm>;
