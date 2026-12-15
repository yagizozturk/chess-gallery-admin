import type { Metadata } from "next";

import { SectionFormCard } from "@/app/(panel)/sections/_components/section-form";
import { PageHeader } from "@/components/page-header";
import { requireAdmin } from "@/lib/auth";
import { getFeatures } from "@/lib/features";

export const metadata: Metadata = { title: "Yeni section" };

export default async function NewSectionPage() {
  await requireAdmin();
  const features = await getFeatures();
  return (
    <>
      <PageHeader
        title="Yeni section"
        description="Section pasif oluşturulur ve en sona eklenir; chapter'lar grid'e göre otomatik açılır. Sonra görseli yükle, tahminleri ekle, aktifleştir."
      />
      <SectionFormCard paletteEnabled={features.palette} placePalette={null} />
    </>
  );
}
