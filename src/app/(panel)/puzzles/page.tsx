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

export const metadata: Metadata = { title: "Puzzle'lar" };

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
        title="Puzzle'lar"
        description={`${fmtNumber(total)} puzzle. Oyun her adımda oyuncunun rating'ine yakın (±150, gerekirse genişleyen pencere), çözmediği aktif bir puzzle seçer; tip seçimi etkilemez, pasif puzzle seçilmez.`}
        actions={
          <>
            <Button variant="outline" render={<Link href="/puzzles/import" />}>
              <UploadIcon /> Lichess CSV
            </Button>
            <Button render={<Link href="/puzzles/new" />}>
              <PlusIcon /> Yeni puzzle
            </Button>
          </>
        }
      />
      <PuzzleTable
        rows={rows}
        server={{ page, pageSize: PAGE_SIZE, total, sort: sort.raw }}
        toolbar={
          <>
            <UrlSearch placeholder="Lichess id ya da puzzle UUID…" />
            <UrlNumberRange minName="rmin" maxName="rmax" label="Rating" />
            <UrlSelect name="type" label="Tip" options={PUZZLE_TYPES.map((t) => ({ value: t, label: PUZZLE_TYPE_LABELS[t] }))} />
            <UrlSelect
              name="theme"
              label="Tema"
              options={themes.map((t) => ({ value: t.slug, label: `${t.title} · ${t.category}` }))}
            />
            <UrlSelect
              name="active"
              label="Durum"
              options={[
                { value: "yes", label: "Aktif" },
                { value: "no", label: "Pasif" },
              ]}
            />
            <UrlSelect name="source" label="Kaynak" options={sources.map((s) => ({ value: s, label: s }))} />
            <ClearFilters names={FILTERS} />
          </>
        }
      />
    </>
  );
}
