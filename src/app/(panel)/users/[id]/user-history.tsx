"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";

import { DataTable } from "@/components/data-table/data-table";
import { Badge } from "@/components/ui/badge";
import { fmtDateTime, fmtDuration, fmtNumber } from "@/lib/format";
import { ATTEMPT_STATUS_LABELS, CURRENCY_REASON_LABELS } from "@/lib/labels";
import type { UserDetail } from "@/lib/users/queries";

type Attempt = UserDetail["attempts"][number];
type Ledger = UserDetail["ledger"][number];
type Guess = UserDetail["guesses"][number];

export function AttemptsTable({ rows, sectionLabel }: { rows: Attempt[]; sectionLabel: Record<string, string> }) {
  const columns: ColumnDef<Attempt>[] = [
    { accessorKey: "created_at", header: "Date", cell: ({ row }) => fmtDateTime(row.original.created_at) },
    {
      id: "where",
      header: "Section / chapter",
      enableSorting: false,
      cell: ({ row }) => (row.original.section_id ? `${sectionLabel[row.original.section_id] ?? "?"} · ${row.original.step}` : "—"),
    },
    {
      id: "puzzle",
      header: "Puzzle",
      enableSorting: false,
      cell: ({ row }) => (
        <Link className="font-mono text-xs hover:underline" href={`/puzzles/${row.original.puzzle_id}`}>
          {row.original.puzzles?.source_id ?? row.original.puzzle_id.slice(0, 8)} ({row.original.puzzles?.rating ?? "?"})
        </Link>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <Badge variant={row.original.status === "completed" ? "default" : row.original.status === "failed" ? "destructive" : "outline"}>
          {ATTEMPT_STATUS_LABELS[row.original.status]}
        </Badge>
      ),
    },
    {
      id: "moves",
      header: "Correct / wrong / hints",
      enableSorting: false,
      cell: ({ row }) => (
        <span className="tabular-nums">
          {row.original.correct_move_count} / {row.original.wrong_move_count} / {row.original.hint_count}
        </span>
      ),
    },
    {
      id: "rating",
      header: "Rating",
      enableSorting: false,
      cell: ({ row }) =>
        row.original.rating_before === null ? (
          "—"
        ) : (
          <span className="tabular-nums">
            {Math.round(row.original.rating_before)} → {row.original.rating_after === null ? "…" : Math.round(row.original.rating_after)}
          </span>
        ),
    },
    { accessorKey: "coins_earned", header: "Coins", cell: ({ row }) => <span className="tabular-nums">{row.original.coins_earned}</span> },
    { id: "duration", header: "Duration", enableSorting: false, cell: ({ row }) => fmtDuration(row.original.duration_ms) },
  ];
  return <DataTable columns={columns} data={rows} emptyText="No attempts." pageSize={25} />;
}

export function LedgerTable({ rows }: { rows: Ledger[] }) {
  const columns: ColumnDef<Ledger>[] = [
    { accessorKey: "created_at", header: "Date", cell: ({ row }) => fmtDateTime(row.original.created_at) },
    {
      accessorKey: "amount",
      header: "Amount",
      cell: ({ row }) => (
        <span className={`tabular-nums font-medium ${row.original.amount < 0 ? "text-destructive" : ""}`}>
          {row.original.amount > 0 ? "+" : ""}
          {fmtNumber(row.original.amount)}
        </span>
      ),
    },
    {
      accessorKey: "reason",
      header: "Reason",
      cell: ({ row }) => <Badge variant="outline">{CURRENCY_REASON_LABELS[row.original.reason as keyof typeof CURRENCY_REASON_LABELS] ?? row.original.reason}</Badge>,
    },
    {
      id: "note",
      header: "Note",
      enableSorting: false,
      cell: ({ row }) => <span className="text-sm text-muted-foreground">{row.original.note ?? "—"}</span>,
    },
  ];
  return <DataTable columns={columns} data={rows} emptyText="No coin transactions." pageSize={25} />;
}

export function GuessesTable({ rows, sectionLabel }: { rows: Guess[]; sectionLabel: Record<string, string> }) {
  const columns: ColumnDef<Guess>[] = [
    { accessorKey: "created_at", header: "Date", cell: ({ row }) => fmtDateTime(row.original.created_at) },
    { id: "section", header: "Section", enableSorting: false, cell: ({ row }) => sectionLabel[row.original.section_id] ?? "?" },
    { accessorKey: "input_text", header: "Input", cell: ({ row }) => <span>&ldquo;{row.original.input_text}&rdquo;</span> },
    { accessorKey: "is_correct", header: "Result", cell: ({ row }) => (row.original.is_correct ? <Badge>Correct</Badge> : <Badge variant="outline">Wrong</Badge>) },
    { accessorKey: "tiles_open", header: "Tiles open", cell: ({ row }) => <span className="tabular-nums">{row.original.tiles_open}</span> },
  ];
  return <DataTable columns={columns} data={rows} emptyText="No guesses." pageSize={25} />;
}
