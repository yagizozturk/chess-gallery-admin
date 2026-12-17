"use server";

import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { z } from "zod";

import { SectionForm, ANSWER_LOCALE, DESCRIPTION_MAX, SECTION_NAME_MAX, TITLE_LOCALE } from "@/app/(panel)/sections/schemas";
import { adminAction, must, UserError } from "@/lib/action";
import { audit } from "@/lib/audit";
import { getFeatures } from "@/lib/features";
import { bendCount, listDecorationFiles, setDecoration, setGate, DECORATIONS_BUCKET } from "@/lib/sections/decorations";
import { getSection, hasPlayerData } from "@/lib/sections/queries";
import { downloadFullImage, listSectionFiles, slicePainting, TILES_BUCKET } from "@/lib/sections/slice";
import { adminDb, adminDbUntyped } from "@/lib/supabase/admin";
import type { AdminTestGuessResult } from "@/types/proposals";

const Id = z.uuid();

function revalidateSections(id?: string) {
  revalidatePath("/sections");
  revalidatePath("/chapters");
  revalidatePath("/");
  if (id) revalidatePath(`/sections/${id}`);
}

/** n chapters numbered 1..n, the last one final (what private.assert_section_chapters expects). */
function chapterRows(sectionId: string, n: number) {
  return Array.from({ length: n }, (_, i) => ({
    section_id: sectionId,
    order_index: i + 1,
    type: "tactic" as const,
    is_final: i === n - 1,
  }));
}

// -----------------------------------------------------------------------------
// Create / update
// -----------------------------------------------------------------------------
export const createSection = adminAction(SectionForm, async (input, admin) => {
  const db = adminDb();
  const paintingId = randomUUID();
  // storage_path, width and height are placeholders until the image is uploaded and cut.
  must(
    await db.from("paintings").insert({
      id: paintingId,
      title: input.title,
      artist: input.artist,
      year: input.year,
      museum: input.museum,
      license: input.license,
      source_url: input.source_url,
      storage_path: `pending/${paintingId}`,
      width: 1,
      height: 1,
    }),
  );

  const { data: last } = await db.from("sections").select("order_index").order("order_index", { ascending: false }).limit(1).maybeSingle();
  const sectionId = randomUUID();
  const { error } = await db.from("sections").insert({
    id: sectionId,
    painting_id: paintingId,
    order_index: (last?.order_index ?? 0) + 1,
    grid_rows: input.grid_rows,
    grid_cols: input.grid_cols,
    is_active: false,
    final_bonus: input.final_bonus,
    guess_cooldown_tiles: input.guess_cooldown_tiles,
    guess_bonus_per_tile: input.guess_bonus_per_tile,
    full_collection_bonus: input.full_collection_bonus,
  });
  if (error) {
    await db.from("paintings").delete().eq("id", paintingId);
    throw error;
  }
  must(await db.from("chapters").insert(chapterRows(sectionId, input.grid_rows * input.grid_cols)));
  if (input.palette && (await getFeatures()).palette) {
    must(await adminDbUntyped().from("sections").update({ palette: input.palette }).eq("id", sectionId));
  }
  await audit(admin, { action: "section.create", targetType: "section", targetId: sectionId, after: input });
  revalidateSections();
  return { ok: true, data: sectionId, message: "Section created. Now upload the painting image." };
});

