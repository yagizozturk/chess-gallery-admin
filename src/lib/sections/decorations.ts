import "server-only";

import { createHash } from "node:crypto";

import sharp from "sharp";

import { UserError } from "@/lib/action";
import { adminDb } from "@/lib/supabase/admin";

/**
 * Ports of chess-gallery/scripts/set-decoration.ts and scripts/lib/gate.ts for uploaded files.
 * Files go to the public decorations bucket at a content-hashed path (devices cache by path); the older
 * file is removed afterwards.
 */
export const DECORATIONS_BUCKET = "decorations";
export const MAX_BYTES = 2 * 1024 * 1024;
const GATE_WIDTH = 1290;
export const TYPES: Record<string, { kind: "lottie" | "image"; mime: string }> = {
  ".json": { kind: "lottie", mime: "application/json" },
  ".png": { kind: "image", mime: "image/png" },
  ".webp": { kind: "image", mime: "image/webp" },
  ".gif": { kind: "image", mime: "image/gif" },
};

/** As bendLengths in the app's src/features/map/map-rows.ts: 3×3 → 4 bends, 4×4 → 7. */
export function bendCount(steps: number): number {
  return Math.max(1, Math.floor((steps - 1) / 2));
}

export function extOf(name: string): string {
  const i = name.lastIndexOf(".");
  return i >= 0 ? name.slice(i).toLowerCase() : "";
}

export function checkLottie(bytes: Buffer): { w: number; h: number } {
  let json: Record<string, unknown>;
  try {
    json = JSON.parse(bytes.toString("utf8")) as Record<string, unknown>;
  } catch {
    throw new UserError("Could not read the JSON file.");
  }
  if (!("v" in json) || !Array.isArray(json.layers)) throw new UserError("The file is not a Lottie animation.");
  return { w: Number(json.w), h: Number(json.h) };
}

export function decorationUrl(path: string): string {
  return adminDb().storage.from(DECORATIONS_BUCKET).getPublicUrl(path).data.publicUrl;
}

export async function setDecoration(sectionId: string, bend: number, file: { name: string; bytes: Buffer } | null): Promise<void> {
  const db = adminDb();
  const { data: section, error } = await db.from("sections").select("grid_rows, grid_cols").eq("id", sectionId).maybeSingle();
  if (error) throw error;
  if (!section) throw new UserError("Section not found.");
  const bends = bendCount(section.grid_rows * section.grid_cols);
  if (!Number.isInteger(bend) || bend < 0 || bend >= bends) throw new UserError(`This section's bends are 0–${bends - 1}.`);

  const { data: old, error: oldError } = await db
    .from("section_decorations")
    .select("storage_path")
    .eq("section_id", sectionId)
    .eq("bend", bend)
    .maybeSingle();
  if (oldError) throw oldError;

  let path: string | null = null;
  if (file) {
    const ext = extOf(file.name);
    const type = TYPES[ext];
    if (!type) throw new UserError(`The file must be ${Object.keys(TYPES).join(", ")}.`);
    if (file.bytes.byteLength > MAX_BYTES) throw new UserError("The file is larger than 2 MB.");
    if (type.kind === "lottie") checkLottie(file.bytes);
    const hash = createHash("sha256").update(file.bytes).digest("hex").slice(0, 10);
    path = `${sectionId}/${bend}-${hash}${ext}`;
    const { error: uploadError } = await db.storage
      .from(DECORATIONS_BUCKET)
      .upload(path, file.bytes, { contentType: type.mime, cacheControl: "31536000", upsert: true });
    if (uploadError) throw uploadError;
    const { error: upsertError } = await db
      .from("section_decorations")
      .upsert({ section_id: sectionId, bend, kind: type.kind, storage_path: path });
    if (upsertError) throw upsertError;
  } else {
    const { error: deleteError } = await db.from("section_decorations").delete().eq("section_id", sectionId).eq("bend", bend);
    if (deleteError) throw deleteError;
  }

  if (old && old.storage_path !== path) await db.storage.from(DECORATIONS_BUCKET).remove([old.storage_path]);
}

export async function setGate(sectionId: string, file: { name: string; bytes: Buffer } | null): Promise<void> {
  const db = adminDb();
  const { data: old, error: oldError } = await db
    .from("section_gates")
    .select("storage_path")
    .eq("section_id", sectionId)
    .maybeSingle();
  if (oldError) throw oldError;

  let path: string | null = null;
  if (file) {
    let ext = extOf(file.name);
    let bytes = file.bytes;
    if (ext === ".svg") {
      bytes = await sharp(bytes, { density: 300 }).resize({ width: GATE_WIDTH }).png().toBuffer();
      ext = ".png";
    }
    const type = TYPES[ext];
    if (!type) throw new UserError(`The gate must be .svg, ${Object.keys(TYPES).join(", ")}.`);
    if (bytes.byteLength > MAX_BYTES) throw new UserError("The file is larger than 2 MB.");

    let width: number | undefined;
    let height: number | undefined;
    if (type.kind === "lottie") ({ w: width, h: height } = checkLottie(bytes));
    else ({ width, height } = await sharp(bytes).metadata());
    if (!width || !height) throw new UserError("Could not read the image size.");
    const aspect = Math.round((height / width) * 10000) / 10000;
    if (aspect > 4) throw new UserError("The image cannot be more than 4 times taller than it is wide.");

    const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 10);
    path = `${sectionId}/gate-${hash}${ext}`;
    const { error: uploadError } = await db.storage
      .from(DECORATIONS_BUCKET)
      .upload(path, bytes, { contentType: type.mime, cacheControl: "31536000", upsert: true });
    if (uploadError) throw uploadError;
    const { error: upsertError } = await db
      .from("section_gates")
      .upsert({ section_id: sectionId, kind: type.kind, storage_path: path, aspect });
    if (upsertError) throw upsertError;
  } else {
    const { error: deleteError } = await db.from("section_gates").delete().eq("section_id", sectionId);
    if (deleteError) throw deleteError;
  }

  if (old && old.storage_path !== path) await db.storage.from(DECORATIONS_BUCKET).remove([old.storage_path]);
}

/** Every file of the section in the decorations bucket (for deleting the section). */
export async function listDecorationFiles(sectionId: string): Promise<string[]> {
  const { data, error } = await adminDb().storage.from(DECORATIONS_BUCKET).list(sectionId, { limit: 1000 });
  if (error) throw error;
  return (data ?? []).filter((f) => f.id !== null).map((f) => `${sectionId}/${f.name}`);
}
