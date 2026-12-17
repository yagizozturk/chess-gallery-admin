import { z } from "zod";

import { SECTION_PALETTES } from "@/types/proposals";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v))
    .nullable();

export const PaintingFields = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  artist: z.string().trim().min(1, "Artist is required").max(200),
  year: optionalText(50),
  museum: optionalText(200),
  license: z.string().trim().min(1, "License is required").max(200),
  source_url: optionalText(500).refine((v) => v === null || /^https?:\/\//.test(v), "Must start with http(s)"),
});

export const PALETTE_NAMES = SECTION_PALETTES.map((p) => p.name) as [string, ...string[]];

export const SectionFields = z.object({
  grid_rows: z.coerce.number().int().min(1).max(12),
  grid_cols: z.coerce.number().int().min(1).max(12),
  final_bonus: z.coerce.number().int().min(0).max(100000),
  guess_cooldown_tiles: z.coerce.number().int().min(1).max(144),
  guess_bonus_per_tile: z.coerce.number().int().min(0).max(100000),
  full_collection_bonus: z.coerce.number().int().min(0).max(100000),
  /** "" = place-based (null in the database). Only saved when the palette migration is applied. */
  palette: z.enum(["", ...PALETTE_NAMES]),
});

export const SectionForm = PaintingFields.extend(SectionFields.shape);
export type SectionFormInput = z.input<typeof SectionForm>;
export type SectionFormValues = z.output<typeof SectionForm>;

/** BCP 47 like painting_answers.locale; painting_titles.locale is stricter (xx or xx-YY). */
export const ANSWER_LOCALE = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
export const TITLE_LOCALE = /^[a-z]{2}(-[A-Z]{2})?$/;
/** painting_descriptions.description: char_length <= 2000. */
export const DESCRIPTION_MAX = 2000;
/** section_names.name: char_length <= 60. */
export const SECTION_NAME_MAX = 60;
