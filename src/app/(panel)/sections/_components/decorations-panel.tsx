"use client";

/* eslint-disable @next/next/no-img-element -- public Storage URLs */
import { Trash2Icon, UploadIcon } from "lucide-react";
import { useRef } from "react";

import { removeDecoration, removeGate, uploadDecoration, uploadGate } from "@/app/(panel)/sections/actions";
import { ConfirmAction } from "@/components/confirm-action";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAction } from "@/lib/use-action";

type Item = { kind: "lottie" | "image"; path: string; url: string };

function Preview({ item }: { item: Item | null }) {
  if (!item) return <div className="flex h-20 items-center justify-center rounded-md border border-dashed text-xs text-muted-foreground">Boş</div>;
  return item.kind === "image" ? (
    <img src={item.url} alt={item.path} className="h-20 w-full rounded-md bg-muted object-contain" />
  ) : (
    <a href={item.url} target="_blank" rel="noreferrer" className="flex h-20 items-center justify-center rounded-md border bg-muted text-xs underline">
      Lottie JSON
    </a>
  );
}

function UploadButton({ label, accept, onFile, disabled }: { label: string; accept: string; onFile: (f: File) => void; disabled: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <Input
        ref={ref}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = "";
        }}
      />
      <Button size="sm" variant="outline" disabled={disabled} onClick={() => ref.current?.click()}>
        <UploadIcon /> {label}
      </Button>
    </>
  );
}

export function DecorationsPanel({
  sectionId,
  bends,
  decorations,
  gate,
}: {
  sectionId: string;
  bends: number;
  decorations: (Item & { bend: number })[];
  gate: (Item & { aspect: number }) | null;
}) {
  const { run, pending } = useAction();
  const byBend = new Map(decorations.map((d) => [d.bend, d]));
  const send = (action: (fd: FormData) => ReturnType<typeof uploadGate>, file: File, extra: Record<string, string> = {}) => {
    const fd = new FormData();
    fd.set("sectionId", sectionId);
    fd.set("file", file);
    for (const [k, v] of Object.entries(extra)) fd.set(k, v);
    void run(() => action(fd));
  };

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Dönemeç süsleri</CardTitle>
          <CardDescription>
            section_decorations · public “decorations” bucket. Bu section&apos;ın {bends} dönemeci var (0 = en üstteki, boş tarafı sağda). Lottie
            (.json) ya da .png/.webp/.gif, en fazla 2 MB. Süs tabloyu ele vermemeli.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: bends }, (_, bend) => {
              const d = byBend.get(bend) ?? null;
              return (
                <div key={bend} className="flex flex-col gap-2 rounded-lg border p-3">
                  <div className="flex items-center justify-between text-sm font-medium">
                    Dönemeç {bend} {d && <Badge variant="outline">{d.kind}</Badge>}
                  </div>
                  <Preview item={d} />
                  <div className="flex gap-1">
                    <UploadButton
                      label={d ? "Değiştir" : "Yükle"}
                      accept=".json,image/png,image/webp,image/gif"
                      disabled={pending}
                      onFile={(f) => send(uploadDecoration, f, { bend: String(bend) })}
                    />
                    {d && (
                      <ConfirmAction
                        trigger={<Trash2Icon />}
                        triggerSize="icon-sm"
                        triggerVariant="ghost"
                        title={`Dönemeç ${bend} süsü kaldırılsın mı?`}
                        confirmLabel="Kaldır"
                        action={() => removeDecoration({ sectionId, bend })}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          {decorations.some((d) => d.bend >= bends) && (
            <p className="mt-3 text-sm text-destructive">Grid&apos;e göre fazla dönemeç süsü var; haritada görünmez.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Kapı</CardTitle>
          <CardDescription>
            section_gates: section&apos;ın ilk adımının altında tam genişlikte görsel (müze girişi). .svg, .png, .webp, .gif ya da Lottie; SVG
            1290 px PNG&apos;ye çevrilir. Yükseklik/genişlik en fazla 4.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="max-w-md">
            <Preview item={gate} />
          </div>
          {gate && <p className="text-xs text-muted-foreground">Oran (yükseklik/genişlik): {gate.aspect}</p>}
          <div className="flex gap-2">
            <UploadButton label={gate ? "Değiştir" : "Yükle"} accept=".json,.svg,image/png,image/webp,image/gif" disabled={pending} onFile={(f) => send(uploadGate, f)} />
            {gate && (
              <ConfirmAction trigger="Kapıyı kaldır" triggerSize="sm" title="Kapı kaldırılsın mı?" confirmLabel="Kaldır" action={() => removeGate({ sectionId })} />
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
