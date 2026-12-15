import { InfoIcon } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";

import { ChapterEditor } from "@/app/(panel)/chapters/chapter-editor";
import { getChapterStats } from "@/app/(panel)/chapters/queries";
import { BarSeries } from "@/components/charts/bar-series";
import { UrlSelect } from "@/components/data-table/url-filters";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/states";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth";
import { fmtNumber } from "@/lib/format";
import { hasPlayerData, listSections, sectionPlayerData } from "@/lib/sections/queries";
import { str } from "@/lib/search-params";

export const metadata: Metadata = { title: "Chapter'lar" };

export default async function ChaptersPage({ searchParams }: PageProps<"/chapters">) {
  await requireAdmin();
  const sections = await listSections();
  if (!sections.length) {
    return (
      <>
        <PageHeader title="Chapter'lar" />
        <EmptyState title="Section yok" description="Önce bir section oluştur." />
      </>
    );
  }
  const wanted = str(await searchParams, "section");
  const section = sections.find((s) => s.id === wanted) ?? sections[0]!;
  const [{ chapters, histogram, totalPlayed }, playerData] = await Promise.all([getChapterStats(section.id), sectionPlayerData(section.id)]);
  const perStep = chapters.map((c) => ({ step: String(c.order_index), avg: c.avgRating === null ? 0 : Math.round(c.avgRating) }));

  return (
    <>
      <PageHeader
        title="Chapter'lar"
        description="Bir section'ın adımları: haritadaki her adım bir kare ve bir puzzle."
        actions={
          <UrlSelect
            name="section"
            label="Section"
            fallback={section.id}
            options={sections.map((s) => ({ value: s.id, label: `${s.order_index}. ${s.title}${s.is_active ? "" : " (pasif)"}` }))}
          />
        }
      />

      <Alert>
        <InfoIcon />
        <AlertTitle>Adımlara puzzle atanmıyor</AlertTitle>
        <AlertDescription>
          Oyun her oyuncuya, adıma girdiği anda rating&apos;ine yakın (±150, gerekirse genişleyen pencere) ve daha önce çözmediği bir puzzle seçiyor.
          Aşağıdaki rating dağılımı fiilen oynanan puzzle&apos;lardan hesaplanır. Adım tipi sadece haritadaki ikonu belirler.{" "}
          <Link className="underline" href={`/sections/${section.id}`}>
            Section ayrıntısı
          </Link>
        </AlertDescription>
      </Alert>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Oynanan puzzle&apos;ların rating dağılımı</CardTitle>
            <CardDescription>{fmtNumber(totalPlayed)} oyuncu-puzzle ataması · 100 puanlık aralıklar</CardDescription>
          </CardHeader>
          <CardContent>
            {histogram.length ? (
              <BarSeries data={histogram} xKey="bucket" yKey="count" label="Puzzle" />
            ) : (
              <EmptyState title="Henüz oynanmadı" description="Bu section'da puzzle denemesi yok." />
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Adıma göre ortalama puzzle rating</CardTitle>
            <CardDescription>Zorluk eğrisi: adım numarasına göre (oynanmamış adımlar 0)</CardDescription>
          </CardHeader>
          <CardContent>
            {totalPlayed ? (
              <BarSeries data={perStep} xKey="step" yKey="avg" label="Ort. rating" />
            ) : (
              <EmptyState title="Henüz oynanmadı" />
            )}
          </CardContent>
        </Card>
      </div>

      <ChapterEditor sectionId={section.id} chapters={chapters} canReorder={!hasPlayerData(playerData)} />
    </>
  );
}
