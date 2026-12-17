"use client";

import { CopyIcon, InfoIcon, PencilIcon, PlusIcon, Trash2Icon, TriangleAlertIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { ConfirmAction } from "@/components/confirm-action";
import { EmptyState } from "@/components/states";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import type { ActionResult } from "@/lib/action";
import { useAction } from "@/lib/use-action";

export type LocalizedText = { locale: string; text: string };

/**
 * One text per language, kept in a table the game fills from a hand-edited JSON file by a sync script
 * (painting_descriptions, section_names). The JSON entry is keyed by the painting's title.
 */
export function LocalizedTextPanel({
  noun,
  intro,
  emptyDescription,
  syncCommand,
  jsonFile,
  jsonKey,
  max,
  multiline = false,
  rows,
  save,
  remove,
}: {
  /** "description", "name": used in labels and messages. */
  noun: string;
  intro: ReactNode;
  emptyDescription: string;
  syncCommand: string;
  jsonFile: string;
  jsonKey: string;
  max: number;
  multiline?: boolean;
  rows: LocalizedText[];
  save: (row: LocalizedText) => Promise<ActionResult>;
  remove: (locale: string) => Promise<ActionResult>;
}) {
  const [editing, setEditing] = useState<LocalizedText | null>(null);
  const [isNew, setIsNew] = useState(false);
  const { run, pending } = useAction();
  const hasEnglish = rows.some((r) => r.locale === "en");
  const Noun = noun.charAt(0).toUpperCase() + noun.slice(1);

  const open = (r: LocalizedText | null) => {
    setIsNew(r === null);
    setEditing(r ?? { locale: rows.length === 0 ? "en" : "", text: "" });
  };

  const copyJson = async () => {
    const value = rows.length ? Object.fromEntries(rows.map((r) => [r.locale, r.text])) : null;
    try {
      await navigator.clipboard.writeText(`${JSON.stringify(jsonKey)}: ${JSON.stringify(value, null, multiline ? 2 : undefined)}`);
      toast.success("JSON entry copied.");
    } catch {
      toast.error("Could not copy to the clipboard.");
    }
  };

  const length = editing?.text.trim().length ?? 0;
  const tooLong = length > max;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="max-w-3xl text-sm text-muted-foreground">{intro}</p>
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
          In chess-gallery, <code>{syncCommand}</code> rewrites the {noun}s of every painting listed in <code>{jsonFile}</code>. After editing
          here, paste the copied JSON entry into that file, or the next sync will undo your change.
        </AlertDescription>
      </Alert>

      {rows.length > 0 && !hasEnglish && (
        <Alert variant="destructive">
          <TriangleAlertIcon />
          <AlertTitle>No English {noun}</AlertTitle>
          <AlertDescription>Players whose language is not listed here see none. The sync script also requires an en text.</AlertDescription>
        </Alert>
      )}

      {rows.length === 0 ? (
        <EmptyState title={`No ${noun}`} description={emptyDescription} />
      ) : (
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-24">Language</TableHead>
                <TableHead>{Noun}</TableHead>
                <TableHead className="w-24 text-right">Length</TableHead>
                <TableHead className="w-28" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.locale}>
                  <TableCell className="align-top font-mono">{r.locale}</TableCell>
                  <TableCell className="whitespace-normal">
                    <p className="line-clamp-3 max-w-3xl">{r.text}</p>
                  </TableCell>
                  <TableCell className="text-right align-top text-muted-foreground tabular-nums">{r.text.length}</TableCell>
                  <TableCell className="flex justify-end gap-1">
                    <Button size="icon-sm" variant="ghost" aria-label="Edit" onClick={() => open(r)}>
                      <PencilIcon />
                    </Button>
                    <ConfirmAction
                      trigger={<Trash2Icon />}
                      triggerSize="icon-sm"
                      triggerVariant="ghost"
                      title={`Delete ${r.locale} ${noun}?`}
                      confirmLabel="Delete"
                      action={() => remove(r.locale)}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className={multiline ? "sm:max-w-2xl" : undefined}>
          <DialogHeader>
            <DialogTitle>{isNew ? `Add ${noun}` : `${editing?.locale} ${noun}`}</DialogTitle>
            <DialogDescription>An existing {noun} in the same language is overwritten.</DialogDescription>
          </DialogHeader>
          {editing && (
            <form
              id={`${noun}-form`}
              onSubmit={(e) => {
                e.preventDefault();
                void run(() => save(editing), { onSuccess: () => setEditing(null) });
              }}
            >
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor={`${noun}-locale`}>Language code</FieldLabel>
                  <Input
                    id={`${noun}-locale`}
                    value={editing.locale}
                    disabled={!isNew}
                    onChange={(e) => setEditing({ ...editing, locale: e.target.value })}
                    placeholder="en"
                  />
                  <FieldDescription>e.g. en, tr or pt-BR.</FieldDescription>
                </Field>
                <Field>
                  <FieldLabel htmlFor={`${noun}-text`}>{Noun}</FieldLabel>
                  {multiline ? (
                    <Textarea
                      id={`${noun}-text`}
                      rows={8}
                      className="max-h-80"
                      value={editing.text}
                      aria-invalid={tooLong}
                      onChange={(e) => setEditing({ ...editing, text: e.target.value })}
                    />
                  ) : (
                    <Input
                      id={`${noun}-text`}
                      value={editing.text}
                      aria-invalid={tooLong}
                      onChange={(e) => setEditing({ ...editing, text: e.target.value })}
                    />
                  )}
                  <FieldDescription className={tooLong ? "text-destructive" : undefined}>
                    {length} / {max} characters
                  </FieldDescription>
                </Field>
              </FieldGroup>
            </form>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" form={`${noun}-form`} disabled={pending || length === 0 || tooLong}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
