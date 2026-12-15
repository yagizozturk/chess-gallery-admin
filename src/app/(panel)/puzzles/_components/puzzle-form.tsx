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
            <CardTitle>Hamle dizisi</CardTitle>
            <CardDescription>
              start_fen: kurulum hamlesinden ÖNCEKİ pozisyon. Kurulum hamlesi rakibin otomatik oynanan hamlesi (boş olabilir). Çözüm: oyuncunun ilk
              hamlesiyle başlayan, rakip cevaplarıyla dönüşümlü UCI hamleleri. Her hamle chess.js ile kontrol edilir.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <TextField control={form.control} name="start_fen" label="Başlangıç FEN (start_fen)" placeholder="r1bqkbnr/pppp1ppp/2n5/… w KQkq - 0 1" />
              <TextField control={form.control} name="setup_move" label="Kurulum hamlesi (setup_move, UCI)" placeholder="e7e5" />
              <TextareaField control={form.control} name="moves" label="Çözüm hamleleri (moves, UCI, boşlukla)" rows={2} placeholder="d1h5 g8f6 h5f7" />
            </FieldGroup>
            {id && played && played.attempts > 0 && movesDirty && (
              <Alert variant="destructive" className="mt-4">
                <TriangleAlertIcon />
                <AlertTitle>Bu puzzle {played.attempts} kez oynanmış</AlertTitle>
                <AlertDescription>
                  Hamleleri değiştirmek eski denemelerin anlamını değiştirir{played.open ? ` ve şu an açık ${played.open} denemeyi bozabilir` : ""}. Değişiklik
                  önceki hâliyle birlikte audit log&apos;a yazılır.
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
                  label="Tip"
                  options={PUZZLE_TYPES.map((t) => ({ value: t, label: PUZZLE_TYPE_LABELS[t] }))}
                  description="Oyun puzzle seçerken tipe bakmaz; tip uygulamaya bilgi olarak gider."
                />
                <TextField control={form.control} name="rating" label="Rating (100–3500)" type="number" inputMode="numeric" />
                <TextField control={form.control} name="rating_deviation" label="Rating sapması (0–500, ops.)" type="number" inputMode="numeric" />
                <TextField control={form.control} name="popularity" label="Popülerlik (-100–100, ops.)" type="number" inputMode="numeric" />
              </div>
              <TextField
                control={form.control}
                name="source_id"
                label={`Kaynak id (${source})`}
                disabled={source !== "manual"}
                description={source !== "manual" ? "İçe aktarılan puzzle'ın kaynak id'si değiştirilemez (yeniden içe aktarmada tekrar eklenmesini önler)." : "İsteğe bağlı."}
              />
              <SwitchField control={form.control} name="is_active" label="Aktif" description="Pasif puzzle oyuncuya seçilmez; eski denemeler korunur." />
              <Controller
                control={form.control}
                name="themes"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel>Temalar</FieldLabel>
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
              Geri al
            </Button>
          )}
          <Button type="submit" disabled={pending || (!!id && !form.formState.isDirty)}>
            {pending && <Spinner />} {id ? "Kaydet" : "Puzzle ekle"}
          </Button>
        </div>
      </div>

      <Card className="h-fit xl:sticky xl:top-4">
        <CardHeader>
          <CardTitle>Önizleme</CardTitle>
          <CardDescription>Oyundaki sırayla: başlangıç → kurulum hamlesi → çözüm. Tahta oyuncunun rengine göre döner.</CardDescription>
        </CardHeader>
        <CardContent>
          {startFen.trim() && moves.trim() ? (
            <SequenceViewer key={`${startFen}|${setupMove}|${moves}`} startFen={startFen} setupMove={setupMove ?? null} moves={moves} />
          ) : (
            <p className="text-sm text-muted-foreground">FEN ve çözüm hamlelerini gir.</p>
          )}
        </CardContent>
      </Card>
    </form>
  );
}
