"use client";

import { CopyIcon, InfoIcon, PencilIcon, PlusIcon, Trash2Icon, TriangleAlertIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { deleteDescription, upsertDescription } from "@/app/(panel)/sections/actions";
import { DESCRIPTION_MAX } from "@/app/(panel)/sections/schemas";
import { ConfirmAction } from "@/components/confirm-action";
import { EmptyState } from "@/components/states";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/lib/use-action";

type Description = { locale: string; description: string };

/** The entry for this painting in chess-gallery's assets/map/painting-descriptions.json. */
function jsonEntry(title: string, descriptions: Description[]): string {
  const texts = Object.fromEntries(descriptions.map((d) => [d.locale, d.description]));
  return `${JSON.stringify(title)}: ${JSON.stringify(descriptions.length ? texts : null, null, 2)}`;
}

export function DescriptionsPanel({
  sectionId,
  paintingId,
  paintingTitle,
  descriptions,
}: {
  sectionId: string;
  paintingId: string;
  paintingTitle: string;
  descriptions: Description[];
}) {
  const [editing, setEditing] = useState<Description | null>(null);
  const [isNew, setIsNew] = useState(false);
  const { run, pending } = useAction();
  const hasEnglish = descriptions.some((d) => d.locale === "en");

  const open = (d: Description | null) => {
    setIsNew(d === null);
    setEditing(d ?? { locale: descriptions.length === 0 ? "en" : "", description: "" });
  };

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(jsonEntry(paintingTitle, descriptions));
      toast.success("JSON entry copied.");
    } catch {
      toast.error("Could not copy to the clipboard.");
    }
  };

  const length = editing?.description.trim().length ?? 0;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="max-w-3xl text-sm text-muted-foreground">
          painting_descriptions: a few sentences about the painting. The player sees them only after the painting is revealed (the map&apos;s
          viewer and the gallery). The app uses the player&apos;s language, then the base language, then en.
        </p>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={copyJson}>
            <CopyIcon /> Copy JSON entry
          </Button>
          <Button size="sm" onClick={() => open(null)}>
            <PlusIcon /> Add language
          </Button>
        </div>
      </div>

      <Alert>
        <InfoIcon />
        <AlertTitle>Keep the game repo in sync</AlertTitle>
        <AlertDescription>
          In chess-gallery, <code>npm run painting-description:sync</code> rewrites the descriptions of every painting listed in{" "}
          <code>assets/map/painting-descriptions.json</code>. After editing here, paste the copied JSON entry into that file, or the next sync
          will undo your change.
        </AlertDescription>
      </Alert>

      {descriptions.length > 0 && !hasEnglish && (
        <Alert variant="destructive">
          <TriangleAlertIcon />
          <AlertTitle>No English description</AlertTitle>
          <AlertDescription>Players whose language is not listed here see no description. The sync script also requires an en text.</AlertDescription>
        </Alert>
      )}

      {descriptions.length === 0 ? (
        <EmptyState title="No description" description="Players see no “About the painting” text for this painting." />
      ) : (
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-24">Language</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="w-24 text-right">Length</TableHead>
                <TableHead className="w-28" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {descriptions.map((d) => (
                <TableRow key={d.locale}>
                  <TableCell className="align-top font-mono">{d.locale}</TableCell>
                  <TableCell className="whitespace-normal">
                    <p className="line-clamp-3 max-w-3xl">{d.description}</p>
                  </TableCell>
                  <TableCell className="text-right align-top tabular-nums text-muted-foreground">{d.description.length}</TableCell>
                  <TableCell className="flex justify-end gap-1">
                    <Button size="icon-sm" variant="ghost" aria-label="Edit" onClick={() => open(d)}>
                      <PencilIcon />
                    </Button>
                    <ConfirmAction
                      trigger={<Trash2Icon />}
                      triggerSize="icon-sm"
                      triggerVariant="ghost"
                      title={`Delete ${d.locale} description?`}
                      confirmLabel="Delete"
                      action={() => deleteDescription({ sectionId, paintingId, locale: d.locale })}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{isNew ? "Add description" : `${editing?.locale} description`}</DialogTitle>
            <DialogDescription>An existing description in the same language is overwritten.</DialogDescription>
          </DialogHeader>
          {editing && (
            <form
              id="description-form"
              onSubmit={(e) => {
                e.preventDefault();
                void run(() => upsertDescription({ sectionId, paintingId, ...editing }), { onSuccess: () => setEditing(null) });
              }}
            >
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="d-locale">Language code</FieldLabel>
                  <Input
                    id="d-locale"
                    value={editing.locale}
                    disabled={!isNew}
                    onChange={(e) => setEditing({ ...editing, locale: e.target.value })}
                    placeholder="en"
                  />
                  <FieldDescription>e.g. en, tr or pt-BR.</FieldDescription>
                </Field>
                <Field>
                  <FieldLabel htmlFor="d-text">Description</FieldLabel>
                  <Textarea
                    id="d-text"
                    rows={8}
                    className="max-h-80"
                    value={editing.description}
                    aria-invalid={length > DESCRIPTION_MAX}
                    onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  />
                  <FieldDescription className={length > DESCRIPTION_MAX ? "text-destructive" : undefined}>
                    {length} / {DESCRIPTION_MAX} characters
                  </FieldDescription>
                </Field>
              </FieldGroup>
            </form>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" form="description-form" disabled={pending || length === 0 || length > DESCRIPTION_MAX}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
