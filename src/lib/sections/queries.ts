import "server-only";

import { getFeatures } from "@/lib/features";
import { fetchAll } from "@/lib/fetch-all";
import { adminDb, adminDbUntyped } from "@/lib/supabase/admin";
import { SECTION_PALETTES, type PaletteName } from "@/types/proposals";

export type SectionListItem = {
  id: string;
  order_index: number;
  grid_rows: number;
  grid_cols: number;
  is_active: boolean;
  tile_version: number;
  final_bonus: number;
  painting_id: string;
  title: string;
  artist: string;
  answers: number;
  titles: string[];
  /** section_names: the English name, else the first one. */
  name: string | null;
  palette: PaletteName | null;
  /** The palette the app uses today: place among active sections, in turn. */
  effectivePalette: PaletteName | null;
  players: number;
};

/** Pinned palette, else the one of its place among the active sections (null for inactive). */
export function effectivePalette(
  sections: { id: string; is_active: boolean; order_index: number }[],
  id: string,
  pinned: PaletteName | null,
): PaletteName | null {
  if (pinned) return pinned;
  const active = sections.filter((s) => s.is_active).sort((a, b) => a.order_index - b.order_index);
  const index = active.findIndex((s) => s.id === id);
  return index < 0 ? null : SECTION_PALETTES[index % SECTION_PALETTES.length]!.name;
}

export async function listSections(): Promise<SectionListItem[]> {
  const db = adminDb();
  const { data, error } = await db
    .from("sections")
    .select(
      "id, order_index, grid_rows, grid_cols, is_active, tile_version, final_bonus, painting_id, paintings(title, artist, painting_answers(count), painting_titles(locale)), section_names(locale, name)",
    )
    .order("order_index");
  if (error) throw error;

  const palettes = new Map<string, PaletteName | null>();
  if ((await getFeatures()).palette) {
    const { data: rows, error: paletteError } = await adminDbUntyped().from("sections").select("id, palette");
    if (paletteError) throw paletteError;
    for (const r of (rows ?? []) as { id: string; palette: PaletteName | null }[]) palettes.set(r.id, r.palette);
  }

  const states = await fetchAll<{ section_id: string }>((a, b) =>
    db.from("player_section_state").select("section_id").order("user_id").order("section_id").range(a, b),
  );
  const players = new Map<string, number>();
  for (const s of states) players.set(s.section_id, (players.get(s.section_id) ?? 0) + 1);

  const sections = data ?? [];
  return sections.map((s) => {
    const painting = s.paintings as unknown as {
      title: string;
      artist: string;
      painting_answers: { count: number }[];
      painting_titles: { locale: string }[];
    } | null;
    const names = (s.section_names ?? []) as { locale: string; name: string }[];
    const pinned = palettes.get(s.id) ?? null;
    return {
      id: s.id,
      order_index: s.order_index,
      grid_rows: s.grid_rows,
      grid_cols: s.grid_cols,
      is_active: s.is_active,
      tile_version: s.tile_version,
      final_bonus: s.final_bonus,
      painting_id: s.painting_id,
      title: painting?.title ?? "—",
      artist: painting?.artist ?? "—",
      answers: painting?.painting_answers?.[0]?.count ?? 0,
      titles: (painting?.painting_titles ?? []).map((t) => t.locale).sort(),
      name: (names.find((n) => n.locale === "en") ?? names[0])?.name ?? null,
      palette: pinned,
      effectivePalette: effectivePalette(sections, s.id, pinned),
      players: players.get(s.id) ?? 0,
    };
  });
}

export type PlayerData = { states: number; guesses: number; progress: number; attempts: number };

/** Player rows that tie a section down (they reference its chapters or the section with ON DELETE RESTRICT, or hold tile orders). */
export async function sectionPlayerData(sectionId: string): Promise<PlayerData> {
  const db = adminDb();
  const { data: chapters, error } = await db.from("chapters").select("id").eq("section_id", sectionId);
  if (error) throw error;
  const ids = (chapters ?? []).map((c) => c.id);
  const count = async (q: PromiseLike<{ count: number | null; error: unknown }>) => {
    const { count: n, error: e } = await q;
    if (e) throw e;
    return n ?? 0;
  };
  const none = Promise.resolve(0);
  const [states, guesses, progress, attempts] = await Promise.all([
    count(db.from("player_section_state").select("user_id", { count: "exact", head: true }).eq("section_id", sectionId)),
    count(db.from("guess_attempts").select("id", { count: "exact", head: true }).eq("section_id", sectionId)),
    ids.length ? count(db.from("player_progress").select("user_id", { count: "exact", head: true }).in("chapter_id", ids)) : none,
    ids.length ? count(db.from("puzzle_attempts").select("id", { count: "exact", head: true }).in("chapter_id", ids)) : none,
  ]);
  return { states, guesses, progress, attempts };
}

export function hasPlayerData(d: PlayerData): boolean {
  return d.states + d.guesses + d.progress + d.attempts > 0;
}

export async function getSection(id: string) {
  const db = adminDb();
  const { data: section, error } = await db.from("sections").select("*, paintings(*)").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!section) return null;
  const painting = section.paintings as unknown as {
    id: string;
    title: string;
    artist: string;
    year: string | null;
    museum: string | null;
    license: string;
    source_url: string | null;
    storage_path: string;
    width: number;
    height: number;
  };

  const [titles, descriptions, names, answers, decorations, gate, chapters, all, playerData] = await Promise.all([
    db.from("painting_titles").select("*").eq("painting_id", painting.id).order("locale"),
    db.from("painting_descriptions").select("locale, description").eq("painting_id", painting.id).order("locale"),
    db.from("section_names").select("locale, name").eq("section_id", id).order("locale"),
    db.from("painting_answers").select("*").eq("painting_id", painting.id).order("locale").order("answer"),
    db.from("section_decorations").select("*").eq("section_id", id).order("bend"),
    db.from("section_gates").select("*").eq("section_id", id).maybeSingle(),
    db.from("chapters").select("id, order_index, type, is_final").eq("section_id", id).order("order_index"),
    db.from("sections").select("id, is_active, order_index"),
    sectionPlayerData(id),
  ]);
  for (const r of [titles, descriptions, names, answers, decorations, gate, chapters, all]) if (r.error) throw r.error;

  let palette: PaletteName | null = null;
  if ((await getFeatures()).palette) {
    const { data: row } = await adminDbUntyped().from("sections").select("palette").eq("id", id).maybeSingle();
    palette = ((row as { palette: PaletteName | null } | null)?.palette ?? null) as PaletteName | null;
  }

  return {
    section: { ...section, paintings: undefined },
    painting,
    titles: titles.data ?? [],
    descriptions: descriptions.data ?? [],
    names: names.data ?? [],
    answers: answers.data ?? [],
    decorations: decorations.data ?? [],
    gate: gate.data ?? null,
    chapters: chapters.data ?? [],
    palette,
    effectivePalette: effectivePalette(all.data ?? [], id, palette),
    playerData,
  };
}
export type SectionDetail = NonNullable<Awaited<ReturnType<typeof getSection>>>;
