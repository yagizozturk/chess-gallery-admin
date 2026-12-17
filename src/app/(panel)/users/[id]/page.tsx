import { ScrollTextIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { UserActions } from "@/app/(panel)/users/[id]/user-actions";
import { AttemptsTable, GuessesTable, LedgerTable } from "@/app/(panel)/users/[id]/user-history";
import { UserBadges } from "@/app/(panel)/users/users-table";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { currentAdmin, requireAdmin } from "@/lib/auth";
import { fmtDateTime, fmtNumber } from "@/lib/format";
import { START_LEVEL_LABELS } from "@/lib/labels";
import { str } from "@/lib/search-params";
import { getUser } from "@/lib/users/queries";

export const metadata: Metadata = { title: "User" };

const TABS = ["progress", "attempts", "coins", "guesses", "achievements", "actions"] as const;

function Stat({ label, value, hint }: { label: string; value: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <Card size="sm">
      <CardContent className="flex flex-col gap-0.5">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="text-xl font-semibold tabular-nums">{value}</span>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </CardContent>
    </Card>
  );
}

export default async function UserPage({ params, searchParams }: PageProps<"/users/[id]">) {
  await requireAdmin();
  const [{ id }, sp, me] = await Promise.all([params, searchParams, currentAdmin()]);
  const user = await getUser(id);
  if (!user) notFound();
  const tab = str(sp, "tab");
  const defaultTab = TABS.includes(tab as (typeof TABS)[number]) ? tab : "progress";
  const { profile, auth, rating, streak, balance, sections } = user;
  const sectionLabel = Object.fromEntries(sections.map((s) => [s.id, `${s.order_index}. ${s.title}`]));
  const solved = user.attempts.filter((a) => a.status === "completed").length;
  const finished = user.attempts.filter((a) => a.status === "completed" || a.status === "failed").length;
  const banned = Boolean(auth?.bannedUntil || user.ban?.banned_at);
  const earned = user.ledger.filter((l) => l.amount > 0).reduce((s, l) => s + l.amount, 0);

  return (
    <>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            {profile.display_name ?? "(unnamed)"} <UserBadges auth={auth} bannedAt={user.ban?.banned_at ?? null} />
          </span>
        }
        description={
          <>
            <span className="font-mono">{profile.id}</span>
            {auth?.email ? ` · ${auth.email}` : ""} · joined {fmtDateTime(profile.created_at)}
            {auth?.lastSignInAt ? ` · last sign-in ${fmtDateTime(auth.lastSignInAt)}` : ""}
          </>
        }
        actions={
          <Button variant="outline" nativeButton={false} render={<Link href={`/audit?target=${profile.id}`} />}>
            <ScrollTextIcon /> Audit entries
          </Button>
        }
      />
      {banned && (
        <p className="text-sm text-destructive">
          Banned{user.ban?.banned_at ? ` (${fmtDateTime(user.ban.banned_at)}${user.ban.ban_reason ? `: ${user.ban.ban_reason}` : ""})` : ""}.
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Rating" value={rating ? Math.round(rating.rating) : "—"} hint={rating ? `RD ${Math.round(rating.rd)}` : undefined} />
        <Stat label="Start level" value={profile.start_level ? START_LEVEL_LABELS[profile.start_level] : "—"} />
        <Stat label="Coin balance" value={fmtNumber(balance)} hint={`${fmtNumber(earned)} earned in total`} />
        <Stat label="Clean streak" value={streak?.current_clean_streak ?? 0} hint={`best ${streak?.best_clean_streak ?? 0}`} />
        <Stat label="Puzzles solved" value={fmtNumber(solved)} hint={finished ? `${Math.round((solved / finished) * 100)}% success` : undefined} />
        <Stat label="Achievements" value={user.achievements.length} />
      </div>

      <Tabs defaultValue={defaultTab}>
        <TabsList className="flex-wrap">
          <TabsTrigger value="progress">Progress</TabsTrigger>
          <TabsTrigger value="attempts">Attempts ({user.attempts.length})</TabsTrigger>
          <TabsTrigger value="coins">Coin history ({user.ledger.length})</TabsTrigger>
          <TabsTrigger value="guesses">Guesses ({user.guesses.length})</TabsTrigger>
          <TabsTrigger value="achievements">Achievements ({user.achievements.length})</TabsTrigger>
          <TabsTrigger value="actions">Actions</TabsTrigger>
        </TabsList>

        <TabsContent value="progress" className="mt-4">
          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Section</TableHead>
                  <TableHead className="w-64">Tiles revealed</TableHead>
                  <TableHead>Painting</TableHead>
                  <TableHead>Guesses</TableHead>
                  <TableHead>Tile order (tile_order)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sections.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>
                      <Link className="hover:underline" href={`/sections/${s.id}`}>
                        {s.order_index}. {s.title}
                      </Link>{" "}
                      {!s.is_active && <Badge variant="outline">inactive</Badge>}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={s.chapters ? (s.completed / s.chapters) * 100 : 0} className="w-32" aria-label="Share of tiles revealed" />
                        <span className="tabular-nums text-sm">
                          {s.completed}/{s.chapters}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {s.state?.guessed_correctly ? (
                        <Badge>Guessed {s.state.guessed_at ? fmtDateTime(s.state.guessed_at) : ""}</Badge>
                      ) : s.state ? (
                        <Badge variant="outline">Not guessed</Badge>
                      ) : (
                        <span className="text-muted-foreground">not started</span>
                      )}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {s.guesses} {s.guesses === 1 ? "attempt" : "attempts"}{s.state ? ` · ${s.state.guesses_left} left` : ""}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{s.state ? s.state.tile_order.join(" ") : "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Completing chapter k reveals the player&apos;s tile_order[k] tile. Chapters are played in order.
          </p>
        </TabsContent>

        <TabsContent value="attempts" className="mt-4">
          <AttemptsTable rows={user.attempts} sectionLabel={sectionLabel} />
        </TabsContent>
        <TabsContent value="coins" className="mt-4">
          <LedgerTable rows={user.ledger} />
        </TabsContent>
        <TabsContent value="guesses" className="mt-4">
          <GuessesTable rows={user.guesses} sectionLabel={sectionLabel} />
        </TabsContent>
        <TabsContent value="achievements" className="mt-4">
          {user.achievements.length === 0 ? (
            <EmptyState title="No achievements" />
          ) : (
            <div className="overflow-hidden rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Achievement</TableHead>
                    <TableHead>Earned</TableHead>
                    <TableHead className="text-right">Reward</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {user.achievements.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell>
                        <Link className="hover:underline" href={`/achievements/${a.id}`}>
                          {a.title}
                        </Link>{" "}
                        <span className="font-mono text-xs text-muted-foreground">{a.slug}</span>
                      </TableCell>
                      <TableCell>{fmtDateTime(a.earned_at)}</TableCell>
                      <TableCell className="text-right tabular-nums">{a.coin_reward}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
        <TabsContent value="actions" className="mt-4">
          <UserActions
            userId={profile.id}
            displayName={profile.display_name}
            balance={balance}
            isAdmin={Boolean(auth?.isAdmin)}
            isAnonymous={Boolean(auth?.isAnonymous)}
            banned={banned}
            isSelf={me?.id === profile.id}
            sections={sections.map((s) => ({ id: s.id, label: `${s.order_index}. ${s.title}`, completed: s.completed }))}
            coinFeature={user.features.coinAdjustment}
            banFeature={user.features.ban}
          />
        </TabsContent>
      </Tabs>
    </>
  );
}
