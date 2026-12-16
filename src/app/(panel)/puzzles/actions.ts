"use server";

import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { z } from "zod";

import { ImportOptionsSchema, PuzzleForm, type PuzzleFormValues } from "@/app/(panel)/puzzles/schemas";
import { adminAction, must, UserError } from "@/lib/action";
import { audit } from "@/lib/audit";
import { importPuzzles, summarize, type ImportSummary } from "@/lib/lichess/import";
import { getPuzzle, puzzleUsage } from "@/lib/puzzles/queries";
import { adminDb } from "@/lib/supabase/admin";

const Id = z.uuid();
const MAX_CSV_BYTES = 50 * 1024 * 1024;

function revalidatePuzzles(id?: string) {
  revalidatePath("/puzzles");
  revalidatePath("/themes");
  if (id) revalidatePath(`/puzzles/${id}`);
}

async function replaceThemes(puzzleId: string, themes: PuzzleFormValues["themes"]) {
  const db = adminDb();
  must(await db.from("puzzle_themes").delete().eq("puzzle_id", puzzleId));
  if (themes.length) must(await db.from("puzzle_themes").insert(themes.map((t) => ({ puzzle_id: puzzleId, theme_id: t.theme_id, weight: t.weight }))));
}

/** A hand-made puzzle: source 'manual'. Returns the new id. */
export const createPuzzle = adminAction(PuzzleForm, async (input, admin) => {
  const db = adminDb();
  const sequenceId = randomUUID();
  const puzzleId = randomUUID();
  must(await db.from("move_sequences").insert({ id: sequenceId, start_fen: input.start_fen, setup_move: input.setup_move, moves: input.moves }));
  const { error } = await db.from("puzzles").insert({
    id: puzzleId,
    move_sequence_id: sequenceId,
    type: input.type,
    rating: input.rating,
    rating_deviation: input.rating_deviation,
    popularity: input.popularity,
    source: "manual",
    source_id: input.source_id,
    is_active: input.is_active,
  });
  if (error) {
    await db.from("move_sequences").delete().eq("id", sequenceId);
    throw error;
  }
  await replaceThemes(puzzleId, input.themes);
  await audit(admin, { action: "puzzle.create", targetType: "puzzle", targetId: puzzleId, after: input });
  revalidatePuzzles();
  return { ok: true, data: puzzleId, message: "Puzzle added" };
});

export const updatePuzzle = adminAction(PuzzleForm.and(z.object({ id: Id })), async (input, admin) => {
  const before = await getPuzzle(input.id);
  if (!before) throw new UserError("Puzzle not found.");
  const db = adminDb();
  const movesChanged =
    before.sequence.start_fen !== input.start_fen || before.sequence.setup_move !== input.setup_move || before.sequence.moves !== input.moves;
  if (movesChanged) {
    must(
      await db
        .from("move_sequences")
        .update({ start_fen: input.start_fen, setup_move: input.setup_move, moves: input.moves })
        .eq("id", before.puzzle.move_sequence_id),
    );
  }
  must(
    await db
      .from("puzzles")
      .update({
        type: input.type,
        rating: input.rating,
        rating_deviation: input.rating_deviation,
        popularity: input.popularity,
        // The source id of an imported puzzle is what makes re-imports skip it; only hand-made ones can change it.
        ...(before.puzzle.source === "manual" ? { source_id: input.source_id } : {}),
        is_active: input.is_active,
      })
      .eq("id", input.id),
  );
  await replaceThemes(input.id, input.themes);
  await audit(admin, {
    action: movesChanged && before.usage.attempts > 0 ? "puzzle.update_played_moves" : "puzzle.update",
    targetType: "puzzle",
    targetId: input.id,
    before: { ...before.puzzle, sequence: before.sequence, themes: before.themes.map((t) => ({ theme_id: t.theme_id, weight: t.weight })) },
    after: input,
  });
  revalidatePuzzles(input.id);
  return { ok: true, message: movesChanged && before.usage.attempts > 0 ? "Saved (moves of a played puzzle changed; recorded in the audit log)" : "Saved" };
});

