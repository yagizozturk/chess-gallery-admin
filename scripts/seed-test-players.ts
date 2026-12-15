/**
 * LOCAL ONLY. Creates anonymous test players that play through the game's own RPCs, so the Users, Leaderboard
 * and Dashboard screens have data to show.
 *
 *   npm run seed:players -- [--count 5] [--puzzles 6] [--name "Test Oyuncu"]
 *
 * Each player signs in anonymously, completes onboarding with a random start level, then plays up to --puzzles
 * chapters on the map (start_puzzle_attempt → record_puzzle_move → save_puzzle_attempt; ~80% solved), and makes a
 * painting guess (right or wrong) whenever the game allows one. Refuses any Supabase URL that is not local.
 */
import { existsSync } from "node:fs";
import { parseArgs } from "node:util";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const { values: args } = parseArgs({
  options: { count: { type: "string", default: "5" }, puzzles: { type: "string", default: "6" }, name: { type: "string", default: "Test Oyuncu" } },
  strict: true,
});

const LEVELS = ["beginner", "easy", "medium", "hard", "expert"] as const;
// Accepted answers of the seed paintings, to try a right guess.
const KNOWN_ANSWERS: Record<string, string> = {
  "00000000-0000-4000-8000-000000000101": "inci küpeli kız",
  "00000000-0000-4000-8000-000000000102": "yıldızlı gece",
};

type Chapter = { chapter_id: string; completed: boolean; order_index: number };
type Section = { section_id: string; status: string; can_guess: boolean; revealed: boolean; chapters: Chapter[] };

async function rpc<T>(c: SupabaseClient, fn: string, params: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await c.rpc(fn, params);
  if (error) throw new Error(`${fn}: ${error.message}`);
  return data as T;
}

async function play(c: SupabaseClient, rounds: number, log: string[]) {
  for (let i = 0; i < rounds; i++) {
    const journey = await rpc<{ sections: Section[] }>(c, "get_journey");
    const section = journey.sections.find((s) => s.status === "active" && s.chapters.some((ch) => !ch.completed));
    if (!section) return;

    if (section.can_guess && !section.revealed) {
      // One guess per cooldown: about half the time the right answer (when known), else a wrong one.
      const answer = KNOWN_ANSWERS[section.section_id];
      const right = answer && Math.random() < 0.5;
      const res = await c.rpc("guess_painting", { p_section_id: section.section_id, p_text: right ? answer : "mona lisa" });
      log.push(`guess ${right ? "right" : "wrong"}: ${res.error ? res.error.message : "ok"}`);
    }

    const chapter = section.chapters.filter((ch) => !ch.completed).sort((a, b) => a.order_index - b.order_index)[0]!;
    const [attempt] = await rpc<{ attempt_id: string; moves: string }[]>(c, "start_puzzle_attempt", { p_chapter_id: chapter.chapter_id });
    const playerMoves = Math.ceil(attempt!.moves.split(" ").length / 2);
    const solved = Math.random() < 0.8;
    const wrong = solved ? (Math.random() < 0.3 ? 1 : 0) : 1;
    for (let m = 0; m < (solved ? playerMoves : 1) + wrong; m++) await rpc(c, "record_puzzle_move", { p_attempt_id: attempt!.attempt_id });
    await new Promise((r) => setTimeout(r, 50));
    await rpc(c, "save_puzzle_attempt", {
      p_attempt_id: attempt!.attempt_id,
      p_status: solved ? "completed" : "failed",
      p_client_duration_ms: 40,
      p_correct_move_count: solved ? playerMoves : 0,
      p_wrong_move_count: wrong,
      p_hint_count: solved && Math.random() < 0.2 ? 1 : 0,
      p_max_correct_streak: solved ? playerMoves : 0,
    });
    log.push(`${solved ? "solved" : "failed"} step ${chapter.order_index}`);
  }
}

async function main() {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(url)) throw new Error(`Refusing to run against ${url || "(no URL)"}: local stack only.`);
  const count = Number(args.count);
  const rounds = Number(args.puzzles);

  for (let i = 0; i < count; i++) {
    const c = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await c.auth.signInAnonymously();
    if (error) throw error;
    const level = LEVELS[Math.floor(Math.random() * LEVELS.length)]!;
    await rpc(c, "complete_onboarding", { p_start_level: level, p_display_name: args.name });
    const log: string[] = [];
    try {
      await play(c, Math.max(1, Math.round(rounds * (0.5 + Math.random()))), log);
    } catch (e) {
      log.push(`stopped: ${e instanceof Error ? e.message : String(e)}`);
    }
    console.log(`${data.user!.id} (${level}): ${log.join(", ")}`);
  }
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
