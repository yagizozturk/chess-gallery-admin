"use client";

import { ChevronLeftIcon, ChevronRightIcon, ChevronsLeftIcon, ChevronsRightIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { fmtNumber } from "@/lib/format";

export function DataTablePagination({
  page,
  pageCount,
  total,
  onPage,
}: {
  page: number;
  pageCount: number;
  total: number;
  onPage: (page: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
      <span>Toplam {fmtNumber(total)} kayıt</span>
      <div className="flex items-center gap-1">
        <span className="mr-2">
          Sayfa {page + 1} / {pageCount}
        </span>
        <Button variant="outline" size="icon-sm" aria-label="İlk sayfa" disabled={page <= 0} onClick={() => onPage(0)}>
          <ChevronsLeftIcon />
        </Button>
        <Button variant="outline" size="icon-sm" aria-label="Önceki sayfa" disabled={page <= 0} onClick={() => onPage(page - 1)}>
          <ChevronLeftIcon />
        </Button>
        <Button variant="outline" size="icon-sm" aria-label="Sonraki sayfa" disabled={page >= pageCount - 1} onClick={() => onPage(page + 1)}>
          <ChevronRightIcon />
        </Button>
        <Button variant="outline" size="icon-sm" aria-label="Son sayfa" disabled={page >= pageCount - 1} onClick={() => onPage(pageCount - 1)}>
          <ChevronsRightIcon />
        </Button>
      </div>
    </div>
  );
}