export const updateSection = adminAction(SectionForm.extend({ id: Id }), async ({ id, ...input }, admin) => {
  const db = adminDb();
  const detail = await getSection(id);
  if (!detail) throw new UserError("Section not found.");
  const { section, painting } = detail;
  const gridChanged = section.grid_rows !== input.grid_rows || section.grid_cols !== input.grid_cols;

  if (gridChanged) {
    if (hasPlayerData(detail.playerData)) {
      throw new UserError("This section has player data; the grid size cannot change (it would break the tiles players have unlocked).");
    }
    if (section.is_active) throw new UserError("Deactivate the section before changing the grid size.");
  }

  must(
    await db
      .from("paintings")
      .update({
        title: input.title,
        artist: input.artist,
        year: input.year,
        museum: input.museum,
        license: input.license,
        source_url: input.source_url,
      })
      .eq("id", painting.id),
  );
  must(
    await db
      .from("sections")
      .update({
        final_bonus: input.final_bonus,
        guess_cooldown_tiles: input.guess_cooldown_tiles,
        guess_bonus_per_tile: input.guess_bonus_per_tile,
        full_collection_bonus: input.full_collection_bonus,
      })
      .eq("id", id),
  );
  if ((await getFeatures()).palette) {
    must(await adminDbUntyped().from("sections").update({ palette: input.palette || null }).eq("id", id));
  }

  let message = "Section saved.";
  if (gridChanged) {
    const n = input.grid_rows * input.grid_cols;
    must(await db.from("chapters").delete().eq("section_id", id));
    must(await db.from("sections").update({ grid_rows: input.grid_rows, grid_cols: input.grid_cols }).eq("id", id));
    must(await db.from("chapters").insert(chapterRows(id, n)));
    // Bends beyond the new route length would never show.
    must(await db.from("section_decorations").delete().eq("section_id", id).gte("bend", bendCount(n)));
    const full = await downloadFullImage(id, section.tile_version);
    if (full) {
      await slicePainting(id, full);
      message = `Grid is now ${input.grid_rows}×${input.grid_cols}; ${n} chapters recreated and the painting re-sliced.`;
    } else {
      message = `Grid is now ${input.grid_rows}×${input.grid_cols}; ${n} chapters recreated.`;
    }
  }

  await audit(admin, {
    action: "section.update",
    targetType: "section",
    targetId: id,
    before: { painting, section, palette: detail.palette },
    after: input,
  });
  revalidateSections(id);
  return { ok: true, message };
});

// -----------------------------------------------------------------------------
// Active, order, delete
// -----------------------------------------------------------------------------
export const setSectionActive = adminAction(z.object({ id: Id, active: z.boolean() }), async ({ id, active }, admin) => {
  const db = adminDb();
  const detail = await getSection(id);
  if (!detail) throw new UserError("Section not found.");
  if (active) {
    if (detail.section.tile_version === 0) throw new UserError("A section cannot be activated until its painting image is uploaded and sliced.");
    if (detail.answers.length === 0) throw new UserError("Add at least one accepted answer; otherwise nobody can guess the painting.");
  }
  const { error } = await db.from("sections").update({ is_active: active }).eq("id", id);
  if (error) {
    if ((error as { code?: string }).code === "23514") {
      throw new UserError(`Chapters are invalid, could not activate: ${error.message}`);
    }
    throw error;
  }
  await audit(admin, { action: active ? "section.activate" : "section.deactivate", targetType: "section", targetId: id });
  revalidateSections(id);
  return { ok: true, message: active ? "Section active: it is now on the map." : "Section inactive: removed from the map." };
});

export const reorderSections = adminAction(z.object({ ids: z.array(Id).min(1) }), async ({ ids }, admin) => {
  const db = adminDb();
  const { data: rows, error } = await db.from("sections").select("id, painting_id, grid_rows, grid_cols, order_index");
  if (error) throw error;
  const byId = new Map((rows ?? []).map((r) => [r.id, r]));
  if (ids.length !== byId.size || ids.some((id) => !byId.has(id))) {
    throw new UserError("The list is out of date; refresh the page and try again.");
  }
  const before = (rows ?? []).sort((a, b) => a.order_index - b.order_index).map((r) => r.id);
  // One statement: sections_order_index_key is deferrable (initially immediate), checked at the end of the statement.
  const payload = ids.map((id, i) => {
    const r = byId.get(id)!;
    return { id, painting_id: r.painting_id, grid_rows: r.grid_rows, grid_cols: r.grid_cols, order_index: i + 1 };
  });
  must(await db.from("sections").upsert(payload, { onConflict: "id" }));
  await audit(admin, { action: "section.reorder", targetType: "section", before, after: ids });
  revalidateSections();
  return { ok: true, message: "Order saved." };
});

