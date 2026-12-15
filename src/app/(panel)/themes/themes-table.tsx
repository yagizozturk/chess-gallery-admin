"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import type { ColumnDef } from "@tanstack/react-table";
import { GitMergeIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { createTheme, deleteTheme, mergeTheme, updateTheme } from "@/app/(panel)/themes/actions";
import { NewTheme } from "@/app/(panel)/themes/schemas";
import { ConfirmAction } from "@/components/confirm-action";
import { DataTable } from "@/components/data-table/data-table";
import { TextField } from "@/components/form-fields";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { fmtNumber } from "@/lib/format";
import { useAction } from "@/lib/use-action";

export type ThemeRow = { id: string; slug: string; title: string; category: string; puzzles: number; created_at: string };

type FormValues = z.input<typeof NewTheme>;

function ThemeDialog({ theme, categories, onClose }: { theme: ThemeRow | "new"; categories: string[]; onClose: () => void }) {
  const isNew = theme === "new";
  const { run, pending } = useAction();
  const form = useForm<FormValues, unknown, z.output<typeof NewTheme>>({
    resolver: zodResolver(NewTheme),
    defaultValues: isNew ? { slug: "", title: "", category: "tactics" } : { slug: theme.slug, title: theme.title, category: theme.category },
  });
  const submit = form.handleSubmit((v) =>
    run(() => (isNew ? createTheme(v) : updateTheme({ id: theme.id, title: v.title, category: v.category })), { onSuccess: onClose }),
  );
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{isNew ? "Yeni tema" : `Temayı düzenle: ${theme.slug}`}</DialogTitle>
            <DialogDescription>
              Uygulama temayı slug ile çevirir; çevirisi olmayan slug için buradaki başlığı gösterir. Bu yüzden slug sonradan değiştirilemez.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup>
            <TextField control={form.control} name="slug" label="Slug" disabled={!isNew} placeholder="back_rank_mate" />
            <TextField control={form.control} name="title" label="Başlık" />
            <TextField control={form.control} name="category" label="Kategori" description={`Var olanlar: ${categories.join(", ")}`} />
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Vazgeç
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Spinner />} Kaydet
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function MergeDialog({ theme, themes, onClose }: { theme: ThemeRow; themes: ThemeRow[]; onClose: () => void }) {
  const [into, setInto] = useState<string>("");
  const items = themes.filter((t) => t.id !== theme.id).map((t) => ({ value: t.id, label: `${t.title} (${t.slug})` }));
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>&quot;{theme.title}&quot; temasını birleştir</DialogTitle>
          <DialogDescription>
            {fmtNumber(theme.puzzles)} puzzle bağlantısı seçilen temaya taşınır (iki tema da varsa yüksek ağırlık kalır), sonra bu tema silinir.
          </DialogDescription>
        </DialogHeader>
        <Field>
          <FieldLabel>Hedef tema</FieldLabel>
          <Select items={items} value={into} onValueChange={(v) => setInto(String(v ?? ""))}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Seç…" />
            </SelectTrigger>
            <SelectContent>
              {items.map((i) => (
                <SelectItem key={i.value} value={i.value}>
                  {i.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Vazgeç
          </Button>
          <ConfirmAction
            trigger="Birleştir"
            triggerVariant="default"
            disabled={!into}
            title="Temalar birleştirilsin mi?"
            description="Bu işlem geri alınamaz."
            confirmLabel="Birleştir"
            requireReason
            action={(reason) => mergeTheme({ id: theme.id, into, reason })}
            onDone={onClose}
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ThemesTable({ themes, categories }: { themes: ThemeRow[]; categories: string[] }) {
  const [editing, setEditing] = useState<ThemeRow | "new" | null>(null);
  const [merging, setMerging] = useState<ThemeRow | null>(null);

  const columns: ColumnDef<ThemeRow>[] = [
    { accessorKey: "title", header: "Başlık" },
    { accessorKey: "slug", header: "Slug", cell: ({ row }) => <span className="font-mono text-xs">{row.original.slug}</span> },
    { accessorKey: "category", header: "Kategori", cell: ({ row }) => <Badge variant="outline">{row.original.category}</Badge> },
    {
      accessorKey: "puzzles",
      header: "Puzzle",
      cell: ({ row }) =>
        row.original.puzzles ? (
          <Link className="tabular-nums underline-offset-2 hover:underline" href={`/puzzles?theme=${row.original.slug}`}>
            {fmtNumber(row.original.puzzles)}
          </Link>
        ) : (
          <span className="text-muted-foreground">0</span>
        ),
    },
    {
      id: "actions",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex justify-end gap-1">
          <Button size="icon-sm" variant="ghost" aria-label="Düzenle" onClick={() => setEditing(row.original)}>
            <PencilIcon />
          </Button>
          <Button size="icon-sm" variant="ghost" aria-label="Birleştir" onClick={() => setMerging(row.original)}>
            <GitMergeIcon />
          </Button>
          <ConfirmAction
            trigger={<Trash2Icon />}
            triggerVariant="ghost"
            triggerSize="icon-sm"
            title={`"${row.original.title}" silinsin mi?`}
            description={
              row.original.puzzles
                ? `${fmtNumber(row.original.puzzles)} puzzle'dan bu tema kaldırılır (puzzle'lar kalır). Bu temanın ağır bastığı puzzle'larda uygulama artık başka bir tema gösterir.`
                : "Hiçbir puzzle bu temayı kullanmıyor."
            }
            confirmLabel="Sil"
            requireReason
            action={(reason) => deleteTheme({ id: row.original.id, reason })}
          />
        </div>
      ),
    },
  ];

  return (
    <>
      <DataTable
        columns={columns}
        data={themes}
        searchPlaceholder="Tema ara…"
        initialSorting={[{ id: "puzzles", desc: true }]}
        pageSize={25}
        toolbar={
          <Button className="ml-auto" size="sm" onClick={() => setEditing("new")}>
            <PlusIcon /> Yeni tema
          </Button>
        }
      />
      {editing && <ThemeDialog theme={editing} categories={categories} onClose={() => setEditing(null)} />}
      {merging && <MergeDialog theme={merging} themes={themes} onClose={() => setMerging(null)} />}
    </>
  );
}
