import type { Metadata } from "next";

import { SectionFormCard } from "@/app/(panel)/sections/_components/section-form";
import { PageHeader } from "@/components/page-header";
import { requireAdmin } from "@/lib/auth";
import { getFeatures } from "@/lib/features";

export const metadata: Metadata = { title: "New section" };

export default async function NewSectionPage() {
  await requireAdmin();
  const features = await getFeatures();
  return (
    <>
      <PageHeader
        title="New section"
        description="The section is created inactive and added at the end; chapters are created automatically from the grid. Then upload the image, add accepted answers and activate it."
      />
      <SectionFormCard paletteEnabled={features.palette} placePalette={null} />
    </>
  );
}
