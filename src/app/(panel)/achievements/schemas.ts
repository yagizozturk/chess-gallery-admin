import { z } from "zod";

/** Achievements the game grants by slug; anything else has no rule and is only granted from the panel. */
export const BUILT_IN_ACHIEVEMENTS: Record<string, string> = {
  painting_guessed: "Tabloyu tüm kareleri açılmadan bildi (guess_painting).",
  sharp_eye: "Tabloyu karelerinin %75'i ya da fazlası kapalıyken bildi (guess_painting).",
  full_collection: "Bir tablonun tüm karelerini açtı (save_puzzle_attempt).",
};

export const AchievementFields = z.object({
  title: z.string().trim().min(1, "Başlık gerekli").max(100),
  description: z
    .string()
    .trim()
    .max(500)
    .transform((v) => (v === "" ? null : v))
    .nullable(),
  coin_reward: z.coerce.number().int("Tam sayı").min(0, "Negatif olamaz").max(100000),
});

export const NewAchievement = AchievementFields.extend({
  slug: z
    .string()
    .trim()
    .min(1, "Slug gerekli")
    .max(60)
    .regex(/^[a-z0-9]+([_-][a-z0-9]+)*$/, "küçük harf/rakam, - ya da _ ile ayrılmış"),
});
