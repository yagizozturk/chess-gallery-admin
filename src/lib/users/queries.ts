import "server-only";

import { getAdminIds, getAuthInfo, listAuthUsers, type AuthInfo } from "@/lib/auth-users";
import { getFeatures } from "@/lib/features";
import { fetchAll } from "@/lib/fetch-all";
import { balanceOf } from "@/lib/ledger";
import { adminDb, adminDbUntyped } from "@/lib/supabase/admin";
import type { Database } from "@/types/database";

type Enums = Database["public"]["Enums"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const USER_SORTS = ["created_at", "display_name"] as const;
export type UserSort = (typeof USER_SORTS)[number];

export type UserListRow = {
  id: string;
  display_name: string | null;
  start_level: Enums["start_level"] | null;
  created_at: string;
  rating: number | null;
  coins: number;
  completed: number;
  auth: AuthInfo | null;
  bannedAt: string | null;
};

export async function listUsers(f: {
  page: number;
  pageSize: number;
  sort: { column: UserSort; ascending: boolean };
  q?: string;
  showAdmins: boolean;
  status?: "banned" | "anonymous" | "linked" | "not_onboarded";
}): Promise<{ rows: UserListRow[]; total: number }> {
  const db = adminDb();
  const [adminIds, authUsers] = await Promise.all([getAdminIds(), listAuthUsers()]);
  let query = db.from("profiles").select("id, display_name, start_level, created_at, player_ratings(rating)", { count: "exact" });
  if (f.q) query = UUID.test(f.q) ? query.eq("id", f.q) : query.ilike("display_name", `%${f.q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`);
  if (!f.showAdmins && adminIds.size) query = query.not("id", "in", `(${[...adminIds].join(",")})`);
  if (f.status === "not_onboarded") query = query.is("start_level", null);
  if (f.status === "banned" || f.status === "anonymous" || f.status === "linked") {
    const ids = [...authUsers.values()]
      .filter((u) => (f.status === "banned" ? u.bannedUntil : f.status === "anonymous" ? u.isAnonymous : !u.isAnonymous))
      .map((u) => u.id);
    query = query.in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  }
  const { data, count, error } = await query
    .order(f.sort.column, { ascending: f.sort.ascending, nullsFirst: false })
    .order("id")
    .range(f.page * f.pageSize, f.page * f.pageSize + f.pageSize - 1);
  if (error) throw error;
  const ids = (data ?? []).map((p) => p.id);

  const [coins, progress, bans] = await Promise.all([
    ids.length ? db.from("leaderboard_all_time").select("user_id, coins").in("user_id", ids) : Promise.resolve({ data: [] }),
    ids.length ? fetchAll<{ user_id: string }>((a, b) => db.from("player_progress").select("user_id").in("user_id", ids).range(a, b)) : Promise.resolve([]),
    bannedAtOf(ids),
  ]);
  const coinsOf = new Map((coins.data ?? []).map((c) => [c.user_id, Number(c.coins ?? 0)]));
  const completedOf = new Map<string, number>();
  for (const p of progress) completedOf.set(p.user_id, (completedOf.get(p.user_id) ?? 0) + 1);

  return {
    total: count ?? 0,
    rows: (data ?? []).map((p) => ({
      id: p.id,
      display_name: p.display_name,
      start_level: p.start_level,
      created_at: p.created_at,
      rating: p.player_ratings?.rating ?? null,
      coins: coinsOf.get(p.id) ?? 0,
      completed: completedOf.get(p.id) ?? 0,
      auth: authUsers.get(p.id) ?? null,
      bannedAt: bans.get(p.id) ?? null,
    })),
  };
}

/** profiles.banned_at when the ban migration is applied. */
async function bannedAtOf(ids: string[]): Promise<Map<string, string>> {
  if (!ids.length || !(await getFeatures()).ban) return new Map();
  const { data } = await adminDbUntyped().from("profiles").select("id, banned_at").in("id", ids).not("banned_at", "is", null);
  return new Map(((data ?? []) as { id: string; banned_at: string }[]).map((r) => [r.id, r.banned_at]));
}

export type SectionProgress = {
  id: string;
  order_index: number;
  title: string;
  is_active: boolean;
  chapters: number;
  completed: number;
  state: Database["public"]["Tables"]["player_section_state"]["Row"] | null;
  guesses: number;
};

export async function getUser(id: string) {
  if (!UUID.test(id)) return null;
  const db = adminDb();
  const { data: profile, error } = await db.from("profiles").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!profile) return null;
  const features = await getFeatures();

  const [auth, rating, streak, balance, sections, chapters, progress, states, attempts, ledger, guesses, achievements, ban] = await Promise.all([
    getAuthInfo(id),
    db.from("player_ratings").select("*").eq("user_id", id).maybeSingle(),
    db.from("player_streaks").select("*").eq("user_id", id).maybeSingle(),
    balanceOf(id),
    db.from("sections").select("id, order_index, is_active, paintings(title)").order("order_index"),
    fetchAll<{ id: string; section_id: string; order_index: number }>((a, b) => db.from("chapters").select("id, section_id, order_index").range(a, b)),
    fetchAll<{ chapter_id: string; puzzle_id: string; completed_at: string }>((a, b) =>
      db.from("player_progress").select("chapter_id, puzzle_id, completed_at").eq("user_id", id).range(a, b),
    ),
    db.from("player_section_state").select("*").eq("user_id", id),
    fetchAll<Database["public"]["Tables"]["puzzle_attempts"]["Row"] & { puzzles: { rating: number; source_id: string | null } | null }>((a, b) =>
      db.from("puzzle_attempts").select("*, puzzles(rating, source_id)").eq("user_id", id).order("created_at", { ascending: false }).range(a, b),
    ),
    fetchAll<Record<string, unknown>>((a, b) =>
      (features.coinAdjustment ? adminDbUntyped() : db).from("currency_ledger").select("*").eq("user_id", id).order("id", { ascending: false }).range(a, b),
    ),
    fetchAll<Database["public"]["Tables"]["guess_attempts"]["Row"]>((a, b) =>
      db.from("guess_attempts").select("*").eq("user_id", id).order("created_at", { ascending: false }).range(a, b),
    ),
    db.from("player_achievements").select("earned_at, achievements(id, slug, title, coin_reward)").eq("user_id", id).order("earned_at"),
    features.ban ? adminDbUntyped().from("profiles").select("banned_at, ban_reason").eq("id", id).maybeSingle() : Promise.resolve({ data: null }),
  ]);

  const chapterSection = new Map(chapters.map((c) => [c.id, c]));
  const sectionRows: SectionProgress[] = (sections.data ?? []).map((s) => {
    const sectionChapters = chapters.filter((c) => c.section_id === s.id);
    return {
      id: s.id,
      order_index: s.order_index,
      title: s.paintings?.title ?? "?",
      is_active: s.is_active,
      chapters: sectionChapters.length,
      completed: progress.filter((p) => chapterSection.get(p.chapter_id)?.section_id === s.id).length,
      state: (states.data ?? []).find((st) => st.section_id === s.id) ?? null,
      guesses: guesses.filter((g) => g.section_id === s.id).length,
    };
  });

  return {
    profile,
    auth,
    rating: rating.data,
    streak: streak.data,
    balance,
    sections: sectionRows,
    progress: progress.map((p) => ({ ...p, step: chapterSection.get(p.chapter_id)?.order_index ?? null, section_id: chapterSection.get(p.chapter_id)?.section_id ?? null })),
    attempts: attempts.map((a) => ({
      ...a,
      step: chapterSection.get(a.chapter_id)?.order_index ?? null,
      section_id: chapterSection.get(a.chapter_id)?.section_id ?? null,
    })),
    ledger: ledger as (Database["public"]["Tables"]["currency_ledger"]["Row"] & { note?: string | null; created_by?: string | null })[],
    guesses,
    achievements: (achievements.data ?? []).flatMap((a) => (a.achievements ? [{ earned_at: a.earned_at, ...a.achievements }] : [])),
    ban: (ban.data as { banned_at: string | null; ban_reason: string | null } | null) ?? null,
    features,
  };
}

export type UserDetail = NonNullable<Awaited<ReturnType<typeof getUser>>>;
