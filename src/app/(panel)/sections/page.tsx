import { PlusIcon } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";

import { SortableSections } from "@/app/(panel)/sections/_components/sortable-sections";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { listSections } from "@/lib/sections/queries";

export const metadata: Metadata = { title: "Section'lar" };

export default async function SectionsPage() {
  await requireAdmin();
  const sections = await listSections();
  return (
    <>
      <PageHeader
        title="Section'lar"
        description="Her section bir tablo. Haritadaki sırayı sürükle-bırak ile değiştir; aktif olanlar oyuncuya görünür."
        actions={
          <Button render={<Link href="/sections/new" />}>
            <PlusIcon /> Yeni section
          </Button>
        }
      />
      <SortableSections sections={sections} />
    </>
  );
}
