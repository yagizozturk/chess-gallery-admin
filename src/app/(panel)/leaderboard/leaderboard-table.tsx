"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { useRouter } from "next/navigation";

import { DataTable } from "@/components/data-table/data-table";
import { fmtNumber } from "@/lib/format";
import type { LeaderboardEntry } from "@/lib/leaderboard";

export function LeaderboardTable({ entries }: { entries: LeaderboardEntry[] }) {
  const router = useRouter();
  const columns: ColumnDef<LeaderboardEntry>[] = [
    { accessorKey: "rank", header: "Sıra", size: 60, cell: ({ row }) => <span className="font-semibold tabular-nums">{row.original.rank}</span> },
    { accessorKey: "display_name", header: "Oyuncu", cell: ({ row }) => row.original.display_name ?? <span className="text-muted-foreground">(adsız)</span> },
    { accessorKey: "coins", header: "Coin", cell: ({ row }) => <span className="font-semibold tabular-nums">{fmtNumber(row.original.coins)}</span> },
    { accessorKey: "puzzle", header: "Puzzle", cell: ({ row }) => <span className="tabular-nums text-muted-foreground">{fmtNumber(row.original.puzzle)}</span> },
    { accessorKey: "bonus", header: "Bonus ve başarım", cell: ({ row }) => <span className="tabular-nums text-muted-foreground">{fmtNumber(row.original.bonus)}</span> },
    {
      accessorKey: "adjustment",
      header: "Admin düzeltmesi",
      cell: ({ row }) => <span className="tabular-nums text-muted-foreground">{row.original.adjustment ? fmtNumber(row.original.adjustment) : "—"}</span>,
    },
  ];
  return (
    <DataTable
      columns={columns}
      data={entries}
      searchPlaceholder="Oyuncu ara…"
      pageSize={50}
      emptyText="Bu dönemde coin kazanan yok."
      initialSorting={[{ id: "rank", desc: false }]}
      onRowClick={(r) => router.push(`/users/${r.user_id}`)}
    />
  );
}
