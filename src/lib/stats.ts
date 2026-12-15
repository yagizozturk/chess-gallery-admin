import "server-only";

import { getAdminIds } from "@/lib/auth-users";
import { getFeatures } from "@/lib/features";
import { fetchAll } from "@/lib/fetch-all";
import { adminDb, adminDbUntyped } from "@/lib/supabase/admin";
import { addDays, istanbulDay, istanbulDayStart } from "@/lib/time";
import type { AdminStats, AdminStatsDay } from "@/types/proposals";

export type DashboardStats = AdminStats & { source: "rpc" | "fallback" };

/** Dashboard figures: admin_stats RPC when applied, else the same sums computed here from PostgREST reads. */
export async function getDashboardStats(days = 14): Promise<DashboardStats> {
  if ((await getFeatures()).stats) {
    const { data, error } = await adminDbUntyped().rpc("admin_stats", { p_days: days });
    if (error) throw error;
    return { ...(data as AdminStats), source: "rpc" };
  }
  return { ...(await computeStats(days)), source: "fallback" };
}

async function computeStats(dayCount: number): Promise<AdminStats> {
  const db = adminDb();
  const today = istanbulDay();
  const firstDay = addDays(today, -(dayCount - 1));
  const from = istanbulDayStart(firstDay).toISOString();
  const admins = await getAdminIds();
  const adminList = [...admins];

  const notAdmin = <Q extends { not: (c: string, o: string, v: string) => Q }>(q: Q) =>
    adminList.length ? q.not("id", "in", `(${adminList.join(",")})`) : q;

  const [playersRes, onboardedRes, attempts, guesses, newProfiles, ledger] = await Promise.all([
    notAdmin(db.from("profiles").select("id", { count: "exact", head: true })),
    notAdmin(db.from("profiles").select("id", { count: "exact", head: true }).not("start_level", "is", null)),
    fetchAll<{ user_id: string; status: string; created_at: string; started_at: string | null; finished_at: string | null }>((a, b) =>
      db
        .from("puzzle_attempts")
        .select("user_id, status, created_at, started_at, finished_at")
        .or(`created_at.gte.${from},started_at.gte.${from},finished_at.gte.${from}`)
        .order("id")
        .range(a, b),
    ),
    fetchAll<{ user_id: string; created_at: string }>((a, b) =>
      db.from("guess_attempts").select("user_id, created_at").gte("created_at", from).order("id").range(a, b),
    ),
    fetchAll<{ id: string; created_at: string }>((a, b) =>
      db.from("profiles").select("id, created_at").gte("created_at", from).order("id").range(a, b),
    ),
    fetchAll<{ amount: number; created_at: string }>((a, b) =>
      db.from("currency_ledger").select("amount, created_at").gte("created_at", from).order("id").range(a, b),
    ),
  ]);
  if (playersRes.error) throw playersRes.error;
  if (onboardedRes.error) throw onboardedRes.error;

  const byDay = new Map<string, AdminStatsDay & { _active: Set<string> }>();
  for (let i = 0; i < dayCount; i++) {
    const day = addDays(firstDay, i);
    byDay.set(day, { day, active_players: 0, puzzles_solved: 0, attempts: 0, guesses: 0, new_players: 0, coins: 0, _active: new Set() });
  }
  const dayOf = (iso: string | null) => (iso ? byDay.get(istanbulDay(new Date(iso))) : undefined);

  for (const a of attempts) {
    const activity = dayOf(a.finished_at ?? a.started_at ?? a.created_at);
    if (activity && !admins.has(a.user_id)) activity._active.add(a.user_id);
    if (a.status !== "started") {
      const finished = dayOf(a.finished_at);
      if (finished) {
        finished.attempts++;
        if (a.status === "completed") finished.puzzles_solved++;
      }
    }
  }
  for (const g of guesses) {
    const d = dayOf(g.created_at);
    if (!d) continue;
    d.guesses++;
    if (!admins.has(g.user_id)) d._active.add(g.user_id);
  }
  for (const p of newProfiles) {
    const d = dayOf(p.created_at);
    if (d && !admins.has(p.id)) d.new_players++;
  }
  for (const l of ledger) {
    const d = dayOf(l.created_at);
    if (d) d.coins += l.amount;
  }

  let banned = 0;
  if ((await getFeatures()).ban) {
    const { count } = await adminDbUntyped().from("profiles").select("id", { count: "exact", head: true }).not("banned_at", "is", null);
    banned = count ?? 0;
  }

  return {
    players: playersRes.count ?? 0,
    onboarded: onboardedRes.count ?? 0,
    banned,
    days: [...byDay.values()].map(({ _active, ...d }) => ({ ...d, active_players: _active.size })),
  };
}
