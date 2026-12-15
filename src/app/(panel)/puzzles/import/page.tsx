import type { Metadata } from "next";

import { ImportForm } from "@/app/(panel)/puzzles/import/import-form";
import { PageHeader } from "@/components/page-header";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Lichess içe aktarma" };

export default async function ImportPage() {
  await requireAdmin();
  return (
    <>
      <PageHeader
        title="Lichess CSV'den içe aktar"
        description="FEN → start_fen, ilk hamle → kurulum hamlesi, kalanlar → çözüm. Her hamle chess.js ile oynatılır; kuralsız olanlar atlanır. Temalar Lichess etiketlerinden eşlenir."
      />
      <ImportForm />
    </>
  );
}
