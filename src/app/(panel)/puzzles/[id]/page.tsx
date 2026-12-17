import { ExternalLinkIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PuzzleActions } from "@/app/(panel)/puzzles/_components/puzzle-actions";
import { PuzzleFormCard } from "@/app/(panel)/puzzles/_components/puzzle-form";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth";
import { fmtDateTime, fmtDuration, fmtNumber, shortId } from "@/lib/format";
import { ATTEMPT_STATUS_LABELS, PUZZLE_TYPE_LABELS } from "@/lib/labels";
import { getPuzzle, listThemes } from "@/lib/puzzles/queries";

export const metadata: Metadata = { title: "Puzzle" };

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-lg font-semibold tabular-nums">{value}</span>
    </div>
  );
}

export default async function PuzzlePage({ params }: PageProps<"/puzzles/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const [detail, themes] = await Promise.all([getPuzzle(id), listThemes()]);
  if (!detail) notFound();
  const { puzzle, sequence, stats, usage } = detail;
  const pct = (x: number | null) => (x === null ? "—" : `${Math.round(x * 100)}%`);

  return (
    <>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            Puzzle {puzzle.source_id ?? shortId(puzzle.id)}
            <Badge variant="outline">{PUZZLE_TYPE_LABELS[puzzle.type]}</Badge>
            {puzzle.is_active ? <Badge>Active</Badge> : <Badge variant="outline">Inactive</Badge>}
          </span>
        }
        description={
          <>
            {puzzle.source} · rating {puzzle.rating} · added {fmtDateTime(puzzle.created_at)} · <span className="font-mono">{puzzle.id}</span>
          </>
        }
        actions={
          <>
            {puzzle.source === "lichess" && puzzle.source_id && (
              <Button variant="ghost" nativeButton={false} render={<a href={`https://lichess.org/training/${puzzle.source_id}`} target="_blank" rel="noreferrer" />}>
                <ExternalLinkIcon /> Lichess
              </Button>
            )}
            <PuzzleActions id={puzzle.id} active={puzzle.is_active} played={usage} />
          </>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Plays</CardTitle>
          <CardDescription>
            Based on finished attempts (solved + failed). {usage.progress ? `${fmtNumber(usage.progress)} players revealed a tile with this puzzle.` : ""}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
          <Stat label="Attempts" value={fmtNumber(stats.total)} />
          <Stat label="Solve rate" value={pct(stats.solveRate)} />
          <Stat label="Avg. hints" value={stats.avgHints === null ? "—" : stats.avgHints.toFixed(2)} />
          <Stat label="Avg. wrong moves" value={stats.avgWrong === null ? "—" : stats.avgWrong.toFixed(2)} />
          <Stat label="Avg. time" value={stats.avgDurationMs === null ? "—" : fmtDuration(stats.avgDurationMs)} />
          <div className="col-span-2 flex flex-wrap items-end gap-1">
            {Object.entries(stats.byStatus).map(([status, n]) => (
              <Badge key={status} variant="outline">
                {ATTEMPT_STATUS_LABELS[status as keyof typeof ATTEMPT_STATUS_LABELS]}: {fmtNumber(n)}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      <PuzzleFormCard
        id={puzzle.id}
        themes={themes}
        source={puzzle.source}
        played={{ attempts: usage.attempts, open: usage.open }}
        defaults={{
          start_fen: sequence.start_fen,
          setup_move: sequence.setup_move ?? "",
          moves: sequence.moves,
          type: puzzle.type,
          rating: puzzle.rating,
          rating_deviation: puzzle.rating_deviation ?? "",
          popularity: puzzle.popularity ?? "",
          source_id: puzzle.source_id ?? "",
          is_active: puzzle.is_active,
          themes: detail.themes.map((t) => ({ theme_id: t.theme_id, weight: t.weight })),
        }}
      />
      <p className="text-sm text-muted-foreground">
        <Link className="underline" href="/puzzles">
          ← Puzzle list
        </Link>
      </p>
    </>
  );
}
