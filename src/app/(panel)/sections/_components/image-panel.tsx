"use client";

/* eslint-disable @next/next/no-img-element -- signed Storage URLs, shown as is */
import { UploadIcon } from "lucide-react";
import { useRef, useState } from "react";

import { uploadPainting } from "@/app/(panel)/sections/actions";
import { EmptyState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { useAction } from "@/lib/use-action";

export function ImagePanel({
  sectionId,
  rows,
  cols,
  tileVersion,
  width,
  height,
  fullUrl,
  tileUrls,
}: {
  sectionId: string;
  rows: number;
  cols: number;
  tileVersion: number;
  width: number;
  height: number;
  fullUrl: string | null;
  tileUrls: (string | null)[];
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [maxSide, setMaxSide] = useState("1600");
  const [quality, setQuality] = useState("85");
  const [preview, setPreview] = useState<string | null>(null);
  const [gaps, setGaps] = useState(true);
  const { run, pending } = useAction();

  return (
    <div className="grid gap-4 xl:grid-cols-[360px_1fr]">
      <Card>
        <CardHeader>
          <CardTitle>Tablo görseli yükle</CardTitle>
          <CardDescription>
            Yüklenince mevcut kesme akışı çalışır (scripts/lib/slice.ts ile aynı): uzun kenar küçültülür, {rows}×{cols} tile&apos;a kesilir,
            tiles/{"{section}"}/v{tileVersion + 1}/ altına yüklenir, eski versiyon silinir. Cihazlar yeni yolu görür.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const file = fileRef.current?.files?.[0];
              const fd = new FormData();
              fd.set("sectionId", sectionId);
              if (file) fd.set("file", file);
              fd.set("maxSide", maxSide);
              fd.set("quality", quality);
              void run(() => uploadPainting(fd), {
                onSuccess: () => {
                  if (fileRef.current) fileRef.current.value = "";
                  setPreview(null);
                },
              });
            }}
          >
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="painting-file">Görsel</FieldLabel>
                <Input
                  ref={fileRef}
                  id="painting-file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/tiff,image/avif"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    setPreview(f ? URL.createObjectURL(f) : null);
                  }}
                />
                <FieldDescription>En fazla 50 MB. Orijinal dosya saklanmaz.</FieldDescription>
              </Field>
              {preview && <img src={preview} alt="Seçilen görsel" className="max-h-48 w-full rounded-md object-contain" />}
              <div className="grid grid-cols-2 gap-3">
                <Field>
                  <FieldLabel htmlFor="max-side">Uzun kenar (px)</FieldLabel>
                  <Input id="max-side" inputMode="numeric" value={maxSide} onChange={(e) => setMaxSide(e.target.value)} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="quality">WebP kalitesi</FieldLabel>
                  <Input id="quality" inputMode="numeric" value={quality} onChange={(e) => setQuality(e.target.value)} />
                </Field>
              </div>
              <Button type="submit" disabled={pending}>
                {pending ? <Spinner /> : <UploadIcon />}
                {pending ? "Kesiliyor…" : "Yükle ve kes"}
              </Button>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tile önizlemesi</CardTitle>
          <CardDescription>
            {tileVersion > 0
              ? `v${tileVersion} · ${width}×${height} px · ${rows * cols} tile (satır satır, 0 = sol üst). Oyunda kareler oyuncuya göre karışık sırayla açılır.`
              : "Henüz kesilmedi."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {tileVersion === 0 ? (
            <EmptyState title="Görsel yok" description="Soldan bir görsel yükle." />
          ) : (
            <>
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={gaps} onCheckedChange={(v) => setGaps(Boolean(v))} /> Kareleri ayır
              </label>
              <div
                className="grid w-full max-w-2xl"
                style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: gaps ? 4 : 0, aspectRatio: `${width} / ${height}` }}
              >
                {tileUrls.map((url, i) => (
                  <div key={i} className="relative overflow-hidden bg-muted">
                    {url ? (
                      <img src={url} alt={`Tile ${i}`} className="block size-full object-cover" />
                    ) : (
                      <div className="flex size-full items-center justify-center text-xs text-destructive">eksik</div>
                    )}
                    {gaps && <span className="absolute top-0.5 left-0.5 rounded bg-black/60 px-1 text-[10px] text-white">{i}</span>}
                  </div>
                ))}
              </div>
              {fullUrl && (
                <a href={fullUrl} target="_blank" rel="noreferrer" className="text-sm underline underline-offset-4">
                  full.webp&apos;yi aç
                </a>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
