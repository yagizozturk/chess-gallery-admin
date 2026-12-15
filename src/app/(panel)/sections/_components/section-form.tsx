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
    { value: "", label: placePalette ? `Sıraya göre (şu an: ${paletteLabel(placePalette)})` : "Sıraya göre" },
    ...SECTION_PALETTES.map((p) => ({ value: p.name, label: paletteLabel(p.name) })),
  ];

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <Card>
        <CardHeader>
          <CardTitle>Tablo</CardTitle>
          <CardDescription>paintings: varsayılan (İngilizce) başlık ve sanatçı. Dile göre başlıklar ayrı sekmede.</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup className="grid gap-4 md:grid-cols-2">
            <TextField control={form.control} name="title" label="Başlık" />
            <TextField control={form.control} name="artist" label="Sanatçı" />
            <TextField control={form.control} name="year" label="Yıl" placeholder="c. 1665" description="Metin: “c. 1665”, “1503–1519” olabilir." />
            <TextField control={form.control} name="museum" label="Müze" />
            <TextField control={form.control} name="license" label="Lisans" />
            <TextField control={form.control} name="source_url" label="Kaynak URL" placeholder="https://commons.wikimedia.org/…" />
          </FieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Oyun</CardTitle>
          <CardDescription>
            Grid: {rows}×{cols} = {rows * cols} adım (chapter). {gridLocked ?? ""}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup className="grid gap-4 md:grid-cols-3">
            <TextField control={form.control} name="grid_rows" label="Satır" type="number" disabled={Boolean(gridLocked)} />
            <TextField control={form.control} name="grid_cols" label="Sütun" type="number" disabled={Boolean(gridLocked)} />
            <SelectField
              control={form.control}
              name="palette"
              label="Renk teması"
              options={paletteOptions}
              disabled={!paletteEnabled}
              description={paletteEnabled ? "Boş: haritadaki sırasına göre." : "section_palette migration'ı bekleniyor."}
            />
            <TextField control={form.control} name="final_bonus" label="Final bonusu (coin)" type="number" description="Son adımı çözünce (tablo tahmin edilmediyse)." />
            <TextField control={form.control} name="guess_bonus_per_tile" label="Tahmin bonusu / kapalı kare" type="number" />
            <TextField control={form.control} name="guess_cooldown_tiles" label="Yanlış tahmin sonrası bekleme (kare)" type="number" />
            <TextField control={form.control} name="full_collection_bonus" label="Tam koleksiyon bonusu" type="number" description="Bütün kareler açılınca, oyuncu başına bir kez." />
          </FieldGroup>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" disabled={pending || !form.formState.isDirty} onClick={() => form.reset()}>
          Geri al
        </Button>
        <Button type="submit" disabled={pending}>
          {pending && <Spinner />}
          {id ? "Kaydet" : "Oluştur"}
        </Button>
      </div>
    </form>
  );
}