export const deleteSection = adminAction(z.object({ id: Id, reason: z.string().trim().min(3, "Reason is required") }), async ({ id, reason }, admin) => {
  const db = adminDb();
  const detail = await getSection(id);
  if (!detail) throw new UserError("Section not found.");
  if (hasPlayerData(detail.playerData)) {
    throw new UserError("This section has player data and cannot be deleted. Deactivate it instead.");
  }
  const tiles = await listSectionFiles(id, null);
  const decorations = await listDecorationFiles(id);

  must(await db.from("sections").delete().eq("id", id));
  const { count } = await db.from("sections").select("id", { count: "exact", head: true }).eq("painting_id", detail.painting.id);
  if (!count) must(await db.from("paintings").delete().eq("id", detail.painting.id));
  if (tiles.length) await db.storage.from(TILES_BUCKET).remove(tiles);
  if (decorations.length) await db.storage.from(DECORATIONS_BUCKET).remove(decorations);

  // Keep the remaining order 1..n without gaps.
  const { data: rest } = await db.from("sections").select("id, painting_id, grid_rows, grid_cols, order_index").order("order_index");
  if (rest?.length) {
    must(await db.from("sections").upsert(rest.map((r, i) => ({ ...r, order_index: i + 1 })), { onConflict: "id" }));
  }

  await audit(admin, {
    action: "section.delete",
    targetType: "section",
    targetId: id,
    reason,
    before: { section: detail.section, painting: detail.painting, titles: detail.titles, names: detail.names, descriptions: detail.descriptions, answers: detail.answers },
  });
  revalidateSections();
  return { ok: true, message: "Section deleted." };
});

// -----------------------------------------------------------------------------
// Titles (painting_titles) and accepted answers (painting_answers)
// -----------------------------------------------------------------------------
export const upsertTitle = adminAction(
  z.object({
    sectionId: Id,
    paintingId: Id,
    locale: z.string().trim().regex(TITLE_LOCALE, "Language code, e.g. en, tr or pt-BR"),
    title: z.string().trim().min(1).max(200),
    artist_display: z.string().trim().min(1).max(200),
  }),
  async ({ sectionId, paintingId, ...row }, admin) => {
    must(await adminDb().from("painting_titles").upsert({ painting_id: paintingId, ...row }));
    await audit(admin, { action: "section.title_upsert", targetType: "section", targetId: sectionId, after: row });
    revalidateSections(sectionId);
    return { ok: true, message: `${row.locale} title saved.` };
  },
);

export const deleteTitle = adminAction(z.object({ sectionId: Id, paintingId: Id, locale: z.string() }), async ({ sectionId, paintingId, locale }, admin) => {
  must(await adminDb().from("painting_titles").delete().eq("painting_id", paintingId).eq("locale", locale));
  await audit(admin, { action: "section.title_delete", targetType: "section", targetId: sectionId, before: { locale } });
  revalidateSections(sectionId);
  return { ok: true, message: `${locale} title deleted.` };
});

// -----------------------------------------------------------------------------
// Section names (section_names): the room's name on the map line where the section starts
// -----------------------------------------------------------------------------
export const upsertSectionName = adminAction(
  z.object({
    sectionId: Id,
    locale: z.string().trim().regex(TITLE_LOCALE, "Language code, e.g. en, tr or pt-BR"),
    name: z.string().trim().min(1, "Write a name").max(SECTION_NAME_MAX, `At most ${SECTION_NAME_MAX} characters`),
  }),
  async ({ sectionId, ...row }, admin) => {
    const db = adminDb();
    const { data: before } = await db.from("section_names").select("name").eq("section_id", sectionId).eq("locale", row.locale).maybeSingle();
    must(await db.from("section_names").upsert({ section_id: sectionId, ...row }));
    await audit(admin, {
      action: "section.name_upsert",
      targetType: "section",
      targetId: sectionId,
      before: before ? { locale: row.locale, name: before.name } : null,
      after: row,
    });
    revalidateSections(sectionId);
    return { ok: true, message: `${row.locale} name saved.` };
  },
);

export const deleteSectionName = adminAction(z.object({ sectionId: Id, locale: z.string() }), async ({ sectionId, locale }, admin) => {
  const db = adminDb();
  const { data: before } = await db.from("section_names").select("name").eq("section_id", sectionId).eq("locale", locale).maybeSingle();
  must(await db.from("section_names").delete().eq("section_id", sectionId).eq("locale", locale));
  await audit(admin, { action: "section.name_delete", targetType: "section", targetId: sectionId, before: { locale, name: before?.name ?? null } });
  revalidateSections(sectionId);
  return { ok: true, message: `${locale} name deleted.` };
});

