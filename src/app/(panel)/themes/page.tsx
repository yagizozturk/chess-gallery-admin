import type { Metadata } from "next";

import { ThemesTable, type ThemeRow } from "@/app/(panel)/themes/themes-table";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireAdmin } from "@/lib/auth";
import { fetchAll } from "@/lib/fetch-all";
import { fmtNumber } from "@/lib/format";
import { PUZZLE_TYPE_LABELS, PUZZLE_TYPES } from "@/lib/labels";
import { adminDb } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Themes & types" };

async function typeStats() {
  const db = adminDb();
  const activeSections = (await db.from("sections").select("id").eq("is_active", true)).data?.map((s) => s.id) ?? [];
  return Promise.all(
    PUZZLE_TYPES.map(async (type) => {
      const [all, active, chapters, liveChapters] = await Promise.all([
        db.from("puzzles").select("id", { count: "exact", head: true }).eq("type", type),
        db.from("puzzles").select("id", { count: "exact", head: true }).eq("type", type).eq("is_active", true),
        db.from("chapters").select("id", { count: "exact", head: true }).eq("type", type),
        db.from("chapters").select("id", { count: "exact", head: true }).eq("type", type).in("section_id", activeSections.length ? activeSections : ["00000000-0000-0000-0000-000000000000"]),
      ]);
      return { type, puzzles: all.count ?? 0, active: active.count ?? 0, chapters: chapters.count ?? 0, liveChapters: liveChapters.count ?? 0 };
    }),
  );
}

export default async function ThemesPage() {
  await requireAdmin();
  const db = adminDb();
  const [raw, types] = await Promise.all([
    fetchAll<{ id: string; slug: string; title: string; category: string; created_at: string; puzzle_themes: { count: number }[] }>((from, to) =>
      db.from("themes").select("id, slug, title, category, created_at, puzzle_themes(count)").order("slug").range(from, to),
    ),
    typeStats(),
  ]);
  const themes: ThemeRow[] = raw.map(({ puzzle_themes, ...t }) => ({ ...t, puzzles: puzzle_themes[0]?.count ?? 0 }));
  const categories = [...new Set(themes.map((t) => t.category))].sort();
  const unused = themes.filter((t) => t.puzzles === 0).length;

  return (
    <>
      <PageHeader
        title="Themes and puzzle types"
        description={`${fmtNumber(themes.length)} themes, ${categories.length} categories${unused ? `, ${unused} unused` : ""}. The puzzle screen shows the puzzle's highest-weighted theme.`}
      />
      <ThemesTable themes={themes} categories={categories} />

      <Card>
        <CardHeader>
          <CardTitle>Puzzle types</CardTitle>
          <CardDescription>
            The <code>puzzle_type</code> enum (fixed in the schema, can&apos;t be changed here). A chapter&apos;s type sets its icon on the map; the game ignores type when picking puzzles.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead className="text-right">Puzzles (active)</TableHead>
                  <TableHead className="text-right">Chapters (in active sections)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {types.map((t) => (
                  <TableRow key={t.type}>
                    <TableCell>{PUZZLE_TYPE_LABELS[t.type]}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-mono">
                        {t.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {fmtNumber(t.puzzles)} ({fmtNumber(t.active)})
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {fmtNumber(t.chapters)} ({fmtNumber(t.liveChapters)})
                    </TableCell>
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
