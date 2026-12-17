import type { Metadata } from "next";

import { AuditTable } from "@/app/(panel)/audit/audit-table";
import { ImportStorageAudit } from "@/app/(panel)/audit/import-button";
import { ClearFilters, UrlSearch, UrlSelect } from "@/components/data-table/url-filters";
import { FeatureNotice } from "@/components/feature-notice";
import { PageHeader } from "@/components/page-header";
import { listAudit, pendingStorageAudit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { fmtNumber } from "@/lib/format";
import { pageOf, str } from "@/lib/search-params";

export const metadata: Metadata = { title: "Audit log" };

const PAGE_SIZE = 50;
const ACTION_GROUPS = [
  { value: "section", label: "Section" },
  { value: "chapter", label: "Chapter" },
  { value: "puzzle", label: "Puzzle" },
  { value: "theme", label: "Theme" },
  { value: "achievement", label: "Achievement" },
  { value: "user", label: "User" },
  { value: "settings", label: "Settings" },
  { value: "figure", label: "Map figure" },
];
const TARGET_TYPES = ["section", "puzzle", "theme", "achievement", "user", "game_setting", "map_figure"];

export default async function AuditPage({ searchParams }: PageProps<"/audit">) {
  await requireAdmin();
  const params = await searchParams;
  const page = pageOf(params);
  const pendingImport = await pendingStorageAudit();
  const { rows, total, source } = await listAudit({
    page,
    pageSize: PAGE_SIZE,
    action: str(params, "action"),
    targetType: str(params, "type"),
    targetId: str(params, "target"),
    actor: str(params, "actor"),
  });

  return (
    <>
      <PageHeader
        title="Audit log"
        description={`${fmtNumber(total)} entries. Deletes, coin adjustments, permissions, bans, resets, imports and other writes; click a row to see before/after values.`}
      />
      {pendingImport > 0 && <ImportStorageAudit pending={pendingImport} />}
      {source === "storage" && (
        <FeatureNotice feature="auditTable">
          For now, entries are stored as JSON files in the <code className="font-mono text-xs">admin-audit</code> Storage bucket; filtering covers the latest 2000 entries.
        </FeatureNotice>
      )}
      <AuditTable
        rows={rows}
        server={{ page, pageSize: PAGE_SIZE, total }}
        toolbar={
          <>
            <UrlSearch name="target" placeholder="Target id (exact)…" />
            <UrlSearch name="actor" placeholder="Admin email…" />
            <UrlSelect name="action" label="Action" options={ACTION_GROUPS} />
            <UrlSelect name="type" label="Target type" options={TARGET_TYPES.map((t) => ({ value: t, label: t }))} />
            <ClearFilters names={["target", "actor", "action", "type"]} />
          </>
        }
      />
    </>
  );
}
