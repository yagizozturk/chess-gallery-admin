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
  { value: "theme", label: "Tema" },
  { value: "achievement", label: "Başarım" },
  { value: "user", label: "Kullanıcı" },
  { value: "settings", label: "Ayarlar" },
];
const TARGET_TYPES = ["section", "puzzle", "theme", "achievement", "user", "game_setting"];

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
        description={`${fmtNumber(total)} kayıt. Silme, coin düzeltme, yetki, engelleme, sıfırlama, içe aktarma ve diğer yazmalar; satıra tıklayınca önceki/sonraki değerler.`}
      />
      {pendingImport > 0 && <ImportStorageAudit pending={pendingImport} />}
      {source === "storage" && (
        <FeatureNotice feature="auditTable">
          Şimdilik kayıtlar Storage&apos;daki <code className="font-mono text-xs">admin-audit</code> bucket&apos;ında JSON dosyası olarak tutuluyor; filtreleme son 2000 kayıt üzerinde.
        </FeatureNotice>
      )}
      <AuditTable
        rows={rows}
        server={{ page, pageSize: PAGE_SIZE, total }}
        toolbar={
          <>
            <UrlSearch name="target" placeholder="Hedef id (tam)…" />
            <UrlSearch name="actor" placeholder="Admin e-postası…" />
            <UrlSelect name="action" label="İşlem" options={ACTION_GROUPS} />
            <UrlSelect name="type" label="Hedef tipi" options={TARGET_TYPES.map((t) => ({ value: t, label: t }))} />
            <ClearFilters names={["target", "actor", "action", "type"]} />
          </>
        }
      />
    </>
  );
}
