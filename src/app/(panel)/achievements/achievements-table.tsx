"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { PlusIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { AchievementDialog, type AchievementRow } from "@/app/(panel)/achievements/achievement-dialog";
import { DataTable } from "@/components/data-table/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fmtNumber } from "@/lib/format";

export type AchievementListRow = AchievementRow & { earners: number; rule: string | null };

export function AchievementsTable({ rows }: { rows: AchievementListRow[] }) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const columns: ColumnDef<AchievementListRow>[] = [
    {
      accessorKey: "title",
      header: "Başarım",
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="font-medium">{row.original.title}</span>
          <span className="font-mono text-xs text-muted-foreground">{row.original.slug}</span>
        </div>
      ),
    },
    {
      accessorKey: "description",
      header: "Açıklama",
      enableSorting: false,
      cell: ({ row }) => <span className="text-sm text-muted-foreground">{row.original.description ?? "—"}</span>,
    },
    { accessorKey: "coin_reward", header: "Coin", cell: ({ row }) => <span className="tabular-nums">{fmtNumber(row.original.coin_reward)}</span> },
    { accessorKey: "earners", header: "Kazanan", cell: ({ row }) => <span className="tabular-nums">{fmtNumber(row.original.earners)}</span> },
    {
      id: "rule",
      header: "Kural",
      enableSorting: false,
      cell: ({ row }) =>
        row.original.rule ? <Badge variant="secondary">Oyun veriyor</Badge> : <Badge variant="outline">Kural yok (sadece elle)</Badge>,
    },
  ];
  return (
    <>
      <DataTable
        columns={columns}
        data={rows}
        searchPlaceholder="Başarım ara…"
        onRowClick={(r) => router.push(`/achievements/${r.id}`)}
        toolbar={
          <Button className="ml-auto" size="sm" onClick={() => setCreating(true)}>
            <PlusIcon /> Yeni başarım
          </Button>
        }
      />
      {creating && <AchievementDialog achievement="new" onClose={() => setCreating(false)} />}
    </>
  );
}
