// Port of chess-gallery/scripts/lichess/csv.ts for an uploaded file held in memory (the panel takes a plain .csv).

/** One row of the Lichess puzzle database (https://database.lichess.org/#puzzles). */
export type LichessCsvRow = {
  puzzleId: string;
  fen: string;
  moves: string;
  rating: number;
  ratingDeviation: number;
  popularity: number;
  nbPlays: number;
  themes: string;
  openingTags: string;
};

/** Column order of the Lichess file, used when the file has no header line. */
const LICHESS_COLUMNS = ["PuzzleId", "FEN", "Moves", "Rating", "RatingDeviation", "Popularity", "NbPlays", "Themes", "GameUrl", "OpeningTags"] as const;

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (ch === "," && !inQuotes) {
      fields.push(current);
      current = "";
      continue;
    }
    current += ch;
  }
  fields.push(current);
  return fields;
}

function rowFromFields(fields: Record<string, string>): LichessCsvRow | null {
  const puzzleId = fields.PuzzleId?.trim();
  const fen = fields.FEN?.trim();
  const moves = fields.Moves?.trim();
  const rating = Number(fields.Rating);
  const ratingDeviation = Number(fields.RatingDeviation);
  const popularity = Number(fields.Popularity);
  const nbPlays = Number(fields.NbPlays);
  if (!puzzleId || !fen || !moves) return null;
  if (![rating, ratingDeviation, popularity, nbPlays].every(Number.isFinite)) return null;
  return {
    puzzleId,
    fen,
    moves,
    rating,
    ratingDeviation,
    popularity,
    nbPlays,
    themes: fields.Themes?.trim() ?? "",
    openingTags: fields.OpeningTags?.trim() ?? "",
  };
}

/** Rows of a Lichess puzzle CSV; `unreadable` counts lines that are not a usable row. */
export function* parseLichessCsv(text: string, stats: { lines: number; unreadable: number } = { lines: 0, unreadable: 0 }): Generator<LichessCsvRow> {
  let header: string[] | null = null;
  let first = true;
  let start = 0;
  while (start < text.length) {
    let end = text.indexOf("\n", start);
    if (end === -1) end = text.length;
    let line = text.slice(start, end);
    start = end + 1;
    if (first) line = line.replace(/^﻿/, "");
    line = line.trim();
    if (!line) continue;
    const fields = parseCsvLine(line);
    if (first) {
      first = false;
      if (fields[0] === "PuzzleId") {
        header = fields;
        continue;
      }
    }
    stats.lines++;
    const names: readonly string[] = header ?? LICHESS_COLUMNS;
    const byName: Record<string, string> = {};
    names.forEach((name, i) => {
      byName[name] = fields[i] ?? "";
    });
    const row = rowFromFields(byName);
    if (row) yield row;
    else stats.unreadable++;
  }
}
