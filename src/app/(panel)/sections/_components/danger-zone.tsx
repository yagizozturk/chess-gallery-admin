"use client";

import { useRouter } from "next/navigation";

import { deleteSection, setSectionActive } from "@/app/(panel)/sections/actions";
import { ConfirmAction } from "@/components/confirm-action";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function DangerZone({
  sectionId,
  active,
  playerSummary,
  canDelete,
}: {
  sectionId: string;
  active: boolean;
  playerSummary: string;
  canDelete: boolean;
}) {
  const router = useRouter();
  return (
    <Card className="border-destructive/40">
      <CardHeader>
        <CardTitle>Danger zone</CardTitle>
        <CardDescription>{playerSummary}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        <ConfirmAction
          trigger={active ? "Deactivate" : "Activate"}
          destructive={active}
          triggerVariant="outline"
          title={active ? "Deactivate section?" : "Activate section?"}
          description={
            active
              ? "It is removed from the map. Player progress is kept; later sections unlock as if this section did not exist."
              : "It appears on the map. The image must be sliced and there must be at least one accepted answer."
          }
          confirmLabel={active ? "Deactivate" : "Activate"}
          action={() => setSectionActive({ id: sectionId, active: !active })}
        />
        <ConfirmAction
          trigger="Delete section"
          disabled={!canDelete}
          requireReason
          title="Permanently delete section?"
          description="The painting, titles, accepted answers, chapters, decorations, gate and files in Storage are deleted. This cannot be undone."
          confirmLabel="Delete"
          action={(reason) => deleteSection({ id: sectionId, reason })}
          onDone={() => router.push("/sections")}
        />
        {!canDelete && <p className="w-full text-sm text-muted-foreground">Cannot be deleted because there is player data; you can deactivate it instead.</p>}
      </CardContent>
    </Card>
  );
}
