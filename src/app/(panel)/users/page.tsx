import type { Metadata } from "next";

import { UsersTable } from "@/app/(panel)/users/users-table";
import { ClearFilters, UrlSearch, UrlSelect } from "@/components/data-table/url-filters";
import { PageHeader } from "@/components/page-header";
import { requireAdmin } from "@/lib/auth";
import { fmtNumber } from "@/lib/format";
import { pageOf, sortOf, str } from "@/lib/search-params";
import { listUsers, USER_SORTS } from "@/lib/users/queries";

export const metadata: Metadata = { title: "Kullanıcılar" };

const PAGE_SIZE = 50;
const STATUSES = ["banned", "anonymous", "linked", "not_onboarded"] as const;

export default async function UsersPage({ searchParams }: PageProps<"/users">) {
  await requireAdmin();
  const params = await searchParams;
  const page = pageOf(params);
  const sort = sortOf(params, USER_SORTS, "-created_at");
  const status = STATUSES.find((s) => s === str(params, "status"));
  const showAdmins = str(params, "admins") === "show";
  const { rows, total } = await listUsers({ page, pageSize: PAGE_SIZE, sort, q: str(params, "q"), showAdmins, status });

  return (
    <>
      <PageHeader
        title="Kullanıcılar"
        description={`${fmtNumber(total)} oyuncu${showAdmins ? " (adminler dahil)" : ", adminler gizli"}. Oyuncular anonim giriş yapar; Apple ile bağlayanlar "bağlı" görünür.`}
      />
      <UsersTable
        rows={rows}
        server={{ page, pageSize: PAGE_SIZE, total, sort: sort.raw }}
        toolbar={
          <>
            <UrlSearch placeholder="Görünen ad ya da kullanıcı id'si…" />
            <UrlSelect
              name="status"
              label="Durum"
              options={[
                { value: "banned", label: "Engelli" },
                { value: "anonymous", label: "Anonim" },
                { value: "linked", label: "Hesap bağlı" },
                { value: "not_onboarded", label: "Onboarding yok" },
              ]}
            />
            <UrlSelect name="admins" label="Adminler" allLabel="Gizli" options={[{ value: "show", label: "Göster" }]} />
            <ClearFilters names={["q", "status", "admins"]} />
          </>
        }
      />
    </>
  );
}
