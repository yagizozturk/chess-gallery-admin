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
          <CardDescription>Puzzle başlatma, ipucu ve coin hesabı.</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <TextField
              control={form.control}
              name="max_hints_per_puzzle"
              label="Puzzle başına en fazla ipucu"
              type="number"
              disabled={disabled}
              description="Uygulamada da MAX_HINTS_PER_PUZZLE sabiti var; uygulama get_game_config()'ten okuyana kadar ikisini birlikte değiştir."
            />
            <TextField
              control={form.control}
              name="attempt_idle_seconds"
              label="Denemenin boşta kalma süresi (sn)"
              type="number"
              disabled={disabled}
              description="Bu kadar süre hamle yapılmayan başlatılmış deneme 'süresi doldu' olur."
            />
            <TextField control={form.control} name="coin_base" label="Coin tabanı" type="number" disabled={disabled} description="coin = taban × zorluk × isabet × süre × seri" />
            <TextField
              control={form.control}
              name="pick_window_step"
              label="Puzzle seçim penceresi (± rating)"
              type="number"
              disabled={disabled}
              description="Uygun puzzle yoksa pencere bu adımla genişler."
            />
          </FieldGroup>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Başlangıç rating&apos;leri</CardTitle>
          <CardDescription>Onboarding&apos;de seçilen seviyeye göre ilk rating. Var olan oyuncular etkilenmez.</CardDescription>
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
            Geri al
          </Button>
          <Button type="submit" disabled={!form.formState.isDirty || pending}>
            {pending && <Spinner />} Kaydet
          </Button>
        </div>
      )}
    </form>
  );
}
