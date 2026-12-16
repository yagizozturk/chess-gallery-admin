"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";

import { createSection, updateSection } from "@/app/(panel)/sections/actions";
import { paletteLabel } from "@/app/(panel)/sections/_components/palette-swatch";
import { SectionForm, type SectionFormInput, type SectionFormValues } from "@/app/(panel)/sections/schemas";
import { SelectField, TextField } from "@/components/form-fields";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { useAction } from "@/lib/use-action";
import { SECTION_PALETTES, type PaletteName } from "@/types/proposals";

export const SECTION_DEFAULTS: SectionFormInput = {
  title: "",
  artist: "",
  year: "",
  museum: "",
  license: "Public domain",
  source_url: "",
  grid_rows: 3,
  grid_cols: 3,
  final_bonus: 50,
  guess_cooldown_tiles: 3,
  guess_bonus_per_tile: 5,
  full_collection_bonus: 30,
  palette: "",
};

export function SectionFormCard({
  id,
  defaults = SECTION_DEFAULTS,
  paletteEnabled,
  placePalette,
  gridLocked,
}: {
  id?: string;
  defaults?: SectionFormInput;
  paletteEnabled: boolean;
  placePalette: PaletteName | null;
  /** Why the grid cannot change (player data / active), or null. */
  gridLocked?: string | null;
}) {
  const router = useRouter();
  const { run, pending } = useAction();
  const form = useForm<SectionFormInput, unknown, SectionFormValues>({ resolver: zodResolver(SectionForm), defaultValues: defaults });
  const rows = Number(useWatch({ control: form.control, name: "grid_rows" })) || 0;
  const cols = Number(useWatch({ control: form.control, name: "grid_cols" })) || 0;

  const onSubmit = form.handleSubmit((values) =>
    run(() => (id ? updateSection({ ...values, id }) : createSection(values)), {
      onSuccess: (data) => {
        if (!id && typeof data === "string") router.push(`/sections/${data}`);
        else form.reset(form.getValues());
      },
    }),
  );

  const paletteOptions = [
    { value: "", label: placePalette ? `By order (currently: ${paletteLabel(placePalette)})` : "By order" },
    ...SECTION_PALETTES.map((p) => ({ value: p.name, label: paletteLabel(p.name) })),
  ];

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <Card>
        <CardHeader>
          <CardTitle>Painting</CardTitle>
          <CardDescription>paintings: default (English) title and artist. Per-language titles are in a separate tab.</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup className="grid gap-4 md:grid-cols-2">
            <TextField control={form.control} name="title" label="Title" />
            <TextField control={form.control} name="artist" label="Artist" />
            <TextField control={form.control} name="year" label="Year" placeholder="c. 1665" description="Free text, e.g. “c. 1665” or “1503–1519”." />
            <TextField control={form.control} name="museum" label="Museum" />
            <TextField control={form.control} name="license" label="License" />
            <TextField control={form.control} name="source_url" label="Source URL" placeholder="https://commons.wikimedia.org/…" />
          </FieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Game</CardTitle>
          <CardDescription>
            Grid: {rows}×{cols} = {rows * cols} steps (chapters). {gridLocked ?? ""}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup className="grid gap-4 md:grid-cols-3">
            <TextField control={form.control} name="grid_rows" label="Rows" type="number" disabled={Boolean(gridLocked)} />
            <TextField control={form.control} name="grid_cols" label="Columns" type="number" disabled={Boolean(gridLocked)} />
            <SelectField
              control={form.control}
              name="palette"
              label="Colour theme"
              options={paletteOptions}
              disabled={!paletteEnabled}
              description={paletteEnabled ? "Empty: based on its order on the map." : "Waiting for the section_palette migration."}
            />
            <TextField control={form.control} name="final_bonus" label="Final bonus (coins)" type="number" description="For solving the last step (if the painting was not guessed)." />
            <TextField control={form.control} name="guess_bonus_per_tile" label="Guess bonus per locked tile" type="number" />
            <TextField control={form.control} name="guess_cooldown_tiles" label="Cooldown after a wrong guess (tiles)" type="number" />
            <TextField control={form.control} name="full_collection_bonus" label="Full collection bonus" type="number" description="When all tiles are unlocked, once per player." />
          </FieldGroup>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" disabled={pending || !form.formState.isDirty} onClick={() => form.reset()}>
          Undo
        </Button>
        <Button type="submit" disabled={pending}>
          {pending && <Spinner />}
          {id ? "Save" : "Create"}
        </Button>
      </div>
    </form>
  );
}
