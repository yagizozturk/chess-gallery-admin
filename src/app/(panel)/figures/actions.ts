"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { adminAction, UserError } from "@/lib/action";
import { audit } from "@/lib/audit";
import { addFigure, removeFigure } from "@/lib/figures";

function revalidateFigures() {
  revalidatePath("/figures");
}

export const uploadFigures = adminAction(z.instanceof(FormData), async (form, admin) => {
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (!files.length) throw new UserError("Choose at least one file.");
  if (files.length > 20) throw new UserError("Upload at most 20 files at once.");

  const added: string[] = [];
  const skipped: string[] = [];
  for (const file of files) {
    const path = await addFigure({ name: file.name, bytes: Buffer.from(await file.arrayBuffer()) });
    if (path) added.push(path);
    else skipped.push(file.name);
  }
  if (added.length) await audit(admin, { action: "figure.add", targetType: "map_figure", after: { paths: added } });
  revalidateFigures();
  const parts = [`${added.length} figure${added.length === 1 ? "" : "s"} added`];
  if (skipped.length) parts.push(`${skipped.length} already on the map`);
  return { ok: true, message: `${parts.join(", ")}.` };
});

export const deleteFigure = adminAction(z.object({ path: z.string().regex(/^figures\/.+/) }), async ({ path }, admin) => {
  const before = await removeFigure(path);
  if (!before) throw new UserError("This figure is no longer on the map.");
  await audit(admin, { action: "figure.delete", targetType: "map_figure", targetId: path, before: { path, ...before } });
  revalidateFigures();
  return { ok: true, message: "Figure taken off the map." };
});
