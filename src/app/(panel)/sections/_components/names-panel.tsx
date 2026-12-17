"use client";

import { deleteSectionName, upsertSectionName } from "@/app/(panel)/sections/actions";
import { LocalizedTextPanel } from "@/app/(panel)/sections/_components/localized-text-panel";
import { SECTION_NAME_MAX } from "@/app/(panel)/sections/schemas";

export function NamesPanel({
  sectionId,
  paintingTitle,
  names,
}: {
  sectionId: string;
  paintingTitle: string;
  names: { locale: string; name: string }[];
}) {
  return (
    <LocalizedTextPanel
      noun="name"
      intro={
        <>
          section_names: the room&apos;s name on the map line where the section starts (“SECTION 2 · The Grand Gallery”). Players see it
          before the painting is guessed, so name the room, not the painting. The app uses the player&apos;s language, then the base
          language, then en; with none, the line shows the number only.
        </>
      }
      emptyDescription="The map line shows only the section number."
      syncCommand="npm run section-name:sync"
      jsonFile="assets/map/section-names.json"
      jsonKey={paintingTitle}
      max={SECTION_NAME_MAX}
      rows={names.map((n) => ({ locale: n.locale, text: n.name }))}
      save={({ locale, text }) => upsertSectionName({ sectionId, locale, name: text })}
      remove={(locale) => deleteSectionName({ sectionId, locale })}
    />
  );
}
