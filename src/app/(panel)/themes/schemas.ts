import { z } from "zod";

export const THEME_SLUG = /^[a-z0-9]+([_-][a-z0-9]+)*$/;

export const ThemeFields = z.object({
  title: z.string().trim().min(1, "Başlık gerekli").max(100),
  category: z
    .string()
    .trim()
    .min(1, "Kategori gerekli")
    .max(50)
    .regex(/^[a-z0-9_]+$/, "Küçük harf, rakam ve _"),
});

export const NewTheme = ThemeFields.extend({
  slug: z.string().trim().min(1, "Slug gerekli").max(100).regex(THEME_SLUG, "küçük harf/rakam, - ya da _ ile ayrılmış (ör. back_rank_mate)"),
});
