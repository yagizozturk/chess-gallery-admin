"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { useState } from "react";

import { DataTable, type ServerTableState } from "@/components/data-table/data-table";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { fmtDateTime } from "@/lib/format";
import type { AdminAuditLogRow } from "@/types/proposals";

const TARGET_PATHS: Record<string, string> = {
  user: "/users",
  puzzle: "/puzzles",
  section: "/sections",
  achievement: "/achievements",
};

export function targetHref(type: string | null, id: string | null): string | null {
  if (!type || !id) return null;
  const base = TARGET_PATHS[type];
  return base && /^[0-9a-f-]{36}$/i.test(id) ? `${base}/${id}` : null;
}

function Json({ value }: { value: unknown }) {
  if (value === null || value === undefined) return <p className="text-sm text-muted-foreground">—</p>;
  return <pre className="max-h-96 overflow-auto rounded-md bg-muted p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap break-all">{JSON.stringify(value, null, 2)}</pre>;
}

export function AuditTable({ rows, server, toolbar }: { rows: AdminAuditLogRow[]; server: ServerTableState; toolbar: React.ReactNode }) {
  const [open, setOpen] = useState<AdminAuditLogRow | null>(null);
  const columns: ColumnDef<AdminAuditLogRow>[] = [
    { id: "created_at", header: "Time", enableSorting: false, cell: ({ row }) => <span className="whitespace-nowrap">{fmtDateTime(row.original.created_at)}</span> },
    { id: "actor", header: "Admin", enableSorting: false, cell: ({ row }) => row.original.actor_email ?? <span className="font-mono text-xs">{row.original.actor_id}</span> },
    {
      id: "action",
      header: "Action",
      enableSorting: false,
      cell: ({ row }) => (
        <Badge variant={/delete|ban|reset|revoke|played/.test(row.original.action) ? "destructive" : "outline"} className="font-mono">
          {row.original.action}
        </Badge>
      ),
    },
    {
      id: "target",
      header: "Target",
      enableSorting: false,
      cell: ({ row }) => {
        const href = targetHref(row.original.target_type, row.original.target_id);
        const label = `${row.original.target_type ?? "—"}${row.original.target_id ? ` · ${row.original.target_id.slice(0, 8)}` : ""}`;
        return href ? (
          <Link className="font-mono text-xs hover:underline" href={href} onClick={(e) => e.stopPropagation()}>
            {label}
          </Link>
        ) : (
          <span className="font-mono text-xs">{label}</span>
        );
      },
    },
    { id: "reason", header: "Reason", enableSorting: false, cell: ({ row }) => <span className="line-clamp-2 max-w-sm text-sm">{row.original.reason ?? "—"}</span> },
  ];
  return (
    <>
      <DataTable columns={columns} data={rows} server={server} toolbar={toolbar} emptyText="No audit entries." onRowClick={setOpen} />
      <Sheet open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          {open && (
            <>
              <SheetHeader>
                <SheetTitle className="font-mono">{open.action}</SheetTitle>
                <SheetDescription>
                  {fmtDateTime(open.created_at)} · {open.actor_email ?? open.actor_id}
                </SheetDescription>
              </SheetHeader>
              <div className="flex flex-col gap-4 px-4 pb-6 text-sm">
                <div>
                  <p className="font-medium">Target</p>
                  <p className="font-mono text-xs">
                    {open.target_type ?? "—"} {open.target_id ?? ""}
                  </p>
                </div>
                <div>
                  <p className="font-medium">Reason</p>
                  <p>{open.reason ?? "—"}</p>
                </div>
                <div>
                  <p className="mb-1 font-medium">Before</p>
                  <Json value={open.before} />
                </div>
                <div>
                  <p className="mb-1 font-medium">After</p>
                  <Json value={open.after} />
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