// -----------------------------------------------------------------------------
// Descriptions (painting_descriptions): shown to the player once the painting is revealed
// -----------------------------------------------------------------------------
export const upsertDescription = adminAction(
  z.object({
    sectionId: Id,
    paintingId: Id,
    locale: z.string().trim().regex(TITLE_LOCALE, "Language code, e.g. en, tr or pt-BR"),
    description: z.string().trim().min(1, "Write a description").max(DESCRIPTION_MAX, `At most ${DESCRIPTION_MAX} characters`),
  }),
  async ({ sectionId, paintingId, ...row }, admin) => {
    const db = adminDb();
    const { data: before } = await db.from("painting_descriptions").select("description").eq("painting_id", paintingId).eq("locale", row.locale).maybeSingle();
    must(await db.from("painting_descriptions").upsert({ painting_id: paintingId, ...row }));
    await audit(admin, {
      action: "section.description_upsert",
      targetType: "section",
      targetId: sectionId,
      before: before ? { locale: row.locale, description: before.description } : null,
      after: row,
    });
    revalidateSections(sectionId);
    return { ok: true, message: `${row.locale} description saved.` };
  },
);

export const deleteDescription = adminAction(
  z.object({ sectionId: Id, paintingId: Id, locale: z.string() }),
  async ({ sectionId, paintingId, locale }, admin) => {
    const db = adminDb();
    const { data: before } = await db.from("painting_descriptions").select("description").eq("painting_id", paintingId).eq("locale", locale).maybeSingle();
    must(await db.from("painting_descriptions").delete().eq("painting_id", paintingId).eq("locale", locale));
    await audit(admin, { action: "section.description_delete", targetType: "section", targetId: sectionId, before: { locale, description: before?.description ?? null } });
    revalidateSections(sectionId);
    return { ok: true, message: `${locale} description deleted.` };
  },
);

export const addAnswers = adminAction(
  z.object({
    sectionId: Id,
    paintingId: Id,
    locale: z.string().trim().regex(ANSWER_LOCALE, "Language code, e.g. en, tr, nl"),
    answers: z.string().min(1, "Enter at least one answer"),
  }),
  async ({ sectionId, paintingId, locale, answers }, admin) => {
    const list = [...new Set(answers.split("\n").map((a) => a.trim()).filter(Boolean))];
    if (!list.length) throw new UserError("Enter at least one answer.");
    const tooLong = list.find((a) => a.length > 200);
    if (tooLong) throw new UserError(`Longer than 200 characters: ${tooLong.slice(0, 40)}…`);
    const { data, error } = await adminDb()
      .from("painting_answers")
      .upsert(
        list.map((answer) => ({ painting_id: paintingId, answer, locale })),
        { onConflict: "painting_id,answer", ignoreDuplicates: true },
      )
      .select("id");
    if (error) throw error;
    await audit(admin, { action: "section.answers_add", targetType: "section", targetId: sectionId, after: { locale, answers: list } });
    revalidateSections(sectionId);
    const added = data?.length ?? 0;
    return { ok: true, message: added === list.length ? `${added} answers added.` : `${added} answers added, ${list.length - added} already existed.` };
  },
);

export const updateAnswer = adminAction(
  z.object({
    sectionId: Id,
    id: Id,
    answer: z.string().trim().min(1).max(200),
    locale: z.string().trim().regex(ANSWER_LOCALE, "Language code, e.g. en, tr, nl"),
  }),
  async ({ sectionId, id, ...row }, admin) => {
    must(await adminDb().from("painting_answers").update(row).eq("id", id));
    await audit(admin, { action: "section.answer_update", targetType: "section", targetId: sectionId, after: { id, ...row } });
    revalidateSections(sectionId);
    return { ok: true, message: "Answer updated." };
  },
);

export const deleteAnswer = adminAction(z.object({ sectionId: Id, id: Id }), async ({ sectionId, id }, admin) => {
  const { data } = await adminDb().from("painting_answers").select("*").eq("id", id).maybeSingle();
  must(await adminDb().from("painting_answers").delete().eq("id", id));
  await audit(admin, { action: "section.answer_delete", targetType: "section", targetId: sectionId, before: data });
  revalidateSections(sectionId);
  return { ok: true, message: "Answer deleted." };
});