export const setPuzzleActive = adminAction(z.object({ id: Id, active: z.boolean() }), async ({ id, active }, admin) => {
  must(await adminDb().from("puzzles").update({ is_active: active }).eq("id", id));
  await audit(admin, { action: active ? "puzzle.activate" : "puzzle.deactivate", targetType: "puzzle", targetId: id });
  revalidatePuzzles(id);
  return { ok: true, message: active ? "Activated" : "Deactivated" };
});

/** Only a puzzle nobody has played can be deleted (attempts and progress refer to it); otherwise deactivate it. */
export const deletePuzzle = adminAction(z.object({ id: Id, reason: z.string().trim().min(3, "Reason is required").max(500) }), async ({ id, reason }, admin) => {
  const detail = await getPuzzle(id);
  if (!detail) throw new UserError("Puzzle not found.");
  const usage = await puzzleUsage(id);
  if (usage.attempts > 0 || usage.progress > 0) {
    throw new UserError(`This puzzle has been played (${usage.attempts} attempts, ${usage.progress} progress records). It can't be deleted; deactivate it instead.`);
  }
  const db = adminDb();
  must(await db.from("puzzles").delete().eq("id", id));
  must(await db.from("move_sequences").delete().eq("id", detail.puzzle.move_sequence_id));
  await audit(admin, {
    action: "puzzle.delete",
    targetType: "puzzle",
    targetId: id,
    reason,
    before: { ...detail.puzzle, sequence: detail.sequence, themes: detail.themes.map((t) => ({ slug: t.slug, weight: t.weight })) },
  });
  revalidatePuzzles();
  return { ok: true, message: "Puzzle deleted" };
});

/** Bulk activate / deactivate the puzzles selected in the list. */
export const setPuzzlesActive = adminAction(z.object({ ids: z.array(Id).min(1).max(500), active: z.boolean() }), async ({ ids, active }, admin) => {
  must(await adminDb().from("puzzles").update({ is_active: active }).in("id", ids));
  await audit(admin, { action: active ? "puzzle.bulk_activate" : "puzzle.bulk_deactivate", targetType: "puzzle", after: { ids } });
  revalidatePuzzles();
  return { ok: true, message: `${ids.length} puzzles ${active ? "activated" : "deactivated"}` };
});

// -----------------------------------------------------------------------------
// Lichess CSV import: the browser sends the file for the preview, then again to import.
// -----------------------------------------------------------------------------
const ImportForm = z.instanceof(FormData);

async function readImport(form: FormData) {
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) throw new UserError("Choose a CSV file.");
  if (file.size > MAX_CSV_BYTES) throw new UserError("File is larger than 50 MB. Cut a chunk from the Lichess file and upload that (e.g. head -n 200000).");
  if (/\.zst$/i.test(file.name)) throw new UserError("Compressed .zst files can't be read; decompress first: zstd -d lichess_db_puzzle.csv.zst");
  const parsed = ImportOptionsSchema.safeParse(Object.fromEntries([...form.entries()].filter(([k]) => k !== "file")));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new UserError(issue ? `${issue.path.join(".")}: ${issue.message}` : "Invalid option");
  }
  return { text: await file.text(), options: parsed.data, name: file.name, size: file.size };
}

export const previewImport = adminAction(ImportForm, async (form) => {
  const { text, options } = await readImport(form);
  const summary = await summarize(text, options);
  return { ok: true, data: summary, message: `${summary.selected} puzzles selected, ${summary.toInsert} new` };
});

export const runImport = adminAction(ImportForm, async (form, admin) => {
  const { text, options, name, size } = await readImport(form);
  const result = await importPuzzles(text, options);
  await audit(admin, {
    action: "puzzle.import",
    targetType: "puzzle",
    after: {
      file: name,
      size,
      options: { ...options, ids: options.ids.length ? options.ids.slice(0, 100) : undefined, idCount: options.ids.length },
      inserted: result.inserted,
      skippedExisting: result.summary.existing,
      themesAdded: result.themesAdded,
    },
  });
  revalidatePuzzles();
  return {
    ok: true,
    data: result.summary satisfies ImportSummary,
    message: `${result.inserted} puzzles added${result.summary.existing ? `, ${result.summary.existing} already existed` : ""}${result.themesAdded ? `, ${result.themesAdded} new themes` : ""}`,
  };
});
