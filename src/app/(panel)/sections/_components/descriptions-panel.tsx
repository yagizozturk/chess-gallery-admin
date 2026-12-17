"use client";

import { deleteDescription, upsertDescription } from "@/app/(panel)/sections/actions";
import { LocalizedTextPanel } from "@/app/(panel)/sections/_components/localized-text-panel";
import { DESCRIPTION_MAX } from "@/app/(panel)/sections/schemas";

export function DescriptionsPanel({
  sectionId,
  paintingId,
  paintingTitle,
  descriptions,
}: {
  sectionId: string;
  paintingId: string;
  paintingTitle: string;
  descriptions: { locale: string; description: string }[];
}) {
  return (
    <LocalizedTextPanel
      noun="description"
      intro={
        <>
          painting_descriptions: a few sentences about the painting. The player sees them only after the painting is revealed (the map&apos;s
          viewer and the gallery). The app uses the player&apos;s language, then the base language, then en.
        </>
      }
      emptyDescription="Players see no “About the painting” text for this painting."
      syncCommand="npm run painting-description:sync"
      jsonFile="assets/map/painting-descriptions.json"
      jsonKey={paintingTitle}
      max={DESCRIPTION_MAX}
      multiline
      rows={descriptions.map((d) => ({ locale: d.locale, text: d.description }))}
      save={({ locale, text }) => upsertDescription({ sectionId, paintingId, locale, description: text })}
      remove={(locale) => deleteDescription({ sectionId, paintingId, locale })}
    />
  );
}