export const testGuess = adminAction(z.object({ paintingId: Id, text: z.string().trim().min(1).max(200) }), async ({ paintingId, text }) => {
  if (!(await getFeatures()).testGuess) throw new UserError("The admin_test_guess migration has not been applied.");
  const { data, error } = await adminDbUntyped().rpc("admin_test_guess", { p_painting_id: paintingId, p_text: text });
  if (error) throw error;
  const result = data as AdminTestGuessResult;
  return { ok: true, data: result, message: result.accepted ? `Accepted ("${result.normalized}")` : `Not accepted ("${result.normalized}")` };
});

// -----------------------------------------------------------------------------
// Files (FormData: File objects)
// -----------------------------------------------------------------------------
const MAX_IMAGE_BYTES = 50 * 1024 * 1024;

function fileFrom(form: FormData, name = "file"): File | null {
  const f = form.get(name);
  return f instanceof File && f.size > 0 ? f : null;
}

export const uploadPainting = adminAction(z.instanceof(FormData), async (form, admin) => {
  const sectionId = Id.parse(form.get("sectionId"));
  const file = fileFrom(form);
  if (!file) throw new UserError("Choose an image.");
  if (file.size > MAX_IMAGE_BYTES) throw new UserError("The image is larger than 50 MB.");
  if (!/^image\/(jpeg|png|webp|tiff|avif|gif)$/.test(file.type)) throw new UserError("Upload a JPEG, PNG, WebP, TIFF, AVIF or GIF.");
  const maxSide = z.coerce.number().int().min(64).max(8000).parse(form.get("maxSide") ?? 1600);
  const quality = z.coerce.number().int().min(1).max(100).parse(form.get("quality") ?? 85);

  const result = await slicePainting(sectionId, Buffer.from(await file.arrayBuffer()), { maxSide, quality });
  await audit(admin, {
    action: "section.image_upload",
    targetType: "section",
    targetId: sectionId,
    after: { file: file.name, size: file.size, maxSide, quality, ...result },
  });
  revalidateSections(sectionId);
  return {
    ok: true,
    message: `${result.rows * result.cols} tiles + full.webp uploaded (${result.width}×${result.height}, v${result.version})${result.stale ? `, ${result.stale} old files deleted` : ""}.`,
  };
});

export const uploadDecoration = adminAction(z.instanceof(FormData), async (form, admin) => {
  const sectionId = Id.parse(form.get("sectionId"));
  const bend = z.coerce.number().int().min(0).parse(form.get("bend"));
  const file = fileFrom(form);
  if (!file) throw new UserError("Choose a file.");
  await setDecoration(sectionId, bend, { name: file.name, bytes: Buffer.from(await file.arrayBuffer()) });
  await audit(admin, { action: "section.decoration_set", targetType: "section", targetId: sectionId, after: { bend, file: file.name } });
  revalidateSections(sectionId);
  return { ok: true, message: `Bend ${bend} decoration saved.` };
});

export const removeDecoration = adminAction(z.object({ sectionId: Id, bend: z.number().int().min(0) }), async ({ sectionId, bend }, admin) => {
  await setDecoration(sectionId, bend, null);
  await audit(admin, { action: "section.decoration_remove", targetType: "section", targetId: sectionId, before: { bend } });
  revalidateSections(sectionId);
  return { ok: true, message: `Bend ${bend} cleared.` };
});

export const uploadGate = adminAction(z.instanceof(FormData), async (form, admin) => {
  const sectionId = Id.parse(form.get("sectionId"));
  const file = fileFrom(form);
  if (!file) throw new UserError("Choose a file.");
  await setGate(sectionId, { name: file.name, bytes: Buffer.from(await file.arrayBuffer()) });
  await audit(admin, { action: "section.gate_set", targetType: "section", targetId: sectionId, after: { file: file.name } });
  revalidateSections(sectionId);
  return { ok: true, message: "Gate saved." };
});

export const removeGate = adminAction(z.object({ sectionId: Id }), async ({ sectionId }, admin) => {
  await setGate(sectionId, null);
  await audit(admin, { action: "section.gate_remove", targetType: "section", targetId: sectionId });
  revalidateSections(sectionId);
  return { ok: true, message: "Gate removed." };
});
