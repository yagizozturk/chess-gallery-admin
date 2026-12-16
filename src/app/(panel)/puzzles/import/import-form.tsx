"use client";

import { FileUpIcon, InfoIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { previewImport, runImport } from "@/app/(panel)/puzzles/actions";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { fmtNumber } from "@/lib/format";
import { PUZZLE_TYPE_LABELS, PUZZLE_TYPES } from "@/lib/labels";
import type { ImportSummary } from "@/lib/lichess/import";
import { useAction } from "@/lib/use-action";

const MAX_MB = 50;

type Options = { minRating: string; maxRating: string; minPopularity: string; minPlays: string; limit: string; ids: string; type: string };
const DEFAULTS: Options = { minRating: "600", maxRating: "2600", minPopularity: "85", minPlays: "500", limit: "300", ids: "", type: "tactic" };

export function ImportForm() {
  const [file, setFile] = useState<File | null>(null);
  const [options, setOptions] = useState<Options>(DEFAULTS);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [previewKey, setPreviewKey] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const { run, pending } = useAction();
  const key = JSON.stringify({ name: file?.name, size: file?.size, options });
  const stale = previewKey !== key;
  const tooBig = file ? file.size > MAX_MB * 1024 * 1024 : false;

  const formData = () => {
    const fd = new FormData();
    fd.set("file", file!);
    for (const [k, v] of Object.entries(options)) fd.set(k, v);
    return fd;
  };
  const set = (k: keyof Options) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setOptions((o) => ({ ...o, [k]: e.target.value }));

  const preview = () =>
    run(() => previewImport(formData()), {
      refresh: false,
      onSuccess: (data) => {
        setSummary(data ?? null);
        setPreviewKey(key);
        setDone(null);
      },
    });
  const commit = () =>
    run(() => runImport(formData()), {
      onSuccess: (data) => {
        setSummary(data ?? null);
        setDone(`${data?.toInsert ?? 0} puzzles added.`);
        setPreviewKey(null);
      },
    });

  return (
    <div className="grid gap-4 xl:grid-cols-[24rem_minmax(0,1fr)]">
      <Card className="h-fit">
        <CardHeader>
          <CardTitle>File and filters</CardTitle>
          <CardDescription>
            Lichess puzzle database (lichess_db_puzzle.csv). The full file is ~1 GB; upload a decompressed (.csv) chunk of at most {MAX_MB} MB, e.g.{" "}
            <code className="text-xs">zstd -dc lichess_db_puzzle.csv.zst | head -n 200000 &gt; chunk.csv</code>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="file">CSV file</FieldLabel>
              <Input
                id="file"
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => {
                  setFile(e.target.files?.[0] ?? null);
                  setSummary(null);
                }}
              />
              {file && (
                <FieldDescription className={tooBig ? "text-destructive" : undefined}>
                  {file.name} · {(file.size / 1024 / 1024).toFixed(1)} MB{tooBig ? ` — exceeds the ${MAX_MB} MB limit` : ""}
                </FieldDescription>
              )}
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field>
                <FieldLabel htmlFor="minRating">Min rating</FieldLabel>
                <Input id="minRating" type="number" value={options.minRating} onChange={set("minRating")} />
              </Field>
              <Field>
                <FieldLabel htmlFor="maxRating">Max rating</FieldLabel>
                <Input id="maxRating" type="number" value={options.maxRating} onChange={set("maxRating")} />
              </Field>
              <Field>
                <FieldLabel htmlFor="minPopularity">Min popularity</FieldLabel>
                <Input id="minPopularity" type="number" value={options.minPopularity} onChange={set("minPopularity")} />
              </Field>
              <Field>
                <FieldLabel htmlFor="minPlays">Min plays</FieldLabel>
                <Input id="minPlays" type="number" value={options.minPlays} onChange={set("minPlays")} />
              </Field>
              <Field>
                <FieldLabel htmlFor="limit">Max puzzles</FieldLabel>
                <Input id="limit" type="number" value={options.limit} onChange={set("limit")} />
              </Field>
              <Field>
                <FieldLabel htmlFor="type">Type</FieldLabel>
                <Select
                  items={PUZZLE_TYPES.map((t) => ({ value: t, label: PUZZLE_TYPE_LABELS[t] }))}
                  value={options.type}
                  onValueChange={(v) => setOptions((o) => ({ ...o, type: String(v ?? "tactic") }))}
                >
                  <SelectTrigger id="type" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PUZZLE_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {PUZZLE_TYPE_LABELS[t]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="ids">Only these Lichess ids (optional)</FieldLabel>
              <Textarea id="ids" rows={3} value={options.ids} onChange={set("ids")} placeholder="00sHx 00sJ9 …" />
              <FieldDescription>Separate with spaces, commas or new lines. If filled, only these are taken; the other filters still apply.</FieldDescription>
            </Field>
            <FieldDescription>
              The limit is spread evenly across the rating range in 100-point bands (same as import-lichess.ts in chess-gallery). Existing puzzles
              are skipped; ids are generated with the same UUIDv5 rule.
            </FieldDescription>
            <Button type="button" onClick={preview} disabled={!file || tooBig || pending}>
              {pending ? <Spinner /> : <FileUpIcon />} Preview
            </Button>
          </FieldGroup>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-4">
        {done && (
          <Alert>
            <InfoIcon />
            <AlertTitle>Import finished</AlertTitle>
            <AlertDescription>
              {done}{" "}
              <Link className="underline" href="/puzzles?sort=-created_at">
                Recently added
              </Link>
            </AlertDescription>
          </Alert>
        )}
        {!summary ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">Choose a file and preview it to see what will be added before importing.</CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>{done ? "Result" : "Preview"}</CardTitle>
              <CardDescription>
                {fmtNumber(summary.lines)} lines read
                {summary.unreadable ? `, ${fmtNumber(summary.unreadable)} unreadable` : ""} · {fmtNumber(summary.matchedFilters)} match the filters · selected{" "}
                {fmtNumber(summary.selected)}
                {summary.ratingMin !== null ? ` (rating ${summary.ratingMin}–${summary.ratingMax})` : ""}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-wrap gap-2">
                <Badge>{fmtNumber(summary.toInsert)} new</Badge>
                <Badge variant="outline">{fmtNumber(summary.existing)} already exist (will be skipped)</Badge>
                <Badge variant="outline">{fmtNumber(summary.newThemes.length)} new themes</Badge>
                {summary.invalid.map((i) => (
                  <Badge key={i.reason} variant="destructive">
                    {fmtNumber(i.count)} invalid: {i.reason}
                  </Badge>
                ))}
              </div>
              {summary.missingIds.length > 0 && (
                <p className="text-sm text-muted-foreground">
                  Ids not found in the file: <span className="font-mono">{summary.missingIds.join(" ")}</span>
                </p>
              )}
              {summary.newThemes.length > 0 && (
                <p className="text-sm text-muted-foreground">New themes: {summary.newThemes.map((t) => `${t.title} (${t.category})`).join(", ")}</p>
              )}
              <div className="overflow-hidden rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Lichess id</TableHead>
                      <TableHead>Rating</TableHead>
                      <TableHead>Popularity</TableHead>
                      <TableHead>Plays</TableHead>
                      <TableHead>Moves</TableHead>
                      <TableHead>Themes</TableHead>
                      <TableHead />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {summary.sample.map((p) => (
                      <TableRow key={p.sourceId}>
                        <TableCell className="font-mono">{p.sourceId}</TableCell>
                        <TableCell className="tabular-nums">{p.rating}</TableCell>
                        <TableCell className="tabular-nums">{p.popularity}</TableCell>
                        <TableCell className="tabular-nums">{fmtNumber(p.nbPlays)}</TableCell>
                        <TableCell className="tabular-nums">{p.moves}</TableCell>
                        <TableCell className="max-w-xs truncate text-xs text-muted-foreground">{p.themes.join(", ")}</TableCell>
                        <TableCell>{p.exists && <Badge variant="outline">exists</Badge>}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {summary.selected > summary.sample.length && (
                <p className="text-xs text-muted-foreground">Showing the first {summary.sample.length}.</p>
              )}
              {!done && (
                <div className="flex items-center justify-end gap-2">
                  {stale && <span className="text-sm text-muted-foreground">The file or filters changed; preview again first.</span>}
                  <Button onClick={commit} disabled={pending || stale || summary.toInsert === 0}>
                    {pending && <Spinner />} Import {fmtNumber(summary.toInsert)} puzzles
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
