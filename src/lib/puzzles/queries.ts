import "server-only";

import { cache } from "react";

import { fetchAll } from "@/lib/fetch-all";
import { adminDb } from "@/lib/supabase/admin";
import type { Database } from "@/types/database";

type PuzzleType = Database["public"]["Enums"]["puzzle_type"];
type AttemptStatus = Database["public"]["Enums"]["attempt_status"];

export type ThemeOption = { id: string; slug: string; title: string; category: string };

export const listThemes = cache(async (): Promise<ThemeOption[]> =>
  fetchAll<ThemeOption>((from, to) => adminDb().from("themes").select("id, slug, title, category").order("category").order("title").range(from, to)),
);

export const PUZZLE_SORTS = ["rating", "popularity", "created_at", "source_id"] as const;
export type PuzzleSort = (typeof PUZZLE_SORTS)[number];

export type PuzzleFilters = {
  page: number;
  pageSize: number;
  sort: { column: PuzzleSort; ascending: boolean };
  q?: string;
  minRating?: number;
  maxRating?: number;
  type?: PuzzleType;
  themeId?: string;
  active?: "yes" | "no";
  source?: string;
};

export type PuzzleListRow = {
  id: string;
  type: PuzzleType;
  rating: number;
  rating_deviation: number | null;
  popularity: number | null;
  source: string;
  source_id: string | null;
  is_active: boolean;
  created_at: string;
  themes: { slug: string; title: string; weight: number }[];
  attempts: number;
  solved: number;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function listPuzzles(f: PuzzleFilters): Promise<{ rows: PuzzleListRow[]; total: number }> {
  const db = adminDb();
  const select =
    "id, type, rating, rating_deviation, popularity, source, source_id, is_active, created_at, puzzle_themes(weight, themes(slug, title))" +
    (f.themeId ? ", theme_filter:puzzle_themes!inner(theme_id)" : "");
  let query = db.from("puzzles").select(select, { count: "exact" });
  if (f.themeId) query = query.eq("theme_filter.theme_id", f.themeId);
  if (f.q) query = UUID.test(f.q) ? query.eq("id", f.q) : query.ilike("source_id", `%${f.q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`);
  if (f.minRating !== undefined) query = query.gte("rating", f.minRating);
  if (f.maxRating !== undefined) query = query.lte("rating", f.maxRating);
  if (f.type) query = query.eq("type", f.type);
  if (f.active) query = query.eq("is_active", f.active === "yes");
  if (f.source) query = query.eq("source", f.source);
  query = query
    .order(f.sort.column, { ascending: f.sort.ascending, nullsFirst: false })
    .order("id")
    .range(f.page * f.pageSize, f.page * f.pageSize + f.pageSize - 1);

  const { data, count, error } = await query;
  if (error) throw error;
  type Raw = Omit<PuzzleListRow, "themes" | "attempts" | "solved"> & {
    puzzle_themes: { weight: number; themes: { slug: string; title: string } | null }[];
  };
  const raw = (data ?? []) as unknown as Raw[];

  const ids = raw.map((r) => r.id);
  const attempts = ids.length
    ? await fetchAll<{ puzzle_id: string; status: AttemptStatus }>((from, to) =>
        db.from("puzzle_attempts").select("puzzle_id, status").in("puzzle_id", ids).range(from, to),
      )
    : [];
  const stats = new Map<string, { attempts: number; solved: number }>();
  for (const a of attempts) {
    const s = stats.get(a.puzzle_id) ?? { attempts: 0, solved: 0 };
    s.attempts++;
    if (a.status === "completed") s.solved++;
    stats.set(a.puzzle_id, s);
  }

  return {
    total: count ?? 0,
    rows: raw.map(({ puzzle_themes, ...r }) => ({
      ...r,
      themes: puzzle_themes
        .flatMap((t) => (t.themes ? [{ slug: t.themes.slug, title: t.themes.title, weight: t.weight }] : []))
        .sort((a, b) => b.weight - a.weight),
      attempts: stats.get(r.id)?.attempts ?? 0,
      solved: stats.get(r.id)?.solved ?? 0,
    })),
  };
}

export async function listSources(): Promise<string[]> {
  // Few distinct values; read them from a small sample of each known source instead of a full scan.
  const { data } = await adminDb().from("puzzles").select("source").order("source").limit(1000);
  const known = new Set((data ?? []).map((r) => r.source));
  known.add("lichess");
  known.add("manual");
  return [...known].sort();
}

/** What refers to a puzzle: attempts and progress rows (on delete restrict), chapters' open attempts. */
export async function puzzleUsage(id: string) {
  const db = adminDb();
  const [attempts, progress, open] = await Promise.all([
    db.from("puzzle_attempts").select("id", { count: "exact", head: true }).eq("puzzle_id", id),
    db.from("player_progress").select("user_id", { count: "exact", head: true }).eq("puzzle_id", id),
    db.from("puzzle_attempts").select("id", { count: "exact", head: true }).eq("puzzle_id", id).eq("status", "started"),
  ]);
  return { attempts: attempts.count ?? 0, progress: progress.count ?? 0, open: open.count ?? 0 };
}

export async function getPuzzle(id: string) {
  if (!UUID.test(id)) return null;
  const db = adminDb();
  const { data: puzzle, error } = await db
    .from("puzzles")
    .select("*, move_sequences(*), puzzle_themes(theme_id, weight, themes(slug, title, category))")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!puzzle) return null;

  const [usage, attempts] = await Promise.all([
    puzzleUsage(id),
    fetchAll<{ status: AttemptStatus; hint_count: number; wrong_move_count: number; duration_ms: number | null }>((from, to) =>
      db.from("puzzle_attempts").select("status, hint_count, wrong_move_count, duration_ms").eq("puzzle_id", id).range(from, to),
    ),
  ]);
  const byStatus: Partial<Record<AttemptStatus, number>> = {};
  for (const a of attempts) byStatus[a.status] = (byStatus[a.status] ?? 0) + 1;
  const finished = attempts.filter((a) => a.status === "completed" || a.status === "failed");
  const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);

  const { move_sequences: sequence, puzzle_themes, ...rest } = puzzle;
  return {
    puzzle: rest,
    sequence: sequence!,
    themes: puzzle_themes
      .flatMap((t) => (t.themes ? [{ theme_id: t.theme_id, weight: t.weight, ...t.themes }] : []))
      .sort((a, b) => b.weight - a.weight),
    usage,
    stats: {
      byStatus,
      total: attempts.length,
      solveRate: finished.length ? (byStatus.completed ?? 0) / finished.length : null,
      avgHints: avg(finished.map((a) => a.hint_count)),
      avgWrong: avg(finished.map((a) => a.wrong_move_count)),
      avgDurationMs: avg(finished.flatMap((a) => (a.duration_ms === null ? [] : [a.duration_ms]))),
    },
  };
}

export type PuzzleDetail = NonNullable<Awaited<ReturnType<typeof getPuzzle>>>;
