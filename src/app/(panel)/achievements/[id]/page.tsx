import { InfoIcon } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AchievementHeaderActions, EarnersTable, GrantCard, type Earner } from "@/app/(panel)/achievements/[id]/achievement-detail";
import { BUILT_IN_ACHIEVEMENTS } from "@/app/(panel)/achievements/schemas";
import { PageHeader } from "@/components/page-header";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth";
import { fetchAll } from "@/lib/fetch-all";
import { fmtNumber } from "@/lib/format";
import { adminDb } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Achievement" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function AchievementPage({ params }: PageProps<"/achievements/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const db = adminDb();
  const { data: achievement, error } = await db.from("achievements").select("id, slug, title, description, coin_reward").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!achievement) notFound();
  const raw = await fetchAll<{ user_id: string; earned_at: string; profiles: { display_name: string | null } | null }>((from, to) =>
    db.from("player_achievements").select("user_id, earned_at, profiles(display_name)").eq("achievement_id", id).order("earned_at", { ascending: false }).range(from, to),
  );
  const earners: Earner[] = raw.map((r) => ({ user_id: r.user_id, earned_at: r.earned_at, display_name: r.profiles?.display_name ?? null }));
  const rule = BUILT_IN_ACHIEVEMENTS[achievement.slug];

  return (
    <>
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            {achievement.title} <Badge variant="outline" className="font-mono">{achievement.slug}</Badge>
          </span>
        }
        description={achievement.description ?? undefined}
        actions={<AchievementHeaderActions achievement={achievement} builtIn={Boolean(rule)} />}
      />
      <Alert>
        <InfoIcon />
        <AlertTitle>{rule ? "The game grants this achievement itself" : "No rule"}</AlertTitle>
        <AlertDescription>{rule ?? "The game has no rule for this slug; it can only be granted manually from this page."}</AlertDescription>
      </Alert>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Card>
          <CardHeader>
            <CardTitle>
              Earners ({fmtNumber(earners.length)}) · reward {fmtNumber(achievement.coin_reward)} coins
            </CardTitle>
          </CardHeader>
          <CardContent>
            <EarnersTable id={achievement.id} earners={earners} />
          </CardContent>
        </Card>
        <GrantCard id={achievement.id} coinReward={achievement.coin_reward} />
      </div>
    </>
  );
}
