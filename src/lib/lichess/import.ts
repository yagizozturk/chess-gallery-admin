import "server-only";

import { createHash } from "node:crypto";
import { Chess } from "chess.js";

import { chunk } from "@/lib/fetch-all";
import { parseLichessCsv, type LichessCsvRow } from "@/lib/lichess/csv";
import { resolveThemes, type ResolvedTheme } from "@/lib/lichess/themes";
import { adminDb } from "@/lib/supabase/admin";
import type { Database } from "@/types/database";

// Same constants as chess-gallery/scripts/import-lichess.ts, so a puzzle gets the same ids from either tool.
export const LICHESS_SOURCE = "lichess";
const UUID_NAMESPACE = "6f1c0b2e-8c1d-4f57-9a43-2d6b0f5e9a10";

type PuzzleType = Database["public"]["Enums"]["puzzle_type"];

export type PreparedPuzzle = {
  sourceId: string;
  startFen: string;
  setupMove: string;
  moves: string;
  rating: number;
  ratingDeviation: number;
  popularity: number;
  nbPlays: number;
  themes: ResolvedTheme[];
};

export type ImportOptions = {
  minRating: number;
  maxRating: number;
  minPopularity: number;
  minPlays: number;
  limit: number;
  /** Lichess PuzzleIds; when given, only these are taken (rating/popularity/plays filters still apply). */
  ids: string[];
  type: PuzzleType;
};

export type ImportSummary = {
  lines: number;
  unreadable: number;
  matchedFilters: number;
  invalid: { reason: string; count: number }[];
  selected: number;
  existing: number;
  toInsert: number;
  newThemes: { slug: string; title: string; category: string }[];
  missingIds: string[];
  ratingMin: number | null;
  ratingMax: number | null;
  sample: { sourceId: string; rating: number; popularity: number; nbPlays: number; moves: number; themes: string[]; exists: boolean }[];
};

export function uuidV5(name: string, namespace = UUID_NAMESPACE): string {
  const ns = Buffer.from(namespace.replace(/-/g, ""), "hex");
  const hash = createHash("sha1").update(ns).update(name, "utf8").digest();
  hash[6] = (hash[6]! & 0x0f) | 0x50;
  hash[8] = (hash[8]! & 0x3f) | 0x80;
  const hex = hash.subarray(0, 16).toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export const lichessPuzzleId = (sourceId: string) => uuidV5(`puzzle:${LICHESS_SOURCE}:${sourceId}`);
export const lichessSequenceId = (sourceId: string) => uuidV5(`move_sequence:${LICHESS_SOURCE}:${sourceId}`);

function playUci(game: Chess, uci: string): boolean {
  try {
    return game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }) != null;
  } catch {
    return false;
  }
}

const REASONS = {
  short: "kurulum hamlesi + en az bir çözüm hamlesi gerekli",
  uci: "hamleler UCI değil",
  rating: "rating 100–3500 dışında",
  fen: "geçersiz FEN",
  illegal: "kuralsız hamle",
};

/** Lichess row → move sequence (FEN → start_fen, first move → setup_move, rest → moves), or why it cannot be used. */
function prepare(row: LichessCsvRow): PreparedPuzzle | string {
  const uciMoves = row.moves.split(/\s+/).filter(Boolean);
  if (uciMoves.length < 2) return REASONS.short;
  if (!uciMoves.every((m) => /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(m))) return REASONS.uci;
  if (row.rating < 100 || row.rating > 3500) return REASONS.rating;
  let game: Chess;
  try {
    game = new Chess(row.fen);
  } catch {
    return REASONS.fen;
  }
  for (const uci of uciMoves) if (!playUci(game, uci)) return REASONS.illegal;
  const [setupMove, ...moves] = uciMoves;
  return {
    sourceId: row.puzzleId,
    startFen: row.fen,
    setupMove: setupMove!,
    moves: moves.join(" "),
    rating: row.rating,
    ratingDeviation: Math.min(500, Math.max(0, row.ratingDeviation)),
    popularity: Math.min(100, Math.max(-100, row.popularity)),
    nbPlays: row.nbPlays,
    themes: resolveThemes(row.themes, row.openingTags).themes,
  };
}

