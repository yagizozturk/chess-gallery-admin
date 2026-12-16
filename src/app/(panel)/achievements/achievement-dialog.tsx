"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { TriangleAlertIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { createAchievement, updateAchievement } from "@/app/(panel)/achievements/actions";
import { NewAchievement } from "@/app/(panel)/achievements/schemas";
import { TextareaField, TextField } from "@/components/form-fields";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { useAction } from "@/lib/use-action";

export type AchievementRow = { id: string; slug: string; title: string; description: string | null; coin_reward: number };

export function AchievementDialog({ achievement, onClose }: { achievement: AchievementRow | "new"; onClose: () => void }) {
  const isNew = achievement === "new";
  const router = useRouter();
  const { run, pending } = useAction();
  const form = useForm<z.input<typeof NewAchievement>, unknown, z.output<typeof NewAchievement>>({
    resolver: zodResolver(NewAchievement),
    defaultValues: isNew
      ? { slug: "", title: "", description: "", coin_reward: 0 }
      : { slug: achievement.slug, title: achievement.title, description: achievement.description ?? "", coin_reward: achievement.coin_reward },
  });
  const submit = form.handleSubmit((v) =>
    run(
      () =>
        isNew
          ? createAchievement(v)
          : updateAchievement({ id: achievement.id, title: v.title, description: v.description, coin_reward: v.coin_reward }),
      {
        onSuccess: (data) => {
          onClose();
          if (isNew && typeof data === "string") router.push(`/achievements/${data}`);
        },
      },
    ),
  );
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{isNew ? "New achievement" : `Edit achievement: ${achievement.slug}`}</DialogTitle>
            <DialogDescription>
              The game finds achievements by slug and the app translates their names by slug, so the slug cannot be changed later. A change to the coin
              reward only applies to players who earn it from now on.
            </DialogDescription>
          </DialogHeader>
          {isNew && (
            <Alert>
              <TriangleAlertIcon />
              <AlertDescription>
                The game has no rule for this achievement: it is never granted automatically, only manually from here. Its name may not show in the app
                because it has no translation there.
              </AlertDescription>
            </Alert>
          )}
          <FieldGroup>
            <TextField control={form.control} name="slug" label="Slug" disabled={!isNew} placeholder="first_week" />
            <TextField control={form.control} name="title" label="Title" />
            <TextareaField control={form.control} name="description" label="Description" rows={2} />
            <TextField control={form.control} name="coin_reward" label="Coin reward" type="number" inputMode="numeric" />
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Spinner />} Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
