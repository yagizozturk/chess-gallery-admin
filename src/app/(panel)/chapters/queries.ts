import "server-only";

import { fetchAll } from "@/lib/fetch-all";
import { adminDb } from "@/lib/supabase/admin";
import type { Database } from "@/types/database";

type PuzzleType = Database["public"]["Enums"]["puzzle_type"];

export type ChapterStats = {
  id: string;
  order_index: number;
  type: PuzzleType;
  is_final: boolean;
  /** Distinct (player, puzzle) assignments: one per player unless an attempt expired and moved on. */
  assigned: number;
  attempts: number;
  completed: number;
  failed: number;
  minRating: number | null;
  maxRating: number | null;
  avgRating: number | null;
  avgPlayerRating: number | null;
};

export async function getChapterStats(sectionId: string) {
  const db = adminDb();
  const { data: chapters, error } = await db.from("chapters").select("id, order_index, type, is_final").eq("section_id", sectionId).order("order_index");
  if (error) throw error;
  const ids = (chapters ?? []).map((c) => c.id);
  type Row = { chapter_id: string; user_id: string; puzzle_id: string; status: string; rating_before: number | null; puzzles: { rating: number } | null };
  const attempts = ids.length
    ? await fetchAll<Row>((a, b) =>
        db
          .from("puzzle_attempts")
          .select("chapter_id, user_id, puzzle_id, status, rating_before, puzzles(rating)")
          .in("chapter_id", ids)
          .order("id")
          .range(a, b) as unknown as PromiseLike<{ data: Row[] | null; error: unknown }>,
      )
    : [];

  // Ratings of the puzzles played in the section: one per (player, chapter, puzzle).
  const played = new Map<string, { chapter: string; rating: number }>();
  const stats = new Map<string, ChapterStats & { _ratings: number[]; _players: number[] }>();
  for (const c of chapters ?? []) {
    stats.set(c.id, { ...c, assigned: 0, attempts: 0, completed: 0, failed: 0, minRating: null, maxRating: null, avgRating: null, avgPlayerRating: null, _ratings: [], _players: [] });
  }
  for (const a of attempts) {
    const s = stats.get(a.chapter_id);
    if (!s) continue;
    if (a.status !== "started") s.attempts++;
    if (a.status === "completed") s.completed++;
    if (a.status === "failed" || a.status === "abandoned") s.failed++;
    if (a.rating_before !== null && a.status !== "started" && a.status !== "expired") s._players.push(a.rating_before);
    const key = `${a.user_id}|${a.chapter_id}|${a.puzzle_id}`;
    if (!played.has(key) && a.puzzles) {
      played.set(key, { chapter: a.chapter_id, rating: a.puzzles.rating });
      s._ratings.push(a.puzzles.rating);
    }
  }
  const avg = (xs: number[]) => (xs.length ? xs.reduce((x, y) => x + y, 0) / xs.length : null);
  const rows: ChapterStats[] = [...stats.values()].map(({ _ratings, _players, ...s }) => ({
    ...s,
    assigned: _ratings.length,
    minRating: _ratings.length ? Math.min(..._ratings) : null,
    maxRating: _ratings.length ? Math.max(..._ratings) : null,
    avgRating: avg(_ratings),
    avgPlayerRating: avg(_players),
  }));

  // Histogram in 100-point buckets.
  const ratings = [...played.values()].map((p) => p.rating);
  const buckets = new Map<number, number>();
  for (const r of ratings) buckets.set(Math.floor(r / 100) * 100, (buckets.get(Math.floor(r / 100) * 100) ?? 0) + 1);
  const histogram = ratings.length
    ? Array.from({ length: (Math.max(...buckets.keys()) - Math.min(...buckets.keys())) / 100 + 1 }, (_, i) => {
        const from = Math.min(...buckets.keys()) + i * 100;
        return { bucket: `${from}–${from + 99}`, count: buckets.get(from) ?? 0 };
      })
    : [];

  return { chapters: rows, histogram, totalPlayed: ratings.length };
}
