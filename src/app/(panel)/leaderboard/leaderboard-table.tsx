"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { useRouter } from "next/navigation";

import { DataTable } from "@/components/data-table/data-table";
import { fmtNumber } from "@/lib/format";
import type { LeaderboardEntry } from "@/lib/leaderboard";

export function LeaderboardTable({ entries }: { entries: LeaderboardEntry[] }) {
  const router = useRouter();
  const columns: ColumnDef<LeaderboardEntry>[] = [
    { accessorKey: "rank", header: "Rank", size: 60, cell: ({ row }) => <span className="font-semibold tabular-nums">{row.original.rank}</span> },
    { accessorKey: "display_name", header: "Player", cell: ({ row }) => row.original.display_name ?? <span className="text-muted-foreground">(unnamed)</span> },
    { accessorKey: "coins", header: "Coins", cell: ({ row }) => <span className="font-semibold tabular-nums">{fmtNumber(row.original.coins)}</span> },
    { accessorKey: "puzzle", header: "Puzzle", cell: ({ row }) => <span className="tabular-nums text-muted-foreground">{fmtNumber(row.original.puzzle)}</span> },
    { accessorKey: "bonus", header: "Bonuses & achievements", cell: ({ row }) => <span className="tabular-nums text-muted-foreground">{fmtNumber(row.original.bonus)}</span> },
    {
      accessorKey: "adjustment",
      header: "Admin adjustment",
      cell: ({ row }) => <span className="tabular-nums text-muted-foreground">{row.original.adjustment ? fmtNumber(row.original.adjustment) : "—"}</span>,
    },
  ];
  return (
    <DataTable
      columns={columns}
      data={entries}
      searchPlaceholder="Search players…"
      pageSize={50}
      emptyText="No one earned coins in this period."
      initialSorting={[{ id: "rank", desc: false }]}
      onRowClick={(r) => router.push(`/users/${r.user_id}`)}
    />
  );
}
