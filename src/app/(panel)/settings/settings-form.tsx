"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { saveSettings } from "@/app/(panel)/settings/actions";
import { SettingsForm, type SettingsInput, type SettingsValues } from "@/app/(panel)/settings/schemas";
import { TextField } from "@/components/form-fields";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { START_LEVEL_LABELS } from "@/lib/labels";
import { useAction } from "@/lib/use-action";

const LEVELS = ["beginner", "easy", "medium", "hard", "expert"] as const;

export function SettingsFormCard({ values, editable }: { values: SettingsInput; editable: boolean }) {
  const { run, pending } = useAction();
  const form = useForm<SettingsInput, unknown, SettingsValues>({ resolver: zodResolver(SettingsForm), defaultValues: values });
  const submit = form.handleSubmit((v) => run(() => saveSettings(v), { onSuccess: () => form.reset(form.getValues()) }));
  const disabled = !editable;
  return (
    <form onSubmit={submit} noValidate className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Puzzle</CardTitle>
          <CardDescription>Puzzle start, hints and coin calculation.</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <TextField
              control={form.control}
              name="max_hints_per_puzzle"
              label="Max hints per puzzle"
              type="number"
              disabled={disabled}
              description="The app also has a MAX_HINTS_PER_PUZZLE constant; change both together until the app reads it from get_game_config()."
            />
            <TextField
              control={form.control}
              name="attempt_idle_seconds"
              label="Attempt idle timeout (s)"
              type="number"
              disabled={disabled}
              description="A started attempt with no move for this long becomes 'expired'."
            />
            <TextField control={form.control} name="coin_base" label="Coin base" type="number" disabled={disabled} description="coins = base × difficulty × accuracy × time × streak" />
            <TextField
              control={form.control}
              name="pick_window_step"
              label="Puzzle pick window (± rating)"
              type="number"
              disabled={disabled}
              description="If no suitable puzzle is found, the window widens by this step."
            />
          </FieldGroup>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Starting ratings</CardTitle>
          <CardDescription>Initial rating based on the level chosen during onboarding. Existing players are not affected.</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            {LEVELS.map((l) => (
              <TextField key={l} control={form.control} name={`start_ratings.${l}`} label={START_LEVEL_LABELS[l].replace(/ \(\d+\)$/, "")} type="number" disabled={disabled} />
            ))}
          </FieldGroup>
        </CardContent>
      </Card>
      {editable && (
        <div className="flex justify-end gap-2 lg:col-span-2">
          <Button type="button" variant="ghost" disabled={!form.formState.isDirty || pending} onClick={() => form.reset()}>
            Revert
          </Button>
          <Button type="submit" disabled={!form.formState.isDirty || pending}>
            {pending && <Spinner />} Save
          </Button>
        </div>
      )}
    </form>
  );
}
