import type { Metadata } from "next";

import { PuzzleFormCard } from "@/app/(panel)/puzzles/_components/puzzle-form";
import { PageHeader } from "@/components/page-header";
import { requireAdmin } from "@/lib/auth";
import { listThemes } from "@/lib/puzzles/queries";

export const metadata: Metadata = { title: "Yeni puzzle" };

export default async function NewPuzzlePage() {
  await requireAdmin();
  const themes = await listThemes();
  return (
    <>
      <PageHeader title="Yeni puzzle" description="Elle eklenen puzzle'ın kaynağı 'manual' olur. Toplu ekleme için Lichess CSV içe aktarmayı kullan." />
      <PuzzleFormCard themes={themes} />
    </>
  );
}
