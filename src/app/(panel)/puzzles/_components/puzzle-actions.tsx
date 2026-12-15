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
        {active ? <PowerOffIcon /> : <PowerIcon />} {active ? "Pasifleştir" : "Aktifleştir"}
      </Button>
      {deleteBlocked ? (
        <Tooltip>
          <TooltipTrigger render={<span tabIndex={0} />}>
            <Button variant="destructive" disabled>
              <Trash2Icon /> Sil
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            Oynanmış ({played.attempts} deneme, {played.progress} ilerleme). Silinemez, pasifleştir.
          </TooltipContent>
        </Tooltip>
      ) : (
        <ConfirmAction
          trigger={
            <>
              <Trash2Icon /> Sil
            </>
          }
          triggerVariant="destructive"
          title="Puzzle silinsin mi?"
          description="Puzzle, hamle dizisi ve tema bağlantıları kalıcı olarak silinir. Kimse oynamadığı için oyuncu verisi etkilenmez."
          confirmLabel="Sil"
          requireReason
          action={(reason) => deletePuzzle({ id, reason })}
          onDone={() => router.push("/puzzles")}
        />
      )}
    </>
  );
}
