import { z } from "zod";

import { parseSequence, UCI } from "@/lib/chess/sequence";
import { PUZZLE_TYPES } from "@/lib/labels";

const optionalInt = (min: number, max: number) =>
  z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
    z.number().int(`${min}–${max} arası tam sayı`).min(min, `En az ${min}`).max(max, `En çok ${max}`).nullable(),
  );

export const PuzzleThemeLink = z.object({ theme_id: z.uuid(), weight: z.coerce.number().int().min(1).max(10) });

export const PuzzleForm = z
  .object({
    start_fen: z.string().trim().min(1, "FEN gerekli").max(200),
    setup_move: z
      .string()
      .trim()
      .refine((v) => v === "" || UCI.test(v), "UCI olmalı (ör. e2e4, e7e8q)")
      .transform((v) => (v === "" ? null : v))
      .nullable(),
    moves: z
      .string()
      .trim()
      .transform((v) => v.split(/\s+/).filter(Boolean).join(" "))
      .refine((v) => v !== "", "En az bir çözüm hamlesi gerekli")
      .refine((v) => v.split(" ").every((m) => UCI.test(m)), "Boşlukla ayrılmış UCI hamleleri olmalı"),
    type: z.enum(PUZZLE_TYPES),
    rating: z.coerce.number().int().min(100, "En az 100").max(3500, "En çok 3500"),
    rating_deviation: optionalInt(0, 500),
    popularity: optionalInt(-100, 100),
    source_id: z
      .string()
      .trim()
      .max(100)
      .transform((v) => (v === "" ? null : v))
      .nullable(),
    is_active: z.boolean(),
    themes: z.array(PuzzleThemeLink).max(30),
  })
  .superRefine((v, ctx) => {
    const parsed = parseSequence(v.start_fen, v.setup_move, v.moves);
    if (!parsed.ok) ctx.addIssue({ code: "custom", path: ["moves"], message: parsed.error });
    if (new Set(v.themes.map((t) => t.theme_id)).size !== v.themes.length) ctx.addIssue({ code: "custom", path: ["themes"], message: "Aynı tema iki kez eklenmiş" });
  });

export type PuzzleFormInput = z.input<typeof PuzzleForm>;
export type PuzzleFormValues = z.output<typeof PuzzleForm>;

export const ImportOptionsSchema = z
  .object({
    minRating: z.coerce.number().int().min(100).max(3500),
    maxRating: z.coerce.number().int().min(100).max(3500),
    minPopularity: z.coerce.number().int().min(-100).max(100),
    minPlays: z.coerce.number().int().min(0),
    limit: z.coerce.number().int().min(1).max(50000),
    ids: z
      .string()
      .default("")
      .transform((v) => [...new Set(v.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean))]),
    type: z.enum(PUZZLE_TYPES),
  })
  .refine((v) => v.minRating <= v.maxRating, { path: ["maxRating"], message: "Alt sınır üst sınırdan büyük" });
