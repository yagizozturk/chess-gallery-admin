import type { Metadata } from "next";

import { PuzzleFormCard } from "@/app/(panel)/puzzles/_components/puzzle-form";
import { PageHeader } from "@/components/page-header";
import { requireAdmin } from "@/lib/auth";
import { listThemes } from "@/lib/puzzles/queries";

export const metadata: Metadata = { title: "New puzzle" };

export default async function NewPuzzlePage() {
  await requireAdmin();
  const themes = await listThemes();
  return (
    <>
      <PageHeader title="New puzzle" description="Hand-made puzzles get the source 'manual'. For bulk additions use the Lichess CSV import." />
      <PuzzleFormCard themes={themes} />
    </>
  );
}
