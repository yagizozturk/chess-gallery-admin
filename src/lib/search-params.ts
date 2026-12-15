/** Reading list parameters from a page's searchParams. */
export type RawSearchParams = Record<string, string | string[] | undefined>;

export function str(params: RawSearchParams, name: string): string | undefined {
  const v = params[name];
  const s = Array.isArray(v) ? v[0] : v;
  return s && s.trim() !== "" ? s.trim() : undefined;
}

export function int(params: RawSearchParams, name: string): number | undefined {
  const s = str(params, name);
  if (s === undefined) return undefined;
  const n = Number(s);
  return Number.isFinite(n) ? Math.trunc(n) : undefined;
}

/** ?page= is 1-based in the URL, 0-based in code. */
export function pageOf(params: RawSearchParams): number {
  return Math.max(0, (int(params, "page") ?? 1) - 1);
}

/** ?sort=col or -col, only for allowed columns. */
export function sortOf<T extends string>(params: RawSearchParams, allowed: readonly T[], fallback: string): { column: T; ascending: boolean; raw: string } {
  const raw = str(params, "sort") ?? fallback;
  const column = raw.replace(/^-/, "") as T;
  if (!allowed.includes(column)) {
    const fb = fallback.replace(/^-/, "") as T;
    return { column: fb, ascending: !fallback.startsWith("-"), raw: fallback };
  }
  return { column, ascending: !raw.startsWith("-"), raw };
}
