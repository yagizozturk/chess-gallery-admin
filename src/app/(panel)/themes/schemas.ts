import { z } from "zod";

export const THEME_SLUG = /^[a-z0-9]+([_-][a-z0-9]+)*$/;

export const ThemeFields = z.object({
  title: z.string().trim().min(1, "Title is required").max(100),
  category: z
    .string()
    .trim()
    .min(1, "Category is required")
    .max(50)
    .regex(/^[a-z0-9_]+$/, "Lowercase letters, digits and _"),
});

export const NewTheme = ThemeFields.extend({
  slug: z.string().trim().min(1, "Slug is required").max(100).regex(THEME_SLUG, "lowercase letters/digits separated by - or _ (e.g. back_rank_mate)"),
});
