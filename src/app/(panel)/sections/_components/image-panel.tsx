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
          <CardTitle>Upload painting image</CardTitle>
          <CardDescription>
            On upload the existing slicing pipeline runs (same as scripts/lib/slice.ts): the long side is downscaled, the image is cut into {rows}×{cols} tiles,
            uploaded under tiles/{"{section}"}/v{tileVersion + 1}/ and the old version is deleted. Devices pick up the new path.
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
                <FieldLabel htmlFor="painting-file">Image</FieldLabel>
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
                <FieldDescription>Up to 50 MB. The original file is not kept.</FieldDescription>
              </Field>
              {preview && <img src={preview} alt="Selected image" className="max-h-48 w-full rounded-md object-contain" />}
              <div className="grid grid-cols-2 gap-3">
                <Field>
                  <FieldLabel htmlFor="max-side">Long side (px)</FieldLabel>
                  <Input id="max-side" inputMode="numeric" value={maxSide} onChange={(e) => setMaxSide(e.target.value)} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="quality">WebP quality</FieldLabel>
                  <Input id="quality" inputMode="numeric" value={quality} onChange={(e) => setQuality(e.target.value)} />
                </Field>
              </div>
              <Button type="submit" disabled={pending}>
                {pending ? <Spinner /> : <UploadIcon />}
                {pending ? "Slicing…" : "Upload and slice"}
              </Button>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tile preview</CardTitle>
          <CardDescription>
            {tileVersion > 0
              ? `v${tileVersion} · ${width}×${height} px · ${rows * cols} tiles (row by row, 0 = top left). In the game, tiles unlock in a shuffled order per player.`
              : "Not sliced yet."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {tileVersion === 0 ? (
            <EmptyState title="No image" description="Upload an image on the left." />
          ) : (
            <>
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={gaps} onCheckedChange={(v) => setGaps(Boolean(v))} /> Separate tiles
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
                      <div className="flex size-full items-center justify-center text-xs text-destructive">missing</div>
                    )}
                    {gaps && <span className="absolute top-0.5 left-0.5 rounded bg-black/60 px-1 text-[10px] text-white">{i}</span>}
                  </div>
                ))}
              </div>
              {fullUrl && (
                <a href={fullUrl} target="_blank" rel="noreferrer" className="text-sm underline underline-offset-4">
                  Open full.webp
                </a>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
