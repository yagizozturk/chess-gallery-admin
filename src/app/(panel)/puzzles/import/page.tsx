import type { Metadata } from "next";

import { ImportForm } from "@/app/(panel)/puzzles/import/import-form";
import { PageHeader } from "@/components/page-header";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Lichess import" };

export default async function ImportPage() {
  await requireAdmin();
  return (
    <>
      <PageHeader
        title="Import from Lichess CSV"
        description="FEN → start_fen, first move → setup move, the rest → solution. Every move is played with chess.js; illegal ones are skipped. Themes are mapped from Lichess tags."
      />
      <ImportForm />
    </>
  );
}
