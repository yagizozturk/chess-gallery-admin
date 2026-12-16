"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { NewTheme, ThemeFields } from "@/app/(panel)/themes/schemas";
import { adminAction, must, UserError } from "@/lib/action";
import { audit } from "@/lib/audit";
import { fetchAll } from "@/lib/fetch-all";
import { adminDb } from "@/lib/supabase/admin";

const Id = z.uuid();

function revalidateThemes() {
  revalidatePath("/themes");
  revalidatePath("/puzzles");
}

export const createTheme = adminAction(NewTheme, async (input, admin) => {
  const { data } = await adminDb().from("themes").select("id").eq("slug", input.slug).maybeSingle();
  if (data) throw new UserError(`Slug "${input.slug}" already exists.`);
  const row = must(await adminDb().from("themes").insert(input).select("id").single())!;
  await audit(admin, { action: "theme.create", targetType: "theme", targetId: row.id, after: input });
  revalidateThemes();
  return { ok: true, message: "Theme added" };
});

/** The slug stays: the app translates themes by slug (i18n `themes`, puzzle effects). */
export const updateTheme = adminAction(ThemeFields.extend({ id: Id }), async ({ id, ...input }, admin) => {
  const before = must(await adminDb().from("themes").select("*").eq("id", id).maybeSingle());
  if (!before) throw new UserError("Theme not found.");
  must(await adminDb().from("themes").update(input).eq("id", id));
  await audit(admin, { action: "theme.update", targetType: "theme", targetId: id, before, after: input });
  revalidateThemes();
});

/** Deleting a theme removes its puzzle links (puzzle_themes cascades); the puzzles stay. */
export const deleteTheme = adminAction(z.object({ id: Id, reason: z.string().trim().min(3, "Reason is required").max(500) }), async ({ id, reason }, admin) => {
  const db = adminDb();
  const before = must(await db.from("themes").select("*").eq("id", id).maybeSingle());
  if (!before) throw new UserError("Theme not found.");
  const { count } = await db.from("puzzle_themes").select("puzzle_id", { count: "exact", head: true }).eq("theme_id", id);
  must(await db.from("themes").delete().eq("id", id));
  await audit(admin, { action: "theme.delete", targetType: "theme", targetId: id, reason, before: { ...before, puzzleLinks: count ?? 0 } });
  revalidateThemes();
  return { ok: true, message: `Theme deleted (${count ?? 0} puzzle links removed)` };
});

/** Moves every puzzle link of a theme to another one (keeping the higher weight), then deletes the first theme. */
export const mergeTheme = adminAction(z.object({ id: Id, into: Id, reason: z.string().trim().min(3, "Reason is required").max(500) }), async ({ id, into, reason }, admin) => {
  if (id === into) throw new UserError("Can't merge a theme into itself.");
  const db = adminDb();
  const [from, to] = await Promise.all([
    db.from("themes").select("*").eq("id", id).maybeSingle(),
    db.from("themes").select("*").eq("id", into).maybeSingle(),
  ]);
  if (!from.data || !to.data) throw new UserError("Theme not found.");
  const links = await fetchAll<{ puzzle_id: string; weight: number }>((a, b) => db.from("puzzle_themes").select("puzzle_id, weight").eq("theme_id", id).order("puzzle_id").range(a, b), { max: 1_000_000 });
  for (let i = 0; i < links.length; i += 200) {
    // 200 ids keep the .in() URL short.
    const part = links.slice(i, i + 200);
    const existing = must(await db.from("puzzle_themes").select("puzzle_id, weight").eq("theme_id", into).in("puzzle_id", part.map((l) => l.puzzle_id))) ?? [];
    const weightOf = new Map(existing.map((e) => [e.puzzle_id, e.weight]));
    const rows = part.map((l) => ({ puzzle_id: l.puzzle_id, theme_id: into, weight: Math.max(l.weight, weightOf.get(l.puzzle_id) ?? 0) }));
    must(await db.from("puzzle_themes").upsert(rows, { onConflict: "puzzle_id,theme_id" }));
  }
  must(await db.from("themes").delete().eq("id", id));
  await audit(admin, { action: "theme.merge", targetType: "theme", targetId: id, reason, before: from.data, after: { into: to.data, links: links.length } });
  revalidateThemes();
  return { ok: true, message: `${links.length} links moved to theme "${to.data.title}"` };
});
