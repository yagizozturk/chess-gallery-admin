"use client";

import { ChevronLeftIcon, ChevronRightIcon, ChevronsLeftIcon, ChevronsRightIcon } from "lucide-react";
import { useState } from "react";

import { ChessBoard } from "@/components/board/chess-board";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { parseSequence } from "@/lib/chess/sequence";
import { cn } from "@/lib/utils";

const ROLE: Record<string, string> = { setup: "Setup (opponent, automatic)", player: "Player", reply: "Opponent reply" };

/** Steps through start_fen → setup_move → moves, the way the puzzle screen plays it. */
export function SequenceViewer({ startFen, setupMove, moves }: { startFen: string; setupMove: string | null; moves: string }) {
  const parsed = parseSequence(startFen, setupMove, moves);
  const [ply, setPly] = useState(0);
  if (!parsed.ok) return <div className="rounded-md border border-destructive/40 p-4 text-sm text-destructive">{parsed.error}</div>;

  const { plies, playerColor } = parsed;
  const step = Math.min(ply, plies.length);
  const fen = step === 0 ? parsed.startFen : plies[step - 1]!.fenAfter;
  const last = step === 0 ? null : plies[step - 1]!;

  return (
    <div className="flex flex-col gap-3 lg:flex-row">
      <div className="w-full max-w-md">
        <ChessBoard fen={fen} orientation={playerColor} highlight={last} />
        <div className="mt-2 flex items-center justify-between gap-2">
          <div className="flex gap-1">
            <Button size="icon-sm" variant="outline" aria-label="To start" onClick={() => setPly(0)} disabled={step === 0}>
              <ChevronsLeftIcon />
            </Button>
            <Button size="icon-sm" variant="outline" aria-label="Back" onClick={() => setPly(step - 1)} disabled={step === 0}>
              <ChevronLeftIcon />
            </Button>
            <Button size="icon-sm" variant="outline" aria-label="Forward" onClick={() => setPly(step + 1)} disabled={step === plies.length}>
              <ChevronRightIcon />
            </Button>
            <Button size="icon-sm" variant="outline" aria-label="To end" onClick={() => setPly(plies.length)} disabled={step === plies.length}>
              <ChevronsRightIcon />
            </Button>
          </div>
          <span className="text-xs text-muted-foreground">
            {step}/{plies.length} · player {playerColor === "w" ? "white" : "black"}
          </span>
        </div>
      </div>
      <ol className="flex min-w-56 flex-col gap-1 text-sm">
        <li>
          <button type="button" onClick={() => setPly(0)} className={cn("w-full rounded px-2 py-1 text-left hover:bg-muted", step === 0 && "bg-muted font-medium")}>
            Start (start_fen)
          </button>
        </li>
        {plies.map((p, i) => (
          <li key={i}>
            <button
              type="button"
              onClick={() => setPly(i + 1)}
              className={cn("flex w-full items-center justify-between gap-2 rounded px-2 py-1 text-left hover:bg-muted", step === i + 1 && "bg-muted font-medium")}
            >
              <span>
                <span className="font-mono">{p.san}</span> <span className="text-xs text-muted-foreground">{p.uci}</span>
              </span>
              <Badge variant={p.role === "player" ? "default" : "outline"}>{ROLE[p.role]}</Badge>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
