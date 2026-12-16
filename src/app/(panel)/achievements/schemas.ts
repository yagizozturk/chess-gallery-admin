import { z } from "zod";

/** Achievements the game grants by slug; anything else has no rule and is only granted from the panel. */
export const BUILT_IN_ACHIEVEMENTS: Record<string, string> = {
  painting_guessed: "Guessed the painting before all tiles were revealed (guess_painting).",
  sharp_eye: "Guessed the painting with 75% or more of its tiles still hidden (guess_painting).",
  full_collection: "Revealed every tile of a painting (save_puzzle_attempt).",
};

export const AchievementFields = z.object({
  title: z.string().trim().min(1, "Title is required").max(100),
  description: z
    .string()
    .trim()
    .max(500)
    .transform((v) => (v === "" ? null : v))
    .nullable(),
  coin_reward: z.coerce.number().int("Must be a whole number").min(0, "Cannot be negative").max(100000),
});

export const NewAchievement = AchievementFields.extend({
  slug: z
    .string()
    .trim()
    .min(1, "Slug is required")
    .max(60)
    .regex(/^[a-z0-9]+([_-][a-z0-9]+)*$/, "lowercase letters/digits, separated by - or _"),
});
