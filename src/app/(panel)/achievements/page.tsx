import type { Metadata } from "next";

import { AchievementsTable, type AchievementListRow } from "@/app/(panel)/achievements/achievements-table";
import { BUILT_IN_ACHIEVEMENTS } from "@/app/(panel)/achievements/schemas";
import { PageHeader } from "@/components/page-header";
import { requireAdmin } from "@/lib/auth";
import { adminDb } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Başarımlar" };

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
        title="Başarımlar"
        description="Her başarım oyuncu başına bir kez kazanılır; coin ödülü kazanıldığı anda ledger'a 'achievement' olarak yazılır. Uygulama adları slug'a göre çevirir."
      />
      <AchievementsTable rows={rows} />
    </>
  );
}
