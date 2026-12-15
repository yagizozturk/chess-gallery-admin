import { Chess } from "chess.js";

/**
 * A puzzle's move sequence as the game stores it (move_sequences):
 *   start_fen   position BEFORE setup_move
 *   setup_move  the opponent's move the app plays automatically (UCI), or null
 *   moves       space-separated UCI: the player's first move, then alternating with the opponent's replies
 * The player must find ceil(moves / 2) moves (private.player_move_count).
 */
export const UCI = /^[a-h][1-8][a-h][1-8][qrbn]?$/;

export type Ply = {
  uci: string;
  san: string;
  /** "setup": the opponent's automatic move, "player": a move to find, "reply": the opponent's answer. */
  role: "setup" | "player" | "reply";
  fenAfter: string;
  from: string;
  to: string;
};

export type ParsedSequence =
  | { ok: true; startFen: string; plies: Ply[]; playerColor: "w" | "b"; playerMoves: number }
  | { ok: false; error: string };

export function splitMoves(moves: string): string[] {
  return moves.trim().split(/\s+/).filter(Boolean);
}

export function parseSequence(startFen: string, setupMove: string | null | undefined, moves: string): ParsedSequence {
  let game: Chess;
  try {
    game = new Chess(startFen.trim());
  } catch (e) {
    return { ok: false, error: `Geçersiz FEN: ${e instanceof Error ? e.message : String(e)}` };
  }
  const list = splitMoves(moves);
  if (!list.length) return { ok: false, error: "En az bir çözüm hamlesi gerekli." };
  const setup = setupMove?.trim() || null;
  const all = [...(setup ? [{ uci: setup, role: "setup" as const }] : []), ...list.map((uci, i) => ({ uci, role: i % 2 === 0 ? ("player" as const) : ("reply" as const) }))];

  const plies: Ply[] = [];
  let playerColor: "w" | "b" = game.turn();
  for (const { uci, role } of all) {
    if (!UCI.test(uci)) return { ok: false, error: `UCI değil: ${uci}` };
    if (role === "player" && plies.filter((p) => p.role === "player").length === 0) playerColor = game.turn();
    try {
      const move = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      plies.push({ uci, san: move.san, role, fenAfter: game.fen(), from: move.from, to: move.to });
    } catch {
      return { ok: false, error: `Kuralsız hamle: ${uci} (${role === "setup" ? "kurulum hamlesi" : `${plies.length + 1}. yarım hamle`})` };
    }
  }
  return { ok: true, startFen: startFen.trim(), plies, playerColor, playerMoves: Math.ceil(list.length / 2) };
}
