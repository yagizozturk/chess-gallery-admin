"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { TriangleAlertIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";

import { createPuzzle, updatePuzzle } from "@/app/(panel)/puzzles/actions";
import { ThemePicker } from "@/app/(panel)/puzzles/_components/theme-picker";
import { PuzzleForm, type PuzzleFormInput, type PuzzleFormValues } from "@/app/(panel)/puzzles/schemas";
import { SequenceViewer } from "@/components/board/sequence-viewer";
import { SelectField, SwitchField, TextField, TextareaField } from "@/components/form-fields";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { PUZZLE_TYPE_LABELS, PUZZLE_TYPES } from "@/lib/labels";
import type { ThemeOption } from "@/lib/puzzles/queries";
import { useAction } from "@/lib/use-action";

export const PUZZLE_DEFAULTS: PuzzleFormInput = {
  start_fen: "",
  setup_move: "",
  moves: "",
  type: "tactic",
  rating: 1500,
  rating_deviation: "",
  popularity: "",
  source_id: "",
  is_active: true,
  themes: [],
};

export function PuzzleFormCard({
  id,
  defaults = PUZZLE_DEFAULTS,
  themes,
  source = "manual",
  played,
}: {
  id?: string;
  defaults?: PuzzleFormInput;
  themes: ThemeOption[];
  source?: string;
  /** Attempts so far; editing the moves of a played puzzle is allowed but warned about. */
  played?: { attempts: number; open: number };
}) {
  const router = useRouter();
  const { run, pending } = useAction();
  const form = useForm<PuzzleFormInput, unknown, PuzzleFormValues>({ resolver: zodResolver(PuzzleForm), defaultValues: defaults });
  const [startFen, setupMove, moves] = useWatch({ control: form.control, name: ["start_fen", "setup_move", "moves"] });
  const movesDirty = form.formState.dirtyFields.start_fen || form.formState.dirtyFields.setup_move || form.formState.dirtyFields.moves;

  const onSubmit = form.handleSubmit((values) =>
    run(() => (id ? updatePuzzle({ ...values, id }) : createPuzzle(values)), {
      onSuccess: (data) => {
        if (!id && typeof data === "string") router.push(`/puzzles/${data}`);
        else form.reset(form.getValues());
      },
    }),
  );

  return (
    <form onSubmit={onSubmit} className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" noValidate>
      <div className="flex flex-col gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Move sequence</CardTitle>
            <CardDescription>
              start_fen: the position BEFORE the setup move. The setup move is the opponent&apos;s automatically played move (may be empty). Solution: UCI
              moves starting with the player&apos;s first move, alternating with the opponent&apos;s replies. Every move is checked with chess.js.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <TextField control={form.control} name="start_fen" label="Starting FEN (start_fen)" placeholder="r1bqkbnr/pppp1ppp/2n5/… w KQkq - 0 1" />
              <TextField control={form.control} name="setup_move" label="Setup move (setup_move, UCI)" placeholder="e7e5" />
              <TextareaField control={form.control} name="moves" label="Solution moves (moves, UCI, space-separated)" rows={2} placeholder="d1h5 g8f6 h5f7" />
            </FieldGroup>
            {id && played && played.attempts > 0 && movesDirty && (
              <Alert variant="destructive" className="mt-4">
                <TriangleAlertIcon />
                <AlertTitle>This puzzle has been played {played.attempts} times</AlertTitle>
                <AlertDescription>
                  Changing the moves changes the meaning of past attempts{played.open ? ` and may break the ${played.open} attempts currently open` : ""}. The
                  change is written to the audit log together with the previous version.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Puzzle</CardTitle>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <div className="grid gap-4 sm:grid-cols-2">
                <SelectField
                  control={form.control}
                  name="type"
                  label="Type"
                  options={PUZZLE_TYPES.map((t) => ({ value: t, label: PUZZLE_TYPE_LABELS[t] }))}
                  description="The game ignores type when picking puzzles; type is sent to the app as information only."
                />
                <TextField control={form.control} name="rating" label="Rating (100–3500)" type="number" inputMode="numeric" />
                <TextField control={form.control} name="rating_deviation" label="Rating deviation (0–500, optional)" type="number" inputMode="numeric" />
                <TextField control={form.control} name="popularity" label="Popularity (-100–100, optional)" type="number" inputMode="numeric" />
              </div>
              <TextField
                control={form.control}
                name="source_id"
                label={`Source id (${source})`}
                disabled={source !== "manual"}
                description={source !== "manual" ? "The source id of an imported puzzle can't be changed (it prevents the puzzle from being added again on re-import)." : "Optional."}
              />
              <SwitchField control={form.control} name="is_active" label="Active" description="Inactive puzzles are never picked for players; past attempts are kept." />
              <Controller
                control={form.control}
                name="themes"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel>Themes</FieldLabel>
                    <ThemePicker themes={themes} value={field.value} onChange={field.onChange} />
                    {fieldState.error && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
            </FieldGroup>
          </CardContent>
        </Card>
        <div className="flex justify-end gap-2">
          {id && (
            <Button type="button" variant="ghost" disabled={!form.formState.isDirty || pending} onClick={() => form.reset()}>
              Revert
            </Button>
          )}
          <Button type="submit" disabled={pending || (!!id && !form.formState.isDirty)}>
            {pending && <Spinner />} {id ? "Save" : "Add puzzle"}
          </Button>
        </div>
      </div>

      <Card className="h-fit xl:sticky xl:top-4">
        <CardHeader>
          <CardTitle>Preview</CardTitle>
          <CardDescription>In game order: start → setup move → solution. The board is oriented to the player&apos;s colour.</CardDescription>
        </CardHeader>
        <CardContent>
          {startFen.trim() && moves.trim() ? (
            <SequenceViewer key={`${startFen}|${setupMove}|${moves}`} startFen={startFen} setupMove={setupMove ?? null} moves={moves} />
          ) : (
            <p className="text-sm text-muted-foreground">Enter the FEN and solution moves.</p>
          )}
        </CardContent>
      </Card>
    </form>
  );
}
