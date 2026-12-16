"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { setPuzzlesActive } from "@/app/(panel)/puzzles/actions";
import { DataTable, type ServerTableState } from "@/components/data-table/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { fmtDate, fmtNumber, shortId } from "@/lib/format";
import { PUZZLE_TYPE_LABELS } from "@/lib/labels";
import type { PuzzleListRow } from "@/lib/puzzles/queries";
import { useAction } from "@/lib/use-action";

export function PuzzleTable({ rows, server, toolbar }: { rows: PuzzleListRow[]; server: ServerTableState; toolbar: React.ReactNode }) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const { run, pending } = useAction();
  const pageIds = rows.map((r) => r.id);
  const allOnPage = pageIds.length > 0 && pageIds.every((id) => selected.has(id));

  const toggle = (id: string, on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  const columns: ColumnDef<PuzzleListRow>[] = [
    {
      id: "select",
      enableSorting: false,
      size: 32,
      header: () => (
        <Checkbox
          aria-label="Select all on this page"
          checked={allOnPage}
          onCheckedChange={(on) => setSelected((prev) => new Set(on ? [...prev, ...pageIds] : [...prev].filter((id) => !pageIds.includes(id))))}
        />
      ),
      cell: ({ row }) => (
        <span onClick={(e) => e.stopPropagation()}>
          <Checkbox aria-label="Select" checked={selected.has(row.original.id)} onCheckedChange={(on) => toggle(row.original.id, on === true)} />
        </span>
      ),
    },
    {
      accessorKey: "source_id",
      header: "Source",
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="font-mono text-sm">{row.original.source_id ?? shortId(row.original.id)}</span>
          <span className="text-xs text-muted-foreground">{row.original.source}</span>
        </div>
      ),
    },
    { accessorKey: "rating", header: "Rating", cell: ({ row }) => <span className="tabular-nums">{row.original.rating}</span> },
    {
      accessorKey: "type",
      header: "Type",
      enableSorting: false,
      cell: ({ row }) => <Badge variant="outline">{PUZZLE_TYPE_LABELS[row.original.type]}</Badge>,
    },
    {
      id: "themes",
      header: "Themes",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex max-w-md flex-wrap gap-1">
          {row.original.themes.slice(0, 4).map((t) => (
            <Badge key={t.slug} variant="secondary" title={`weight ${t.weight}`}>
              {t.title}
            </Badge>
          ))}
          {row.original.themes.length > 4 && <span className="text-xs text-muted-foreground">+{row.original.themes.length - 4}</span>}
        </div>
      ),
    },
    { accessorKey: "popularity", header: "Popularity", cell: ({ row }) => <span className="tabular-nums">{row.original.popularity ?? "—"}</span> },
    {
      id: "played",
      header: "Plays",
      enableSorting: false,
      cell: ({ row }) =>
        row.original.attempts ? (
          <span className="tabular-nums">
            {fmtNumber(row.original.attempts)} <span className="text-muted-foreground">({fmtNumber(row.original.solved)} solved)</span>
          </span>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      id: "is_active",
      header: "Status",
      enableSorting: false,
      cell: ({ row }) => (row.original.is_active ? <Badge>Active</Badge> : <Badge variant="outline">Inactive</Badge>),
    },
    { accessorKey: "created_at", header: "Added", cell: ({ row }) => <span className="text-muted-foreground">{fmtDate(row.original.created_at)}</span> },
  ];

  const bulk = (active: boolean) =>
    run(() => setPuzzlesActive({ ids: [...selected], active }), { onSuccess: () => setSelected(new Set()) });

  return (
    <div className="flex flex-col gap-2">
      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-md border bg-muted/40 px-3 py-2 text-sm">
          <span>{selected.size} puzzles selected</span>
          <Button size="sm" variant="outline" disabled={pending} onClick={() => bulk(true)}>
            Activate
          </Button>
          <Button size="sm" variant="outline" disabled={pending} onClick={() => bulk(false)}>
            Deactivate
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
            Clear selection
          </Button>
        </div>
      )}
      <DataTable
        columns={columns}
        data={rows}
        server={server}
        toolbar={toolbar}
        emptyText="No puzzles match the filters."
        onRowClick={(r) => router.push(`/puzzles/${r.id}`)}
        rowClassName={(r) => (r.is_active ? undefined : "opacity-60")}
      />
    </div>
  );
}
