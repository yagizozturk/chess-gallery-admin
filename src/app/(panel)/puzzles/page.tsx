import { PlusIcon, UploadIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PuzzleTable } from "@/app/(panel)/puzzles/_components/puzzle-table";
import { ClearFilters, UrlNumberRange, UrlSearch, UrlSelect } from "@/components/data-table/url-filters";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { fmtNumber } from "@/lib/format";
import { PUZZLE_TYPE_LABELS, PUZZLE_TYPES } from "@/lib/labels";
import { listPuzzles, listSources, listThemes, PUZZLE_SORTS } from "@/lib/puzzles/queries";
import { int, pageOf, sortOf, str } from "@/lib/search-params";

export const metadata: Metadata = { title: "Puzzles" };

const PAGE_SIZE = 50;
const FILTERS = ["q", "rmin", "rmax", "type", "theme", "active", "source"];

export default async function PuzzlesPage({ searchParams }: PageProps<"/puzzles">) {
  await requireAdmin();
  const params = await searchParams;
  const page = pageOf(params);
  const sort = sortOf(params, PUZZLE_SORTS, "rating");
  const type = str(params, "type");
  const active = str(params, "active");
  const [themes, sources] = await Promise.all([listThemes(), listSources()]);
  const themeSlug = str(params, "theme");
  const theme = themes.find((t) => t.slug === themeSlug);

  const { rows, total } = await listPuzzles({
    page,
    pageSize: PAGE_SIZE,
    sort,
    q: str(params, "q"),
    minRating: int(params, "rmin"),
    maxRating: int(params, "rmax"),
    type: PUZZLE_TYPES.find((t) => t === type),
    themeId: theme?.id,
    active: active === "yes" || active === "no" ? active : undefined,
    source: str(params, "source"),
  });

  return (
    <>
      <PageHeader
        title="Puzzles"
        description={`${fmtNumber(total)} puzzles. For each chapter the game picks an active puzzle the player hasn't solved, close to their rating (±150, widening if needed); type doesn't affect the pick, inactive puzzles are never picked.`}
        actions={
          <>
            <Button variant="outline" nativeButton={false} render={<Link href="/puzzles/import" />}>
              <UploadIcon /> Lichess CSV
            </Button>
            <Button nativeButton={false} render={<Link href="/puzzles/new" />}>
              <PlusIcon /> New puzzle
            </Button>
          </>
        }
      />
      <PuzzleTable
        rows={rows}
        server={{ page, pageSize: PAGE_SIZE, total, sort: sort.raw }}
        toolbar={
          <>
            <UrlSearch placeholder="Lichess id or puzzle UUID…" />
            <UrlNumberRange minName="rmin" maxName="rmax" label="Rating" />
            <UrlSelect name="type" label="Type" options={PUZZLE_TYPES.map((t) => ({ value: t, label: PUZZLE_TYPE_LABELS[t] }))} />
            <UrlSelect
              name="theme"
              label="Theme"
              options={themes.map((t) => ({ value: t.slug, label: `${t.title} · ${t.category}` }))}
            />
            <UrlSelect
              name="active"
              label="Status"
              options={[
                { value: "yes", label: "Active" },
                { value: "no", label: "Inactive" },
              ]}
            />
            <UrlSelect name="source" label="Source" options={sources.map((s) => ({ value: s, label: s }))} />
            <ClearFilters names={FILTERS} />
          </>
        }
      />
    </>
  );
}
