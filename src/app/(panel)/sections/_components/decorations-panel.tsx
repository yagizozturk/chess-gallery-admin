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
  if (!item) return <div className="flex h-20 items-center justify-center rounded-md border border-dashed text-xs text-muted-foreground">Empty</div>;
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
          <CardTitle>Bend decorations</CardTitle>
          <CardDescription>
            section_decorations · public “decorations” bucket. This section has {bends} bends (0 = the topmost, open side on the right). Lottie
            (.json) or .png/.webp/.gif, up to 2 MB. A decoration must not give the painting away.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: bends }, (_, bend) => {
              const d = byBend.get(bend) ?? null;
              return (
                <div key={bend} className="flex flex-col gap-2 rounded-lg border p-3">
                  <div className="flex items-center justify-between text-sm font-medium">
                    Bend {bend} {d && <Badge variant="outline">{d.kind}</Badge>}
                  </div>
                  <Preview item={d} />
                  <div className="flex gap-1">
                    <UploadButton
                      label={d ? "Replace" : "Upload"}
                      accept=".json,image/png,image/webp,image/gif"
                      disabled={pending}
                      onFile={(f) => send(uploadDecoration, f, { bend: String(bend) })}
                    />
                    {d && (
                      <ConfirmAction
                        trigger={<Trash2Icon />}
                        triggerSize="icon-sm"
                        triggerVariant="ghost"
                        title={`Remove bend ${bend} decoration?`}
                        confirmLabel="Remove"
                        action={() => removeDecoration({ sectionId, bend })}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          {decorations.some((d) => d.bend >= bends) && (
            <p className="mt-3 text-sm text-destructive">There are decorations for bends beyond this grid; they do not show on the map.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Gate</CardTitle>
          <CardDescription>
            section_gates: a full-width image below the section&apos;s first step (the museum entrance). .svg, .png, .webp, .gif or Lottie; SVG
            is converted to a 1290 px PNG. Height/width at most 4.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="max-w-md">
            <Preview item={gate} />
          </div>
          {gate && <p className="text-xs text-muted-foreground">Ratio (height/width): {gate.aspect}</p>}
          <div className="flex gap-2">
            <UploadButton label={gate ? "Replace" : "Upload"} accept=".json,.svg,image/png,image/webp,image/gif" disabled={pending} onFile={(f) => send(uploadGate, f)} />
            {gate && (
              <ConfirmAction trigger="Remove gate" triggerSize="sm" title="Remove gate?" confirmLabel="Remove" action={() => removeGate({ sectionId })} />
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
