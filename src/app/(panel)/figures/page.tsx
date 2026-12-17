import type { Metadata } from "next";

import { FiguresGrid } from "@/app/(panel)/figures/figures-grid";
import { PageHeader } from "@/components/page-header";
import { requireAdmin } from "@/lib/auth";
import { listFigures } from "@/lib/figures";

export const metadata: Metadata = { title: "Map figures" };

export default async function FiguresPage() {
  await requireAdmin();
  const figures = await listFigures();
  return (
    <>
      <PageHeader
        title="Map figures"
        description="map_figures · public “decorations” bucket, figures/. The map puts them at random in the hollows of the route that have no decoration of their own: one per section, two from 15 steps. Players see them before guessing, so none may give a painting away."
      />
      <FiguresGrid figures={figures} />
    </>
  );
}
