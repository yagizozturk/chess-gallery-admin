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
        setDone(`${data?.toInsert ?? 0} puzzle eklendi.`);
        setPreviewKey(null);
      },
    });

  return (
    <div className="grid gap-4 xl:grid-cols-[24rem_minmax(0,1fr)]">
      <Card className="h-fit">
        <CardHeader>
          <CardTitle>Dosya ve filtreler</CardTitle>
          <CardDescription>
            Lichess puzzle veritabanı (lichess_db_puzzle.csv). Tüm dosya ~1 GB; en fazla {MAX_MB} MB&apos;lık, açılmış (.csv) bir parça yükle, ör.{" "}
            <code className="text-xs">zstd -dc lichess_db_puzzle.csv.zst | head -n 200000 &gt; parca.csv</code>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="file">CSV dosyası</FieldLabel>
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
                  {file.name} · {(file.size / 1024 / 1024).toFixed(1)} MB{tooBig ? ` — ${MAX_MB} MB sınırını aşıyor` : ""}
                </FieldDescription>
              )}
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field>
                <FieldLabel htmlFor="minRating">Rating en az</FieldLabel>
                <Input id="minRating" type="number" value={options.minRating} onChange={set("minRating")} />
              </Field>
              <Field>
                <FieldLabel htmlFor="maxRating">Rating en çok</FieldLabel>
                <Input id="maxRating" type="number" value={options.maxRating} onChange={set("maxRating")} />
              </Field>
              <Field>
                <FieldLabel htmlFor="minPopularity">Popülerlik en az</FieldLabel>
                <Input id="minPopularity" type="number" value={options.minPopularity} onChange={set("minPopularity")} />
              </Field>
              <Field>
                <FieldLabel htmlFor="minPlays">Oynanma en az</FieldLabel>
                <Input id="minPlays" type="number" value={options.minPlays} onChange={set("minPlays")} />
              </Field>
              <Field>
                <FieldLabel htmlFor="limit">En fazla puzzle</FieldLabel>
                <Input id="limit" type="number" value={options.limit} onChange={set("limit")} />
              </Field>
              <Field>
                <FieldLabel htmlFor="type">Tip</FieldLabel>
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
              <FieldLabel htmlFor="ids">Sadece bu Lichess id&apos;leri (isteğe bağlı)</FieldLabel>
              <Textarea id="ids" rows={3} value={options.ids} onChange={set("ids")} placeholder="00sHx 00sJ9 …" />
              <FieldDescription>Boşluk, virgül ya da satırla ayır. Doluysa sadece bunlar alınır; diğer filtreler yine uygulanır.</FieldDescription>
            </Field>
            <FieldDescription>
              Limit, rating aralığına 100&apos;lük dilimler hâlinde eşit dağıtılır (chess-gallery&apos;deki import-lichess.ts ile aynı). Var olan puzzle&apos;lar
              atlanır; id&apos;ler aynı UUIDv5 kuralıyla üretilir.
            </FieldDescription>
            <Button type="button" onClick={preview} disabled={!file || tooBig || pending}>
              {pending ? <Spinner /> : <FileUpIcon />} Önizle
            </Button>
          </FieldGroup>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-4">
        {done && (
          <Alert>
            <InfoIcon />
            <AlertTitle>İçe aktarma bitti</AlertTitle>
            <AlertDescription>
              {done}{" "}
              <Link className="underline" href="/puzzles?sort=-created_at">
                Son eklenenler
              </Link>
            </AlertDescription>
          </Alert>
        )}
        {!summary ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">Dosyayı seçip önizle: ne ekleneceğini import etmeden görürsün.</CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>{done ? "Sonuç" : "Önizleme"}</CardTitle>
              <CardDescription>
                {fmtNumber(summary.lines)} satır okundu
                {summary.unreadable ? `, ${fmtNumber(summary.unreadable)} okunamadı` : ""} · filtreye uyan {fmtNumber(summary.matchedFilters)} · seçilen{" "}
                {fmtNumber(summary.selected)}
                {summary.ratingMin !== null ? ` (rating ${summary.ratingMin}–${summary.ratingMax})` : ""}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-wrap gap-2">
                <Badge>{fmtNumber(summary.toInsert)} yeni</Badge>
                <Badge variant="outline">{fmtNumber(summary.existing)} zaten var (atlanacak)</Badge>
                <Badge variant="outline">{fmtNumber(summary.newThemes.length)} yeni tema</Badge>
                {summary.invalid.map((i) => (
                  <Badge key={i.reason} variant="destructive">
                    {fmtNumber(i.count)} geçersiz: {i.reason}
                  </Badge>
                ))}
              </div>
              {summary.missingIds.length > 0 && (
                <p className="text-sm text-muted-foreground">
                  Dosyada bulunamayan id&apos;ler: <span className="font-mono">{summary.missingIds.join(" ")}</span>
                </p>
              )}
              {summary.newThemes.length > 0 && (
                <p className="text-sm text-muted-foreground">Yeni temalar: {summary.newThemes.map((t) => `${t.title} (${t.category})`).join(", ")}</p>
              )}
              <div className="overflow-hidden rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Lichess id</TableHead>
                      <TableHead>Rating</TableHead>
                      <TableHead>Popülerlik</TableHead>
                      <TableHead>Oynanma</TableHead>
                      <TableHead>Hamle</TableHead>
                      <TableHead>Temalar</TableHead>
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
                        <TableCell>{p.exists && <Badge variant="outline">var</Badge>}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {summary.selected > summary.sample.length && (
                <p className="text-xs text-muted-foreground">İlk {summary.sample.length} gösteriliyor.</p>
              )}
              {!done && (
                <div className="flex items-center justify-end gap-2">
                  {stale && <span className="text-sm text-muted-foreground">Dosya ya da filtreler değişti; önce yeniden önizle.</span>}
                  <Button onClick={commit} disabled={pending || stale || summary.toInsert === 0}>
                    {pending && <Spinner />} {fmtNumber(summary.toInsert)} puzzle&apos;ı içe aktar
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
