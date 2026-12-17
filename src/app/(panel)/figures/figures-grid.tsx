"use client";

/* eslint-disable @next/next/no-img-element -- public Storage URLs */
import { ExternalLinkIcon, InfoIcon, Trash2Icon, UploadIcon } from "lucide-react";
import { useRef } from "react";

import { deleteFigure, uploadFigures } from "@/app/(panel)/figures/actions";
import { ConfirmAction } from "@/components/confirm-action";
import { EmptyState } from "@/components/states";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { fmtDate } from "@/lib/format";
import type { Figure } from "@/lib/figures";
import { useAction } from "@/lib/use-action";

const ACCEPT = ".png,.webp,.gif,.json";

export function FiguresGrid({ figures }: { figures: Figure[] }) {
  const input = useRef<HTMLInputElement>(null);
  const { run, pending } = useAction();

  const upload = (files: FileList) => {
    const fd = new FormData();
    for (const f of Array.from(files)) fd.append("files", f);
    void run(() => uploadFigures(fd));
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          {figures.length} figure{figures.length === 1 ? "" : "s"} on the map. A square picture on a transparent ground: .png, .webp or .gif
          (WebP and GIF may move) or a Lottie .json, up to 2 MB each.
        </p>
        <Input
          ref={input}
          type="file"
          accept={ACCEPT}
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) upload(e.target.files);
            e.target.value = "";
          }}
        />
        <Button size="sm" disabled={pending} onClick={() => input.current?.click()}>
          <UploadIcon /> Upload figures
        </Button>
      </div>

      <Alert>
        <InfoIcon />
        <AlertTitle>Keep the game repo in sync</AlertTitle>
        <AlertDescription>
          In chess-gallery, <code>npm run figure:sync</code> takes off the map every figure whose file is not in <code>assets/map/fig-*</code>.
          Save each figure you upload here into that folder under the file name shown on its card, or the next sync will remove it.
        </AlertDescription>
      </Alert>

      {figures.length === 0 ? (
        <EmptyState title="No figures" description="The map shows no figures beside the route." />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {figures.map((f) => (
            <Card key={f.path} size="sm" className="gap-2">
              <CardContent className="flex flex-col gap-2">
                {f.kind === "image" ? (
                  <img src={f.url} alt={f.fileName} className="aspect-square w-full rounded-md bg-muted object-contain" />
                ) : (
                  <a
                    href={f.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex aspect-square w-full items-center justify-center rounded-md border bg-muted text-xs underline"
                  >
                    Lottie JSON
                  </a>
                )}
                <div className="min-w-0">
                  <div className="truncate font-mono text-xs" title={f.fileName}>
                    {f.fileName}
                  </div>
                  <div className="truncate text-xs text-muted-foreground" title={f.path}>
                    {f.kind === "image" ? "Image" : "Lottie"} · {fmtDate(f.created_at)}
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex items-center justify-end gap-1">
                <div className="flex">
                  <Button size="icon-sm" variant="ghost" aria-label="Open file" nativeButton={false} render={<a href={f.url} target="_blank" rel="noreferrer" />}>
                    <ExternalLinkIcon />
                  </Button>
                  <ConfirmAction
                    trigger={<Trash2Icon />}
                    triggerSize="icon-sm"
                    triggerVariant="ghost"
                    title={`Take ${f.fileName} off the map?`}
                    description="The row and the file in Storage are removed. If the file is still in assets/map, the next figure:sync puts it back."
                    confirmLabel="Delete"
                    action={() => deleteFigure({ path: f.path })}
                  />
                </div>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
