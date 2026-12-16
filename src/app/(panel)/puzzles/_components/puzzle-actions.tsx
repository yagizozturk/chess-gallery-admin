"use client";

import { PowerIcon, PowerOffIcon, Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";

import { deletePuzzle, setPuzzleActive } from "@/app/(panel)/puzzles/actions";
import { ConfirmAction } from "@/components/confirm-action";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useAction } from "@/lib/use-action";

export function PuzzleActions({ id, active, played }: { id: string; active: boolean; played: { attempts: number; progress: number } }) {
  const router = useRouter();
  const { run, pending } = useAction();
  const deleteBlocked = played.attempts > 0 || played.progress > 0;

  return (
    <>
      <Button variant="outline" disabled={pending} onClick={() => run(() => setPuzzleActive({ id, active: !active }))}>
        {active ? <PowerOffIcon /> : <PowerIcon />} {active ? "Deactivate" : "Activate"}
      </Button>
      {deleteBlocked ? (
        <Tooltip>
          <TooltipTrigger render={<span tabIndex={0} />}>
            <Button variant="destructive" disabled>
              <Trash2Icon /> Delete
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            Played ({played.attempts} attempts, {played.progress} progress records). Can&apos;t be deleted; deactivate it instead.
          </TooltipContent>
        </Tooltip>
      ) : (
        <ConfirmAction
          trigger={
            <>
              <Trash2Icon /> Delete
            </>
          }
          triggerVariant="destructive"
          title="Delete puzzle?"
          description="The puzzle, its move sequence and theme links are permanently deleted. Nobody has played it, so no player data is affected."
          confirmLabel="Delete"
          requireReason
          action={(reason) => deletePuzzle({ id, reason })}
          onDone={() => router.push("/puzzles")}
        />
      )}
    </>
  );
}
