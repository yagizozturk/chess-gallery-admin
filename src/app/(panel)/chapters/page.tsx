import { InfoIcon } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";

import { ChapterEditor } from "@/app/(panel)/chapters/chapter-editor";
import { getChapterStats } from "@/app/(panel)/chapters/queries";
import { BarSeries } from "@/components/charts/bar-series";
import { UrlSelect } from "@/components/data-table/url-filters";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/states";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth";
import { fmtNumber } from "@/lib/format";
import { hasPlayerData, listSections, sectionPlayerData } from "@/lib/sections/queries";
import { str } from "@/lib/search-params";

export const metadata: Metadata = { title: "Chapters" };

export default async function ChaptersPage({ searchParams }: PageProps<"/chapters">) {
  await requireAdmin();
  const sections = await listSections();
  if (!sections.length) {
    return (
      <>
        <PageHeader title="Chapters" />
        <EmptyState title="No sections" description="Create a section first." />
      </>
    );
  }
  const wanted = str(await searchParams, "section");
  const section = sections.find((s) => s.id === wanted) ?? sections[0]!;
  const [{ chapters, histogram, totalPlayed }, playerData] = await Promise.all([getChapterStats(section.id), sectionPlayerData(section.id)]);
  const perStep = chapters.map((c) => ({ step: String(c.order_index), avg: c.avgRating === null ? 0 : Math.round(c.avgRating) }));

  return (
    <>
      <PageHeader
        title="Chapters"
        description="A section's steps: each step on the map is one tile and one puzzle."
        actions={
          <UrlSelect
            name="section"
            label="Section"
            fallback={section.id}
            options={sections.map((s) => ({ value: s.id, label: `${s.order_index}. ${s.title}${s.is_active ? "" : " (inactive)"}` }))}
          />
        }
      />

      <Alert>
        <InfoIcon />
        <AlertTitle>Puzzles are not assigned to steps</AlertTitle>
        <AlertDescription>
          When a player enters a step, the game picks a puzzle near their rating (±150, widening if needed) that they have not solved before.
          The rating distribution below is computed from puzzles actually played. The step type only sets the map icon.{" "}
          <Link className="underline" href={`/sections/${section.id}`}>
            Section details
          </Link>
        </AlertDescription>
      </Alert>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Rating distribution of played puzzles</CardTitle>
            <CardDescription>{fmtNumber(totalPlayed)} player-puzzle assignments · 100-point buckets</CardDescription>
          </CardHeader>
          <CardContent>
            {histogram.length ? (
              <BarSeries data={histogram} xKey="bucket" yKey="count" label="Puzzle" />
            ) : (
              <EmptyState title="Not played yet" description="No puzzle attempts in this section." />
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Average puzzle rating by step</CardTitle>
            <CardDescription>Difficulty curve by step number (unplayed steps are 0)</CardDescription>
          </CardHeader>
          <CardContent>
            {totalPlayed ? (
              <BarSeries data={perStep} xKey="step" yKey="avg" label="Avg. rating" />
            ) : (
              <EmptyState title="Not played yet" />
            )}
          </CardContent>
        </Card>
      </div>

      <ChapterEditor sectionId={section.id} chapters={chapters} canReorder={!hasPlayerData(playerData)} />
    </>
  );
}
