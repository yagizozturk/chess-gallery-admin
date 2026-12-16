import { TriangleAlertIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { SETTING_DEFAULTS } from "@/app/(panel)/settings/schemas";
import { SettingsFormCard } from "@/app/(panel)/settings/settings-form";
import { FeatureNotice } from "@/components/feature-notice";
import { PageHeader } from "@/components/page-header";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireAdmin } from "@/lib/auth";
import { getFeatures } from "@/lib/features";
import { fmtDateTime, fmtNumber } from "@/lib/format";
import { adminDb, adminDbUntyped } from "@/lib/supabase/admin";
import type { GameSettingRow } from "@/types/proposals";

export const metadata: Metadata = { title: "Game settings" };

export default async function SettingsPage() {
  await requireAdmin();
  const [features, sectionsResult] = await Promise.all([
    getFeatures(),
    adminDb().from("sections").select("id, order_index, final_bonus, guess_cooldown_tiles, guess_bonus_per_tile, full_collection_bonus, paintings(title)").order("order_index"),
  ]);
  if (sectionsResult.error) throw sectionsResult.error;
  const sections = (sectionsResult.data ?? []).map((s) => ({ ...s, title: s.paintings?.title ?? "?" }));
  let rows: GameSettingRow[] = [];
  if (features.gameSettings) {
    const { data, error } = await adminDbUntyped().from("game_settings").select("*").order("key");
    if (error) throw error;
    rows = (data ?? []) as GameSettingRow[];
  }
  const byKey = new Map(rows.map((r) => [r.key, r.value]));
  const num = (key: keyof typeof SETTING_DEFAULTS, fallback: number) => (typeof byKey.get(key) === "number" ? (byKey.get(key) as number) : fallback);
  const startRatings = { ...SETTING_DEFAULTS.start_ratings, ...((byKey.get("start_ratings") as Record<string, number> | undefined) ?? {}) };
  const values = {
    max_hints_per_puzzle: num("max_hints_per_puzzle", SETTING_DEFAULTS.max_hints_per_puzzle),
    attempt_idle_seconds: num("attempt_idle_seconds", SETTING_DEFAULTS.attempt_idle_seconds),
    coin_base: num("coin_base", SETTING_DEFAULTS.coin_base),
    pick_window_step: num("pick_window_step", SETTING_DEFAULTS.pick_window_step),
    start_ratings: startRatings,
  };
  const lastChange = rows.reduce<GameSettingRow | null>((a, r) => (!a || r.updated_at > a.updated_at ? r : a), null);

  return (
    <>
      <PageHeader
        title="Game settings"
        description={
          features.gameSettings
            ? `Read from the game_settings table; the game functions read the value on every call.${lastChange ? ` Last changed ${fmtDateTime(lastChange.updated_at)}.` : ""}`
            : "These values are currently hard-coded in the game's SQL functions; shown read-only below."
        }
      />
      {features.gameSettings ? (
        <Alert variant="destructive">
          <TriangleAlertIcon />
          <AlertTitle>Affects the live game</AlertTitle>
          <AlertDescription>A saved value applies to all players from the next RPC call onwards. Every change is written to the audit log.</AlertDescription>
        </Alert>
      ) : (
        <FeatureNotice feature="gameSettings">This migration changes the mobile app&apos;s logic, so review it separately.</FeatureNotice>
      )}
      <SettingsFormCard values={values} editable={features.gameSettings} />

      <Card>
        <CardHeader>
          <CardTitle>Per-section settings</CardTitle>
          <CardDescription>
            Bonuses and guess rules are set per section and edited on the <Link className="underline" href="/sections">Sections</Link> screen. Achievement rewards are under{" "}
            <Link className="underline" href="/achievements">Achievements</Link>.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Section</TableHead>
                  <TableHead className="text-right">Final bonus</TableHead>
                  <TableHead className="text-right">Guess cooldown (tiles)</TableHead>
                  <TableHead className="text-right">Guess bonus / hidden tile</TableHead>
                  <TableHead className="text-right">Full collection</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sections.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>
                      <Link className="hover:underline" href={`/sections/${s.id}`}>
                        {s.order_index}. {s.title}
                      </Link>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{fmtNumber(s.final_bonus)}</TableCell>
                    <TableCell className="text-right tabular-nums">{s.guess_cooldown_tiles}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtNumber(s.guess_bonus_per_tile)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtNumber(s.full_collection_bonus)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
