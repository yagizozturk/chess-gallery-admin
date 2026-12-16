"use client";

import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon, SearchIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { DataTablePagination } from "@/components/data-table/pagination";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export type ServerTableState = {
  /** 0-based page. */
  page: number;
  pageSize: number;
  total: number;
  /** "column" or "-column" (descending). */
  sort?: string;
};

/**
 * shadcn DataTable on TanStack Table.
 *   client mode (no `server`): sorting, global search and paging in the browser, for small lists.
 *   server mode (`server`): rows are one page fetched by a server component; sorting and paging change
 *   the URL (?page=, ?sort=) and the page fetches again.
 */
export function DataTable<TData, TValue>({
  columns,
  data,
  server,
  searchPlaceholder,
  toolbar,
  emptyText = "No records.",
  initialSorting = [],
  pageSize = 20,
  onRowClick,
  rowClassName,
}: {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  server?: ServerTableState;
  searchPlaceholder?: string;
  toolbar?: React.ReactNode;
  emptyText?: string;
  initialSorting?: SortingState;
  pageSize?: number;
  onRowClick?: (row: TData) => void;
  rowClassName?: (row: TData) => string | undefined;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [sorting, setSorting] = useState<SortingState>(initialSorting);
  const [globalFilter, setGlobalFilter] = useState("");

  const serverSorting: SortingState = server?.sort
    ? [{ id: server.sort.replace(/^-/, ""), desc: server.sort.startsWith("-") }]
    : [];

  const setUrl = (changes: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === "") params.delete(key);
      else params.set(key, value);
    }
    router.push(`${pathname}?${params.toString()}`);
  };

  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Table is not compiler-memoizable
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    ...(server
      ? {
          manualPagination: true,
          manualSorting: true,
          pageCount: Math.max(1, Math.ceil(server.total / server.pageSize)),
          state: { sorting: serverSorting, pagination: { pageIndex: server.page, pageSize: server.pageSize } },
          onSortingChange: (updater) => {
            const next = typeof updater === "function" ? updater(serverSorting) : updater;
            const first = next[0];
            setUrl({ sort: first ? `${first.desc ? "-" : ""}${first.id}` : null, page: null });
          },
        }
      : {
          getSortedRowModel: getSortedRowModel(),
          getFilteredRowModel: getFilteredRowModel(),
          getPaginationRowModel: getPaginationRowModel(),
          onSortingChange: setSorting,
          onGlobalFilterChange: setGlobalFilter,
          state: { sorting, globalFilter },
          initialState: { pagination: { pageSize } },
        }),
  });

  return (
    <div className="flex flex-col gap-3">
      {(toolbar || (!server && searchPlaceholder)) && (
        <div className="flex flex-wrap items-center gap-2">
          {!server && searchPlaceholder && (
            <div className="relative w-full max-w-xs">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={globalFilter}
                onChange={(e) => setGlobalFilter(e.target.value)}
                placeholder={searchPlaceholder}
                className="pl-8"
              />
            </div>
          )}
          {toolbar}
        </div>
      )}
      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const sorted = header.column.getIsSorted();
                  const content = header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext());
                  return (
                    <TableHead key={header.id} style={{ width: header.column.columnDef.size !== 150 ? header.column.columnDef.size : undefined }}>
                      {canSort ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="-ml-2 h-7"
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          {content}
                          {sorted === "asc" ? <ArrowUpIcon /> : sorted === "desc" ? <ArrowDownIcon /> : <ArrowUpDownIcon className="opacity-40" />}
                        </Button>
                      ) : (
                        content
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  className={cn(onRowClick && "cursor-pointer", rowClassName?.(row.original))}
                  onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">
                  {emptyText}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      {server ? (
        <DataTablePagination
          page={server.page}
          pageCount={Math.max(1, Math.ceil(server.total / server.pageSize))}
          total={server.total}
          onPage={(page) => setUrl({ page: page === 0 ? null : String(page + 1) })}
        />
      ) : (
        table.getPageCount() > 1 && (
          <DataTablePagination
            page={table.getState().pagination.pageIndex}
            pageCount={table.getPageCount()}
            total={table.getFilteredRowModel().rows.length}
            onPage={(page) => table.setPageIndex(page)}
          />
        )
      )}
    </div>
  );
}
