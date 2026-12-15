// Port of chess-gallery/scripts/lichess/themes.ts (same map, same weights), reading the map as a JSON import.
import themeMapJson from "@/lib/lichess/lichess-theme-map.json";

type ThemeMapEntry = { slug: string; name: string; category: string };

type LichessThemeMap = {
  ignoredForContentThemes: string[];
  metadataTags: Record<string, unknown>;
  themeMap: Record<string, ThemeMapEntry>;
  weightRules: {
    defaultByOrder: number[];
    phaseWeightCap: number;
    genericMateWeightCap: number;
    specificMatePatternWeightBonus: number;
  };
  defaultUnknownCategory?: string;
};

export type ResolvedTheme = { slug: string; title: string; category: string; weight: number };

const themeMap = themeMapJson as unknown as LichessThemeMap;

const OPENING_WEIGHTS_BY_ORDER = [10, 8, 7, 6, 5];

function splitTags(raw: string): string[] {
  return raw.trim().split(/\s+/).filter(Boolean);
}

function clampWeight(weight: number): number {
  return Math.min(10, Math.max(1, Math.round(weight)));
}

function lichessTagToSlug(tag: string): string {
  return tag
    .trim()
    .replace(/([a-z])([A-Z])/g, "$1_$2")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .toLowerCase()
    .replace(/^_+|_+$/g, "");
}

function lichessOpeningTagToSlug(tag: string): string {
  return tag
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .toLowerCase()
    .replace(/^-+|-+$/g, "");
}

function slugToTitle(slug: string): string {
  return slug
    .split(/[-_]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function applyWeightCaps(slug: string, category: string, weight: number): number {
  const rules = themeMap.weightRules;
  let result = weight;
  if (category === "phase") result = Math.min(result, rules.phaseWeightCap);
  if (slug === "checkmate") {
    result = Math.min(result, rules.genericMateWeightCap);
  } else if (category === "mate_patterns") {
    result = Math.min(10, result + rules.specificMatePatternWeightBonus);
  }
  return clampWeight(result);
}

/** Lichess `Themes` and `OpeningTags` columns → content themes with a 1–10 weight; unknown tags are kept as tactics. */
export function resolveThemes(themesRaw: string, openingTagsRaw: string): { themes: ResolvedTheme[]; unknownTags: string[] } {
  const ignored = new Set(themeMap.ignoredForContentThemes);
  const unknownTags: string[] = [];
  const bySlug = new Map<string, ResolvedTheme>();

  const educational = splitTags(themesRaw).filter((tag) => !ignored.has(tag) && !(tag in themeMap.metadataTags));
  educational.forEach((tag, index) => {
    const mapped = themeMap.themeMap[tag];
    if (!mapped) unknownTags.push(tag);
    const slug = mapped?.slug ?? lichessTagToSlug(tag);
    const category = mapped?.category ?? themeMap.defaultUnknownCategory ?? "tactics";
    const byOrder = themeMap.weightRules.defaultByOrder;
    const weight = byOrder[index] ?? byOrder.at(-1) ?? 1;
    if (!slug || bySlug.has(slug)) return;
    bySlug.set(slug, { slug, title: mapped?.name ?? slugToTitle(slug), category, weight: applyWeightCaps(slug, category, weight) });
  });

  splitTags(openingTagsRaw).forEach((tag, index) => {
    const slug = lichessOpeningTagToSlug(tag);
    if (!slug || bySlug.has(slug)) return;
    bySlug.set(slug, { slug, title: slugToTitle(slug), category: "opening", weight: clampWeight(OPENING_WEIGHTS_BY_ORDER[index] ?? 1) });
  });

  return { themes: [...bySlug.values()], unknownTags };
}
