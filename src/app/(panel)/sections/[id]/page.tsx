import { ListOrderedIcon } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { AnswersPanel } from "@/app/(panel)/sections/_components/answers-panel";
import { DangerZone } from "@/app/(panel)/sections/_components/danger-zone";
import { NamesPanel } from "@/app/(panel)/sections/_components/names-panel";
import { DescriptionsPanel } from "@/app/(panel)/sections/_components/descriptions-panel";
import { DecorationsPanel } from "@/app/(panel)/sections/_components/decorations-panel";
import { ImagePanel } from "@/app/(panel)/sections/_components/image-panel";
import { PaletteSwatch } from "@/app/(panel)/sections/_components/palette-swatch";
import { SectionFormCard } from "@/app/(panel)/sections/_components/section-form";
import { TitlesPanel } from "@/app/(panel)/sections/_components/titles-panel";
import { FeatureNotice } from "@/components/feature-notice";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { requireAdmin } from "@/lib/auth";
import { getFeatures } from "@/lib/features";
import { fmtNumber } from "@/lib/format";
import { bendCount, decorationUrl } from "@/lib/sections/decorations";
import { getSection, hasPlayerData } from "@/lib/sections/queries";
import { sectionTileUrls } from "@/lib/sections/slice";
import { str } from "@/lib/search-params";

export async function generateMetadata({ params }: PageProps<"/sections/[id]">): Promise<Metadata> {
  const { id } = await params;
  const detail = /^[0-9a-f-]{36}$/i.test(id) ? await getSection(id) : null;
  return { title: detail ? detail.painting.title : "Section" };
}

const TABS = ["general", "name", "titles", "description", "answers", "image", "decorations"] as const;

export default async function SectionPage({ params, searchParams }: PageProps<"/sections/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [detail, features] = await Promise.all([getSection(id), getFeatures()]);
  if (!detail) notFound();
  const { section, painting, playerData } = detail;
  const n = section.grid_rows * section.grid_cols;
  const urls = await sectionTileUrls(id, section.tile_version, n);
  const tab = str(await searchParams, "tab");
  const defaultTab = TABS.includes(tab as (typeof TABS)[number]) ? tab : "general";
  const busy = hasPlayerData(playerData);
  const gridLocked = busy
    ? "The grid cannot change because there is player data."
    : section.is_active
      ? "Deactivate the section to change the grid."
      : null;
  const playerSummary = `${fmtNumber(playerData.states)} players entered · ${fmtNumber(playerData.progress)} tiles unlocked · ${fmtNumber(playerData.attempts)} attempts · ${fmtNumber(playerData.guesses)} guesses`;

  return (
    <>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            {painting.title}
            <Badge variant={section.is_active ? "default" : "outline"}>{section.is_active ? "Active" : "Inactive"}</Badge>
            <Badge variant="secondary">#{section.order_index}</Badge>
          </span>
        }
        description={
          <span className="flex flex-wrap items-center gap-3">
            {detail.names.find((n) => n.locale === "en")?.name ?? detail.names[0]?.name}
            {detail.names.length > 0 && " · "}
            {painting.artist} · {section.grid_rows}×{section.grid_cols} · {playerSummary}
            <PaletteSwatch name={detail.effectivePalette} pinned={detail.palette !== null} />
          </span>
        }
        actions={
          <Button variant="outline" nativeButton={false} render={<Link href={`/chapters?section=${id}`} />}>
            <ListOrderedIcon /> Chapters
          </Button>
        }
      />

      <Tabs defaultValue={defaultTab}>
        <TabsList className="flex-wrap">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="name">Section name ({detail.names.length})</TabsTrigger>
          <TabsTrigger value="titles">Titles ({detail.titles.length})</TabsTrigger>
          <TabsTrigger value="description">Description ({detail.descriptions.length})</TabsTrigger>
          <TabsTrigger value="answers">Accepted answers ({detail.answers.length})</TabsTrigger>
          <TabsTrigger value="image">Image and tiles</TabsTrigger>
          <TabsTrigger value="decorations">Decorations and gate</TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="mt-4 flex flex-col gap-4">
          <SectionFormCard
            id={id}
            paletteEnabled={features.palette}
            placePalette={detail.palette ? null : detail.effectivePalette}
            gridLocked={gridLocked}
            defaults={{
              title: painting.title,
              artist: painting.artist,
              year: painting.year ?? "",
              museum: painting.museum ?? "",
              license: painting.license,
              source_url: painting.source_url ?? "",
              grid_rows: section.grid_rows,
              grid_cols: section.grid_cols,
              final_bonus: section.final_bonus,
              guess_cooldown_tiles: section.guess_cooldown_tiles,
              guess_bonus_per_tile: section.guess_bonus_per_tile,
              full_collection_bonus: section.full_collection_bonus,
              palette: detail.palette ?? "",
            }}
          />
          {!features.palette && <FeatureNotice feature="palette">For now, the colour comes from the order among active sections.</FeatureNotice>}
          <DangerZone sectionId={id} active={section.is_active} playerSummary={playerSummary} canDelete={!busy} />
        </TabsContent>

        <TabsContent value="name" className="mt-4">
          <NamesPanel sectionId={id} paintingTitle={painting.title} names={detail.names} />
        </TabsContent>

        <TabsContent value="titles" className="mt-4">
          <TitlesPanel sectionId={id} paintingId={painting.id} titles={detail.titles} />
        </TabsContent>

        <TabsContent value="description" className="mt-4">
          <DescriptionsPanel sectionId={id} paintingId={painting.id} paintingTitle={painting.title} descriptions={detail.descriptions} />
        </TabsContent>

        <TabsContent value="answers" className="mt-4">
          <AnswersPanel
            sectionId={id}
            paintingId={painting.id}
            answers={detail.answers}
            testEnabled={features.testGuess}
            testNotice={<FeatureNotice feature="testGuess" />}
          />
        </TabsContent>

        <TabsContent value="image" className="mt-4">
          <ImagePanel
            sectionId={id}
            rows={section.grid_rows}
            cols={section.grid_cols}
            tileVersion={section.tile_version}
            width={painting.width}
            height={painting.height}
            fullUrl={urls.full}
            tileUrls={urls.tiles}
          />
        </TabsContent>

        <TabsContent value="decorations" className="mt-4">
          <DecorationsPanel
            sectionId={id}
            bends={bendCount(n)}
            decorations={detail.decorations.map((d) => ({ bend: d.bend, kind: d.kind, path: d.storage_path, url: decorationUrl(d.storage_path) }))}
            gate={
              detail.gate
                ? { kind: detail.gate.kind, path: detail.gate.storage_path, url: decorationUrl(detail.gate.storage_path), aspect: Number(detail.gate.aspect) }
                : null
            }
          />
        </TabsContent>
      </Tabs>
    </>
  );
}
