"use client";

import { Chess } from "chess.js";

import { cn } from "@/lib/utils";

const GLYPHS: Record<string, string> = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };
const FILES = "abcdefgh";

/** A plain board for previews: Unicode pieces, last move highlighted, either side at the bottom. */
export function ChessBoard({
  fen,
  orientation = "w",
  highlight,
  className,
}: {
  fen: string;
  orientation?: "w" | "b";
  highlight?: { from: string; to: string } | null;
  className?: string;
}) {
  let board: ReturnType<Chess["board"]>;
  try {
    board = new Chess(fen).board();
  } catch {
    return <div className={cn("flex aspect-square items-center justify-center rounded-md border text-sm text-destructive", className)}>Geçersiz FEN</div>;
  }
  const ranks = orientation === "w" ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
  const files = orientation === "w" ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];

  return (
    <div className={cn("grid aspect-square grid-cols-8 overflow-hidden rounded-md border select-none", className)} role="img" aria-label={`Tahta: ${fen}`}>
      {ranks.map((r) =>
        files.map((f) => {
          const square = `${FILES[f]}${8 - r}`;
          const piece = board[r]![f];
          const dark = (r + f) % 2 === 1;
          const lit = highlight && (highlight.from === square || highlight.to === square);
          return (
            <div
              key={square}
              className={cn(
                "relative flex items-center justify-center",
                dark ? "bg-[#b58863]" : "bg-[#f0d9b5]",
                lit && (dark ? "bg-[#aaa23a]" : "bg-[#cdd26a]"),
              )}
            >
              {piece && (
                <span
                  className={cn(
                    "text-[min(7vw,2.6rem)] leading-none",
                    piece.color === "w" ? "text-white [text-shadow:0_0_2px_#000,0_0_1px_#000]" : "text-black",
                  )}
                >
                  {GLYPHS[piece.type]}
                </span>
              )}
              {f === files[0] && <span className="absolute top-0.5 left-0.5 text-[9px] font-medium opacity-60">{8 - r}</span>}
              {r === ranks[7] && <span className="absolute right-0.5 bottom-0 text-[9px] font-medium opacity-60">{FILES[f]}</span>}
            </div>
          );
        }),
      )}
    </div>
  );
}
