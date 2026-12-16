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
      {(auth?.bannedUntil || bannedAt) && <Badge variant="destructive">Banned</Badge>}
      {auth && (auth.isAnonymous ? <Badge variant="outline">Anonymous</Badge> : <Badge variant="secondary">{auth.providers.filter((p) => p !== "anonymous").join(", ") || "Linked"}</Badge>)}
      {!auth && <Badge variant="outline">No auth</Badge>}
    </span>
  );
}

export function UsersTable({ rows, server, toolbar }: { rows: UserListRow[]; server: ServerTableState; toolbar: React.ReactNode }) {
  const router = useRouter();
  const columns: ColumnDef<UserListRow>[] = [
    {
      accessorKey: "display_name",
      header: "Player",
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="font-medium">{row.original.display_name ?? <span className="text-muted-foreground">(unnamed)</span>}</span>
          <span className="font-mono text-xs text-muted-foreground">{row.original.auth?.email ?? shortId(row.original.id)}</span>
        </div>
      ),
    },
    { id: "status", header: "Account", enableSorting: false, cell: ({ row }) => <UserBadges auth={row.original.auth} bannedAt={row.original.bannedAt} /> },
    {
      id: "level",
      header: "Start level",
      enableSorting: false,
      cell: ({ row }) => (row.original.start_level ? START_LEVEL_LABELS[row.original.start_level] : <span className="text-muted-foreground">not onboarded</span>),
    },
    { id: "rating", header: "Rating", enableSorting: false, cell: ({ row }) => <span className="tabular-nums">{row.original.rating === null ? "—" : Math.round(row.original.rating)}</span> },
    { id: "coins", header: "Coins", enableSorting: false, cell: ({ row }) => <span className="tabular-nums">{fmtNumber(row.original.coins)}</span> },
    { id: "completed", header: "Tiles revealed", enableSorting: false, cell: ({ row }) => <span className="tabular-nums">{fmtNumber(row.original.completed)}</span> },
    { accessorKey: "created_at", header: "Joined", cell: ({ row }) => <span className="text-muted-foreground">{fmtDate(row.original.created_at)}</span> },
    {
      id: "last",
      header: "Last sign-in",
      enableSorting: false,
      cell: ({ row }) => <span className="text-muted-foreground">{row.original.auth?.lastSignInAt ? fmtDate(row.original.auth.lastSignInAt) : "—"}</span>,
    },
  ];
  return <DataTable columns={columns} data={rows} server={server} toolbar={toolbar} emptyText="No users." onRowClick={(r) => router.push(`/users/${r.id}`)} />;
}
