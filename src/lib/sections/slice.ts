import "server-only";

import sharp from "sharp";

import { isLocalSupabase, publicEnv } from "@/lib/env";
import { adminDb } from "@/lib/supabase/admin";

/**
 * Port of chess-gallery/scripts/lib/slice.ts (the existing tile cutting flow), taking the image as bytes:
 * resize (long side maxSide, never enlarged), cut into the section's grid row-major (tile 0 = top left),
 * upload tiles/{section}/v{n}/{i}.webp and full.webp with n = tile_version + 1, then set the section's
 * tile_version and the painting's width/height/storage_path, and remove older versions.
 * Like `npm run slice:painting -- --target remote`, a remote project also gets configure_storage_signing.
 */
export const TILES_BUCKET = "tiles";

export type SliceResult = { rows: number; cols: number; width: number; height: number; version: number; stale: number };

export async function slicePainting(
  sectionId: string,
  image: Buffer,
  { maxSide = 1600, quality = 85 }: { maxSide?: number; quality?: number } = {},
): Promise<SliceResult> {
  const db = adminDb();
  const { data: section, error: sectionError } = await db
    .from("sections")
    .select("id, painting_id, grid_rows, grid_cols, tile_version")
    .eq("id", sectionId)
    .maybeSingle();
  if (sectionError) throw sectionError;
  if (!section) throw new Error(`Section ${sectionId} not found`);

  const rows = section.grid_rows;
  const cols = section.grid_cols;
  const version = section.tile_version + 1;
  const prefix = `${sectionId}/v${version}`;

  const { data: resized, info } = await sharp(image)
    .rotate()
    .resize({ width: maxSide, height: maxSide, fit: "inside", withoutEnlargement: true })
    .toBuffer({ resolveWithObject: true });
  const width = info.width;
  const height = info.height;

  const uploads: { path: string; body: Buffer }[] = [
    { path: `${prefix}/full.webp`, body: await sharp(resized).webp({ quality }).toBuffer() },
  ];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const left = Math.round((c * width) / cols);
      const top = Math.round((r * height) / rows);
      const right = Math.round(((c + 1) * width) / cols);
      const bottom = Math.round(((r + 1) * height) / rows);
      const body = await sharp(resized).extract({ left, top, width: right - left, height: bottom - top }).webp({ quality }).toBuffer();
      uploads.push({ path: `${prefix}/${r * cols + c}.webp`, body });
    }
  }

  const storage = db.storage.from(TILES_BUCKET);
  for (const upload of uploads) {
    const { error } = await storage.upload(upload.path, upload.body, { contentType: "image/webp", upsert: true });
    if (error) throw new Error(`Could not upload ${TILES_BUCKET}/${upload.path}: ${error.message}`);
  }

  // Switch to the new version only once every file is uploaded.
  const { error: updateError } = await db.from("sections").update({ tile_version: version }).eq("id", sectionId);
  if (updateError) throw updateError;
  const { error: paintingError } = await db
    .from("paintings")
    .update({ width, height, storage_path: `${prefix}/full.webp` })
    .eq("id", section.painting_id);
  if (paintingError) throw paintingError;

  const stale = await listSectionFiles(sectionId, `v${version}`);
  if (stale.length > 0) {
    const { error } = await storage.remove(stale);
    if (error) throw new Error(`Could not delete old tiles: ${error.message}`);
  }

  await configureSigningIfRemote();
  return { rows, cols, width, height, version, stale: stale.length };
}

/** Every object under tiles/{sectionId}/ except the folder `keep` (all of them when keep is null). */
export async function listSectionFiles(sectionId: string, keep: string | null): Promise<string[]> {
  const storage = adminDb().storage.from(TILES_BUCKET);
  const { data: entries, error } = await storage.list(sectionId, { limit: 1000 });
  if (error) throw error;
  const files: string[] = [];
  for (const entry of entries ?? []) {
    if (entry.name === keep) continue;
    if (entry.id === null) {
      const { data: inner, error: innerError } = await storage.list(`${sectionId}/${entry.name}`, { limit: 1000 });
      if (innerError) throw innerError;
      files.push(...(inner ?? []).map((f) => `${sectionId}/${entry.name}/${f.name}`));
    } else {
      files.push(`${sectionId}/${entry.name}`);
    }
  }
  return files;
}

/**
 * get_journey signs tile URLs inside the database with secrets in Vault. The local stack gets them from
 * chess-gallery's seed (with an internal URL this call would drop), so only a remote project is configured.
 */
async function configureSigningIfRemote(): Promise<void> {
  const { url } = publicEnv();
  if (isLocalSupabase(url)) return;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const { error } = await adminDb().rpc("configure_storage_signing", {
    p_storage_url: `${url.replace(/\/+$/, "")}/storage/v1`,
    p_service_role_key: key,
  });
  if (error) throw new Error(`Could not configure URL signing: ${error.message}`);
}

/** Signed URLs (1 h) for a section's current tiles and full image. */
export async function sectionTileUrls(
  sectionId: string,
  tileVersion: number,
  tileCount: number,
): Promise<{ full: string | null; tiles: (string | null)[] }> {
  if (tileVersion === 0) return { full: null, tiles: Array.from({ length: tileCount }, () => null) };
  const prefix = `${sectionId}/v${tileVersion}`;
  const paths = [`${prefix}/full.webp`, ...Array.from({ length: tileCount }, (_, i) => `${prefix}/${i}.webp`)];
  const { data, error } = await adminDb().storage.from(TILES_BUCKET).createSignedUrls(paths, 3600);
  if (error) throw error;
  const byPath = new Map((data ?? []).map((d) => [d.path, d.error ? null : d.signedUrl]));
  return { full: byPath.get(paths[0]!) ?? null, tiles: paths.slice(1).map((p) => byPath.get(p) ?? null) };
}

/** Downloads the current full.webp (used to cut again after a grid change). */
export async function downloadFullImage(sectionId: string, tileVersion: number): Promise<Buffer | null> {
  if (tileVersion === 0) return null;
  const { data, error } = await adminDb().storage.from(TILES_BUCKET).download(`${sectionId}/v${tileVersion}/full.webp`);
  if (error || !data) return null;
  return Buffer.from(await data.arrayBuffer());
}
