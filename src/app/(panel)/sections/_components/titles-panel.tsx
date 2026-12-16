"use client";

import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";

import { deleteTitle, upsertTitle } from "@/app/(panel)/sections/actions";
import { ConfirmAction } from "@/components/confirm-action";
import { EmptyState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAction } from "@/lib/use-action";

type Title = { locale: string; title: string; artist_display: string };

export function TitlesPanel({ sectionId, paintingId, titles }: { sectionId: string; paintingId: string; titles: Title[] }) {
  const [editing, setEditing] = useState<Title | null>(null);
  const [isNew, setIsNew] = useState(false);
  const { run, pending } = useAction();

  const open = (t: Title | null) => {
    setIsNew(t === null);
    setEditing(t ?? { locale: "", title: "", artist_display: "" });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          painting_titles: the name shown to the player when the painting is revealed. The app tries the player&apos;s language, then the base
          language, then en, and finally the painting&apos;s default title.
        </p>
        <Button size="sm" onClick={() => open(null)}>
          <PlusIcon /> Add language
        </Button>
      </div>
      {titles.length === 0 ? (
        <EmptyState title="No per-language titles" description="Players see the default title." />
      ) : (
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Language</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Artist (display)</TableHead>
                <TableHead className="w-28" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {titles.map((t) => (
                <TableRow key={t.locale}>
                  <TableCell className="font-mono">{t.locale}</TableCell>
                  <TableCell>{t.title}</TableCell>
                  <TableCell>{t.artist_display}</TableCell>
                  <TableCell className="flex justify-end gap-1">
                    <Button size="icon-sm" variant="ghost" aria-label="Edit" onClick={() => open(t)}>
                      <PencilIcon />
                    </Button>
                    <ConfirmAction
                      trigger={<Trash2Icon />}
                      triggerSize="icon-sm"
                      triggerVariant="ghost"
                      title={`Delete ${t.locale} title?`}
                      confirmLabel="Delete"
                      action={() => deleteTitle({ sectionId, paintingId, locale: t.locale })}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{isNew ? "Add language" : `${editing?.locale} title`}</DialogTitle>
            <DialogDescription>An existing entry with the same language code is overwritten.</DialogDescription>
          </DialogHeader>
          {editing && (
            <form
              id="title-form"
              onSubmit={(e) => {
                e.preventDefault();
                void run(() => upsertTitle({ sectionId, paintingId, ...editing }), { onSuccess: () => setEditing(null) });
              }}
            >
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="t-locale">Language code</FieldLabel>
                  <Input id="t-locale" value={editing.locale} disabled={!isNew} onChange={(e) => setEditing({ ...editing, locale: e.target.value })} placeholder="tr" />
                  <FieldDescription>e.g. en, tr or pt-BR.</FieldDescription>
                </Field>
                <Field>
                  <FieldLabel htmlFor="t-title">Title</FieldLabel>
                  <Input id="t-title" value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="t-artist">Artist (display)</FieldLabel>
                  <Input id="t-artist" value={editing.artist_display} onChange={(e) => setEditing({ ...editing, artist_display: e.target.value })} />
                </Field>
              </FieldGroup>
            </form>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" form="title-form" disabled={pending}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
