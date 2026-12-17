import "server-only";

import { createHash } from "node:crypto";

import { UserError } from "@/lib/action";
import { checkLottie, DECORATIONS_BUCKET, decorationUrl, extOf, MAX_BYTES, TYPES } from "@/lib/sections/decorations";
import { adminDb } from "@/lib/supabase/admin";

/**
 * Map figures (map_figures): a port of chess-gallery/scripts/sync-figures.ts for uploaded files.
 * A file fig-{name}.{ext} goes to the public decorations bucket at figures/{name}-{hash}.{ext}.
 */
export type Figure = {
  path: string;
  kind: "lottie" | "image";
  created_at: string;
  url: string;
  /** The name to save it under in chess-gallery's assets/map, so figure:sync keeps it. */
  fileName: string;
};

/** figures/easel-knight-44cec37db4.png → fig-easel-knight.png */
function assetName(path: string): string {
  const ext = extOf(path);
  const base = path.slice("figures/".length, path.length - ext.length).replace(/-[0-9a-f]{10}$/, "");
  return `fig-${base}${ext}`;
}

/** As in sync-figures.ts: the file name without "fig-", lower case, other characters → "-". */
export function figureName(fileName: string): string {
  const ext = extOf(fileName);
  const base = fileName.slice(0, fileName.length - ext.length);
  const name = base
    .replace(/^fig-/i, "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!name) throw new UserError(`"${fileName}": the file name has no letters or digits.`);
  return name;
}

export async function listFigures(): Promise<Figure[]> {
  const { data, error } = await adminDb().from("map_figures").select("*").order("storage_path");
  if (error) throw error;
  return (data ?? []).map((f) => ({
    path: f.storage_path,
    kind: f.kind,
    created_at: f.created_at,
    url: decorationUrl(f.storage_path),
    fileName: assetName(f.storage_path),
  }));
}

/** Uploads one figure; returns its path, or null if the same file is already on the map. */
export async function addFigure(file: { name: string; bytes: Buffer }): Promise<string | null> {
  const ext = extOf(file.name);
  const type = TYPES[ext];
  if (!type) throw new UserError(`"${file.name}": a figure must be ${Object.keys(TYPES).join(", ")}.`);
  if (file.bytes.byteLength > MAX_BYTES) throw new UserError(`"${file.name}" is larger than 2 MB.`);
  if (type.kind === "lottie") checkLottie(file.bytes);
  const hash = createHash("sha256").update(file.bytes).digest("hex").slice(0, 10);
  const path = `figures/${figureName(file.name)}-${hash}${ext}`;

  const db = adminDb();
  const { data: existing, error } = await db.from("map_figures").select("storage_path").eq("storage_path", path).maybeSingle();
  if (error) throw error;
  if (existing) return null;

  const { error: uploadError } = await db.storage
    .from(DECORATIONS_BUCKET)
    .upload(path, file.bytes, { contentType: type.mime, cacheControl: "31536000", upsert: true });
  if (uploadError) throw uploadError;
  const { error: insertError } = await db.from("map_figures").insert({ storage_path: path, kind: type.kind });
  if (insertError) throw insertError;
  return path;
}

/** Takes a figure off the map and removes its file. */
export async function removeFigure(path: string): Promise<{ kind: string } | null> {
  const db = adminDb();
  const { data: row, error } = await db.from("map_figures").select("kind").eq("storage_path", path).maybeSingle();
  if (error) throw error;
  if (!row) return null;
  const { error: deleteError } = await db.from("map_figures").delete().eq("storage_path", path);
  if (deleteError) throw deleteError;
  const { error: removeError } = await db.storage.from(DECORATIONS_BUCKET).remove([path]);
  if (removeError) console.error(`could not remove ${path}: ${removeError.message}`);
  return row;
}
