import Link from "next/link";
import type { Metadata } from "next";

import { BarSeries } from "@/components/charts/bar-series";
import { FeatureNotice } from "@/components/feature-notice";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listAuthUsers } from "@/lib/auth-users";
import { requireAdmin } from "@/lib/auth";
import { getFeatures } from "@/lib/features";
import { fmtDateTime, fmtNumber } from "@/lib/format";
import { getDashboardStats } from "@/lib/stats";
import { adminDb } from "@/lib/supabase/admin";
import { START_LEVEL_LABELS } from "@/lib/labels";

export const metadata: Metadata = { title: "Dashboard" };

async function getActiveSections() {
  const db = adminDb();
  const { data, error } = await db
    .from("sections")
    .select("id, order_index, grid_rows, grid_cols, tile_version, paintings(title, artist)")
    .eq("is_active", true)
    .order("order_index");
  if (error) throw error;
  const { data: states, error: stateError } = await db.from("player_section_state").select("section_id, guessed_correctly");
  if (stateError) throw stateError;
  const players = new Map<string, { entered: number; guessed: number }>();
  for (const s of states ?? []) {
    const p = players.get(s.section_id) ?? { entered: 0, guessed: 0 };
    p.entered++;
    if (s.guessed_correctly) p.guessed++;
    players.set(s.section_id, p);
  }
  return (data ?? []).map((s) => ({ ...s, players: players.get(s.id) ?? { entered: 0, guessed: 0 } }));
}

async function getRecentPlayers() {
  const { data, error } = await adminDb()
    .from("profiles")
    .select("id, display_name, start_level, created_at")
    .order("created_at", { ascending: false })
    .limit(30);
  if (error) throw error;
  const auth = await listAuthUsers();
  return (data ?? [])
    .filter((p) => !auth.get(p.id)?.isAdmin)
    .slice(0, 10)
    .map((p) => ({ ...p, auth: auth.get(p.id) ?? null }));
}

export default async function DashboardPage() {
  await requireAdmin();
  const [stats, sections, recent, features] = await Promise.all([
    getDashboardStats(14),
    getActiveSections(),
    getRecentPlayers(),
    getFeatures(),
  ]);
  const today = stats.days.at(-1);
  const tiles = [
    { label: "Players", value: stats.players, hint: `${fmtNumber(stats.onboarded)} finished onboarding` },
    { label: "Active players today", value: today?.active_players ?? 0, hint: "With an attempt or guess today" },
    { label: "Puzzles solved today", value: today?.puzzles_solved ?? 0, hint: `${fmtNumber(today?.attempts ?? 0)} attempts finished` },
    { label: "Active sections", value: sections.length, hint: stats.banned ? `${fmtNumber(stats.banned)} banned players` : "Paintings on the map" },
  ];

  return (
    <>
      <PageHeader title="Dashboard" description="Days follow Europe/Istanbul time. Admin accounts are not counted." />
      {!features.stats && (
        <FeatureNotice feature="stats">For now the figures are computed on the panel server from raw records.</FeatureNotice>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map((t) => (
          <Card key={t.label}>
            <CardHeader>
              <CardDescription>{t.label}</CardDescription>
              <CardTitle className="text-3xl tabular-nums">{fmtNumber(t.value)}</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">{t.hint}</CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Daily active players</CardTitle>
            <CardDescription>Last 14 days</CardDescription>
          </CardHeader>
          <CardContent>
            <BarSeries data={stats.days} xKey="day" yKey="active_players" label="Active players" xFormat="day" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Puzzles solved per day</CardTitle>
            <CardDescription>Last 14 days, completed attempts</CardDescription>
          </CardHeader>
          <CardContent>
            <BarSeries data={stats.days} xKey="day" yKey="puzzles_solved" label="Solved" xFormat="day" />
          </CardContent>
        </Card>
      </div>

      <Collapsible>
        <CollapsibleTrigger className="text-sm text-muted-foreground underline underline-offset-4">Show daily table</CollapsibleTrigger>
        <CollapsibleContent>
          <div className="mt-3 overflow-hidden rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Day</TableHead>
                  <TableHead className="text-right">Active</TableHead>
                  <TableHead className="text-right">Solved</TableHead>
                  <TableHead className="text-right">Finished attempts</TableHead>
                  <TableHead className="text-right">Guesses</TableHead>
                  <TableHead className="text-right">New players</TableHead>
                  <TableHead className="text-right">Coins earned</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...stats.days].reverse().map((d) => (
                  <TableRow key={d.day}>
                    <TableCell>{d.day}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtNumber(d.active_players)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtNumber(d.puzzles_solved)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtNumber(d.attempts)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtNumber(d.guesses)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtNumber(d.new_players)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtNumber(d.coins)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CollapsibleContent>
      </Collapsible>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Active sections</CardTitle>
            <CardDescription>In map order</CardDescription>
          </CardHeader>
          <CardContent>
            {sections.length === 0 ? (
              <EmptyState title="No active sections" description="Activate a section on the Sections screen." />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>Painting</TableHead>
                    <TableHead>Grid</TableHead>
                    <TableHead className="text-right">Players entered</TableHead>
                    <TableHead className="text-right">Guessed</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sections.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="tabular-nums">{s.order_index}</TableCell>
                      <TableCell>
                        <Link href={`/sections/${s.id}`} className="font-medium hover:underline">
                          {s.paintings?.title ?? "—"}
                        </Link>
                        <div className="text-xs text-muted-foreground">{s.paintings?.artist}</div>
                      </TableCell>
                      <TableCell>
                        {s.grid_rows}×{s.grid_cols}
                        {s.tile_version === 0 && (
                          <Badge variant="destructive" className="ml-2">
                            Not sliced
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{fmtNumber(s.players.entered)}</TableCell>
                      <TableCell className="text-right tabular-nums">{fmtNumber(s.players.guessed)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent sign-ups</CardTitle>
            <CardDescription>The 10 newest players</CardDescription>
          </CardHeader>
          <CardContent>
            {recent.length === 0 ? (
              <EmptyState title="No players yet" />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Player</TableHead>
                    <TableHead>Level</TableHead>
                    <TableHead>Account</TableHead>
                    <TableHead>Signed up</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recent.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>
                        <Link href={`/users/${p.id}`} className="font-medium hover:underline">
                          {p.display_name ?? "(unnamed)"}
                        </Link>
                      </TableCell>
                      <TableCell>{p.start_level ? START_LEVEL_LABELS[p.start_level] : "—"}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{p.auth?.isAnonymous ? "Anonymous" : (p.auth?.providers[0] ?? "—")}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{fmtDateTime(p.created_at)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
