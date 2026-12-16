"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { useRouter } from "next/navigation";

import { DataTable, type ServerTableState } from "@/components/data-table/data-table";
import { Badge } from "@/components/ui/badge";
import { fmtDate, fmtNumber, shortId } from "@/lib/format";
import { START_LEVEL_LABELS } from "@/lib/labels";
import type { UserListRow } from "@/lib/users/queries";

export function UserBadges({ auth, bannedAt }: { auth: UserListRow["auth"]; bannedAt: string | null }) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      {auth?.isAdmin && <Badge>Admin</Badge>}
      {(auth?.bannedUntil || bannedAt) && <Badge variant="destructive">Engelli</Badge>}
      {auth && (auth.isAnonymous ? <Badge variant="outline">Anonim</Badge> : <Badge variant="secondary">{auth.providers.filter((p) => p !== "anonymous").join(", ") || "Bağlı"}</Badge>)}
      {!auth && <Badge variant="outline">Auth yok</Badge>}
    </span>
  );
}

export function UsersTable({ rows, server, toolbar }: { rows: UserListRow[]; server: ServerTableState; toolbar: React.ReactNode }) {
  const router = useRouter();
  const columns: ColumnDef<UserListRow>[] = [
    {
      accessorKey: "display_name",
      header: "Oyuncu",
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="font-medium">{row.original.display_name ?? <span className="text-muted-foreground">(adsız)</span>}</span>
          <span className="font-mono text-xs text-muted-foreground">{row.original.auth?.email ?? shortId(row.original.id)}</span>
        </div>
      ),
    },
    { id: "status", header: "Hesap", enableSorting: false, cell: ({ row }) => <UserBadges auth={row.original.auth} bannedAt={row.original.bannedAt} /> },
    {
      id: "level",
      header: "Başlangıç",
      enableSorting: false,
      cell: ({ row }) => (row.original.start_level ? START_LEVEL_LABELS[row.original.start_level] : <span className="text-muted-foreground">onboarding yok</span>),
    },
    { id: "rating", header: "Rating", enableSorting: false, cell: ({ row }) => <span className="tabular-nums">{row.original.rating === null ? "—" : Math.round(row.original.rating)}</span> },
    { id: "coins", header: "Coin", enableSorting: false, cell: ({ row }) => <span className="tabular-nums">{fmtNumber(row.original.coins)}</span> },
    { id: "completed", header: "Açılan kare", enableSorting: false, cell: ({ row }) => <span className="tabular-nums">{fmtNumber(row.original.completed)}</span> },
    { accessorKey: "created_at", header: "Kayıt", cell: ({ row }) => <span className="text-muted-foreground">{fmtDate(row.original.created_at)}</span> },
    {
      id: "last",
      header: "Son giriş",
      enableSorting: false,
      cell: ({ row }) => <span className="text-muted-foreground">{row.original.auth?.lastSignInAt ? fmtDate(row.original.auth.lastSignInAt) : "—"}</span>,
    },
  ];
  return <DataTable columns={columns} data={rows} server={server} toolbar={toolbar} emptyText="Kullanıcı yok." onRowClick={(r) => router.push(`/users/${r.id}`)} />;
}
