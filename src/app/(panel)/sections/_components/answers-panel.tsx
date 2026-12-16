"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { CheckCircle2Icon, PencilIcon, Trash2Icon, XCircleIcon } from "lucide-react";
import { useState } from "react";

import { addAnswers, deleteAnswer, testGuess, updateAnswer } from "@/app/(panel)/sections/actions";
import { ConfirmAction } from "@/components/confirm-action";
import { DataTable } from "@/components/data-table/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/lib/use-action";
import type { AdminTestGuessResult } from "@/types/proposals";

type Answer = { id: string; answer: string; locale: string };

export function AnswersPanel({
  sectionId,
  paintingId,
  answers,
  testEnabled,
  testNotice,
}: {
  sectionId: string;
  paintingId: string;
  answers: Answer[];
  testEnabled: boolean;
  testNotice: React.ReactNode;
}) {
  const [locale, setLocale] = useState("en");
  const [text, setText] = useState("");
  const [editing, setEditing] = useState<Answer | null>(null);
  const [guess, setGuess] = useState("");
  const [result, setResult] = useState<AdminTestGuessResult | null>(null);
  const { run, pending } = useAction();

  const columns: ColumnDef<Answer>[] = [
    { accessorKey: "locale", header: "Language", cell: ({ row }) => <Badge variant="outline">{row.original.locale}</Badge>, size: 80 },
    { accessorKey: "answer", header: "Accepted answer" },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      size: 100,
      cell: ({ row }) => (
        <div className="flex justify-end gap-1">
          <Button size="icon-sm" variant="ghost" aria-label="Edit" onClick={() => setEditing(row.original)}>
            <PencilIcon />
          </Button>
          <ConfirmAction
            trigger={<Trash2Icon />}
            triggerSize="icon-sm"
            triggerVariant="ghost"
            title="Delete answer?"
            description={row.original.answer}
            confirmLabel="Delete"
            action={() => deleteAnswer({ sectionId, id: row.original.id })}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
      <DataTable
        columns={columns}
        data={answers}
        searchPlaceholder="Search answers…"
        emptyText="No accepted answers: nobody can guess this painting."
        initialSorting={[{ id: "locale", desc: false }]}
      />
      <div className="flex flex-col gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Add answers</CardTitle>
            <CardDescription>
              One answer per line. Matching ignores case, accents, punctuation and leading articles, and tolerates a few typos;
              it also handles possessive suffixes for tr answers and sound-alike spellings for en answers.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void run(() => addAnswers({ sectionId, paintingId, locale, answers: text }), { onSuccess: () => setText("") });
              }}
            >
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="a-locale">Language</FieldLabel>
                  <Input id="a-locale" value={locale} onChange={(e) => setLocale(e.target.value)} placeholder="en" />
                  <FieldDescription>en, tr, nl, fr…</FieldDescription>
                </Field>
                <Field>
                  <FieldLabel htmlFor="a-text">Answers</FieldLabel>
                  <Textarea id="a-text" rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder={"Girl with a Pearl Earring\nGirl with a Turban"} />
                </Field>
                <Button type="submit" disabled={pending || !text.trim()}>
                  Add
                </Button>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Guess test</CardTitle>
            <CardDescription>Would this be accepted if a player typed it? (Uses the game&apos;s own matching.)</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {testEnabled ? (
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void run(() => testGuess({ paintingId, text: guess }), { refresh: false, onSuccess: (d) => setResult(d ?? null) });
                }}
              >
                <Input value={guess} onChange={(e) => setGuess(e.target.value)} placeholder="girl with a pearl earring" />
                <Button type="submit" variant="outline" disabled={pending || !guess.trim()}>
                  Test
                </Button>
              </form>
            ) : (
              testNotice
            )}
            {result && (
              <div className="flex items-center gap-2 text-sm">
                {result.accepted ? <CheckCircle2Icon className="size-4 text-green-600" /> : <XCircleIcon className="size-4 text-destructive" />}
                {result.accepted ? "Accepted" : "Not accepted"} · normalized: <code>{result.normalized}</code>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit answer</DialogTitle>
          </DialogHeader>
          {editing && (
            <form
              id="answer-form"
              onSubmit={(e) => {
                e.preventDefault();
                void run(() => updateAnswer({ sectionId, ...editing }), { onSuccess: () => setEditing(null) });
              }}
            >
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="e-locale">Language</FieldLabel>
                  <Input id="e-locale" value={editing.locale} onChange={(e) => setEditing({ ...editing, locale: e.target.value })} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="e-answer">Answer</FieldLabel>
                  <Input id="e-answer" value={editing.answer} onChange={(e) => setEditing({ ...editing, answer: e.target.value })} />
                </Field>
              </FieldGroup>
            </form>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" form="answer-form" disabled={pending}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
