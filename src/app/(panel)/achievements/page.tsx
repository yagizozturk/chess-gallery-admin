import type { Metadata } from "next";

import { AchievementsTable, type AchievementListRow } from "@/app/(panel)/achievements/achievements-table";
import { BUILT_IN_ACHIEVEMENTS } from "@/app/(panel)/achievements/schemas";
import { PageHeader } from "@/components/page-header";
import { requireAdmin } from "@/lib/auth";
import { adminDb } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Achievements" };

export default async function AchievementsPage() {
  await requireAdmin();
  const { data, error } = await adminDb()
    .from("achievements")
    .select("id, slug, title, description, coin_reward, player_achievements(count)")
    .order("created_at");
  if (error) throw error;
  const rows: AchievementListRow[] = (data ?? []).map(({ player_achievements, ...a }) => ({
    ...a,
    earners: player_achievements[0]?.count ?? 0,
    rule: BUILT_IN_ACHIEVEMENTS[a.slug] ?? null,
  }));
  return (
    <>
      <PageHeader
        title="Achievements"
        description="Each achievement is earned once per player; its coin reward is written to the ledger as 'achievement' when earned. The app translates names by slug."
      />
      <AchievementsTable rows={rows} />
    </>
  );
}
