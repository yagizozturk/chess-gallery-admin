import "server-only";

import { getAdminIds } from "@/lib/auth-users";
import { getFeatures } from "@/lib/features";
import { fetchAll } from "@/lib/fetch-all";
import { adminDb, adminDbUntyped } from "@/lib/supabase/admin";
import { addDays, istanbulDayStart } from "@/lib/time";

export type LeaderboardEntry = {
  rank: number;
  user_id: string;
  display_name: string | null;
  coins: number;
  puzzle: number;
  bonus: number;
  adjustment: number;
};

/**
 * The game's leaderboard (get_leaderboard): ledger sum per player, only positive totals, rank() by coins.
 * week = Monday yyyy-mm-dd (Istanbul) or null for all time. Admins are left out (decision 7), and banned
 * players too once the ban migration exists (as the proposal's get_leaderboard does).
 */
export async function getLeaderboard(week: string | null, limit = 100): Promise<{ entries: LeaderboardEntry[]; players: number }> {
  const db = adminDb();
  const rows = await fetchAll<{ user_id: string; amount: number; reason: string }>(
    (a, b) => {
      let q = db.from("currency_ledger").select("user_id, amount, reason").order("id");
      if (week) q = q.gte("created_at", istanbulDayStart(week).toISOString()).lt("created_at", istanbulDayStart(addDays(week, 7)).toISOString());
      return q.range(a, b);
    },
    { max: 2_000_000 },
  );
  const excluded = new Set(await getAdminIds());
  if ((await getFeatures()).ban) {
    const { data } = await adminDbUntyped().from("profiles").select("id").not("banned_at", "is", null);
    for (const r of (data ?? []) as { id: string }[]) excluded.add(r.id);
  }

  const totals = new Map<string, { coins: number; puzzle: number; bonus: number; adjustment: number }>();
  for (const r of rows) {
    if (excluded.has(r.user_id)) continue;
    const t = totals.get(r.user_id) ?? { coins: 0, puzzle: 0, bonus: 0, adjustment: 0 };
    t.coins += r.amount;
    if (r.reason === "puzzle") t.puzzle += r.amount;
    else if (r.reason === "admin_adjustment") t.adjustment += r.amount;
    else t.bonus += r.amount;
    totals.set(r.user_id, t);
  }
  const sorted = [...totals].filter(([, t]) => t.coins > 0).sort((a, b) => b[1].coins - a[1].coins);
  const top = sorted.slice(0, limit);
  const names = new Map<string, string | null>();
  for (let i = 0; i < top.length; i += 200) {
    const { data } = await db.from("profiles").select("id, display_name").in("id", top.slice(i, i + 200).map(([id]) => id));
    for (const p of data ?? []) names.set(p.id, p.display_name);
  }

  let rank = 0;
  let prev: number | null = null;
  const entries = top
    .map(([user_id, t], i) => {
      if (t.coins !== prev) {
        rank = i + 1;
        prev = t.coins;
      }
      return { rank, user_id, display_name: names.get(user_id) ?? null, ...t };
    })
    .sort((a, b) => a.rank - b.rank || (a.display_name ?? "").toLowerCase().localeCompare((b.display_name ?? "").toLowerCase()));
  return { entries, players: sorted.length };
}

/** Mondays from the first ledger row's week to this week, newest first. */
export async function leaderboardWeeks(current: string): Promise<string[]> {
  const { data } = await adminDb().from("currency_ledger").select("created_at").order("created_at").limit(1).maybeSingle();
  if (!data) return [current];
  const weeks: string[] = [];
  for (let w = current; weeks.length < 260; w = addDays(w, -7)) {
    weeks.push(w);
    if (istanbulDayStart(addDays(w, 7)) <= new Date(data.created_at)) break;
    if (istanbulDayStart(w) <= new Date(data.created_at)) break;
  }
  return weeks;
}
