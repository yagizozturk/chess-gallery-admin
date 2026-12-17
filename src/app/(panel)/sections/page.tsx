import { PlusIcon } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";

import { SortableSections } from "@/app/(panel)/sections/_components/sortable-sections";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { listSections } from "@/lib/sections/queries";

export const metadata: Metadata = { title: "Sections" };

export default async function SectionsPage() {
  await requireAdmin();
  const sections = await listSections();
  return (
    <>
      <PageHeader
        title="Sections"
        description="Each section is one painting. Drag and drop to change the order on the map; active ones are visible to players."
        actions={
          <Button nativeButton={false} render={<Link href="/sections/new" />}>
            <PlusIcon /> New section
          </Button>
        }
      />
      <SortableSections sections={sections} />
    </>
  );
}