const BUCKET = 100;

/** Round-robin over 100-point rating buckets so a limited import is spread over the range (as the script does). */
function spread(buckets: PreparedPuzzle[][], limit: number): PreparedPuzzle[] {
  const result: PreparedPuzzle[] = [];
  for (let round = 0; result.length < limit; round++) {
    let added = false;
    for (const bucket of buckets) {
      const puzzle = bucket[round];
      if (puzzle && result.length < limit) {
        result.push(puzzle);
        added = true;
      }
    }
    if (!added) break;
  }
  return result.sort((a, b) => a.rating - b.rating || a.sourceId.localeCompare(b.sourceId));
}

/** Reads the file, applies the filters and picks the puzzles to import. */
export function selectPuzzles(text: string, options: ImportOptions) {
  const stats = { lines: 0, unreadable: 0 };
  const ids = options.ids.length ? new Set(options.ids) : null;
  const seenIds = new Set<string>();
  const bucketCount = Math.floor((options.maxRating - options.minRating) / BUCKET) + 1;
  const perBucket = ids ? Infinity : Math.ceil(options.limit / bucketCount);
  const buckets: PreparedPuzzle[][] = Array.from({ length: bucketCount }, () => []);
  const invalid = new Map<string, number>();
  let matchedFilters = 0;

  for (const row of parseLichessCsv(text, stats)) {
    if (ids) {
      if (!ids.has(row.puzzleId)) continue;
      seenIds.add(row.puzzleId);
    }
    if (row.rating < options.minRating || row.rating > options.maxRating) continue;
    if (row.popularity < options.minPopularity || row.nbPlays < options.minPlays) continue;
    matchedFilters++;
    const bucket = Math.floor((row.rating - options.minRating) / BUCKET);
    if (buckets[bucket]!.length >= perBucket) continue;
    const prepared = prepare(row);
    if (typeof prepared === "string") {
      invalid.set(prepared, (invalid.get(prepared) ?? 0) + 1);
      continue;
    }
    buckets[bucket]!.push(prepared);
  }

  return {
    puzzles: spread(buckets, options.limit),
    lines: stats.lines,
    unreadable: stats.unreadable,
    matchedFilters,
    invalid: [...invalid].map(([reason, count]) => ({ reason, count })),
    missingIds: ids ? [...ids].filter((id) => !seenIds.has(id)) : [],
  };
}

async function existingPuzzleIds(puzzles: PreparedPuzzle[]): Promise<Set<string>> {
  const db = adminDb();
  const found = new Set<string>();
  for (const part of chunk(puzzles.map((p) => lichessPuzzleId(p.sourceId)), 200)) {
    const { data, error } = await db.from("puzzles").select("id").in("id", part);
    if (error) throw error;
    for (const row of data ?? []) found.add(row.id);
  }
  // A puzzle with the same (source, source_id) but another id (e.g. added by hand) also counts as existing.
  for (const part of chunk(puzzles.map((p) => p.sourceId), 200)) {
    const { data, error } = await db.from("puzzles").select("source_id").eq("source", LICHESS_SOURCE).in("source_id", part);
    if (error) throw error;
    for (const row of data ?? []) if (row.source_id) found.add(lichessPuzzleId(row.source_id));
  }
  return found;
}

function uniqueThemes(puzzles: PreparedPuzzle[]): Map<string, ResolvedTheme> {
  const themes = new Map<string, ResolvedTheme>();
  for (const p of puzzles) for (const t of p.themes) if (!themes.has(t.slug)) themes.set(t.slug, t);
  return themes;
}

async function existingThemeSlugs(slugs: string[]): Promise<Map<string, string>> {
  const db = adminDb();
  const ids = new Map<string, string>();
  for (const part of chunk(slugs, 200)) {
    const { data, error } = await db.from("themes").select("id, slug").in("slug", part);
    if (error) throw error;
    for (const row of data ?? []) ids.set(row.slug, row.id);
  }
  return ids;
}

async function analyze(text: string, options: ImportOptions) {
  const picked = selectPuzzles(text, options);
  const existing = await existingPuzzleIds(picked.puzzles);
  return { picked, existing, summary: await summaryOf(picked, existing) };
}

async function summaryOf(picked: ReturnType<typeof selectPuzzles>, existing: Set<string>): Promise<ImportSummary> {
  const themes = uniqueThemes(picked.puzzles.filter((p) => !existing.has(lichessPuzzleId(p.sourceId))));
  const known = await existingThemeSlugs([...themes.keys()]);
  return {
    lines: picked.lines,
    unreadable: picked.unreadable,
    matchedFilters: picked.matchedFilters,
    invalid: picked.invalid,
    selected: picked.puzzles.length,
    existing: picked.puzzles.filter((p) => existing.has(lichessPuzzleId(p.sourceId))).length,
    toInsert: picked.puzzles.filter((p) => !existing.has(lichessPuzzleId(p.sourceId))).length,
    newThemes: [...themes.values()].filter((t) => !known.has(t.slug)).map(({ slug, title, category }) => ({ slug, title, category })),
    missingIds: picked.missingIds.slice(0, 50),
    ratingMin: picked.puzzles[0]?.rating ?? null,
    ratingMax: picked.puzzles.at(-1)?.rating ?? null,
    sample: picked.puzzles.slice(0, 25).map((p) => ({
      sourceId: p.sourceId,
      rating: p.rating,
      popularity: p.popularity,
      nbPlays: p.nbPlays,
      moves: Math.ceil(p.moves.split(" ").length / 2),
      themes: p.themes.map((t) => t.slug),
      exists: existing.has(lichessPuzzleId(p.sourceId)),
    })),
  };
}

export async function summarize(text: string, options: ImportOptions): Promise<ImportSummary> {
  return (await analyze(text, options)).summary;
}

/** Inserts what is not there yet (same as the script's database target); returns how many puzzles were added. */
export async function importPuzzles(text: string, options: ImportOptions): Promise<{ summary: ImportSummary; inserted: number; themesAdded: number }> {
  const { picked, existing, summary } = await analyze(text, options);
  const puzzles = picked.puzzles.filter((p) => !existing.has(lichessPuzzleId(p.sourceId)));
  if (!puzzles.length) return { summary, inserted: 0, themesAdded: 0 };
  const db = adminDb();

  const themes = uniqueThemes(puzzles);
  for (const part of chunk([...themes.values()], 1000)) {
    const { error } = await db.from("themes").upsert(
      part.map((t) => ({ slug: t.slug, title: t.title, category: t.category })),
      { onConflict: "slug", ignoreDuplicates: true },
    );
    if (error) throw error;
  }
  const themeIds = await existingThemeSlugs([...themes.keys()]);

  for (const part of chunk(puzzles, 1000)) {
    const { error } = await db.from("move_sequences").upsert(
      part.map((p) => ({ id: lichessSequenceId(p.sourceId), start_fen: p.startFen, setup_move: p.setupMove, moves: p.moves })),
      { onConflict: "id", ignoreDuplicates: true },
    );
    if (error) throw error;
  }
  for (const part of chunk(puzzles, 1000)) {
    const { error } = await db.from("puzzles").upsert(
      part.map((p) => ({
        id: lichessPuzzleId(p.sourceId),
        move_sequence_id: lichessSequenceId(p.sourceId),
        type: options.type,
        rating: p.rating,
        rating_deviation: p.ratingDeviation,
        popularity: p.popularity,
        source: LICHESS_SOURCE,
        source_id: p.sourceId,
      })),
      { onConflict: "id", ignoreDuplicates: true },
    );
    if (error) throw error;
  }
  const links = puzzles.flatMap((p) =>
    p.themes.flatMap((t) => {
      const themeId = themeIds.get(t.slug);
      return themeId ? [{ puzzle_id: lichessPuzzleId(p.sourceId), theme_id: themeId, weight: t.weight }] : [];
    }),
  );
  for (const part of chunk(links, 1000)) {
    const { error } = await db.from("puzzle_themes").upsert(part, { onConflict: "puzzle_id,theme_id", ignoreDuplicates: true });
    if (error) throw error;
  }
  return { summary, inserted: puzzles.length, themesAdded: summary.newThemes.length };
}
