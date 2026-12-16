import type { Metadata } from "next";

import { UsersTable } from "@/app/(panel)/users/users-table";
import { ClearFilters, UrlSearch, UrlSelect } from "@/components/data-table/url-filters";
import { PageHeader } from "@/components/page-header";
import { requireAdmin } from "@/lib/auth";
import { fmtNumber } from "@/lib/format";
import { pageOf, sortOf, str } from "@/lib/search-params";
import { listUsers, USER_SORTS } from "@/lib/users/queries";

export const metadata: Metadata = { title: "Users" };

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
        title="Users"
        description={`${fmtNumber(total)} players${showAdmins ? " (admins included)" : ", admins hidden"}. Players sign in anonymously; those who link Apple show as "linked".`}
      />
      <UsersTable
        rows={rows}
        server={{ page, pageSize: PAGE_SIZE, total, sort: sort.raw }}
        toolbar={
          <>
            <UrlSearch placeholder="Display name or user id…" />
            <UrlSelect
              name="status"
              label="Status"
              options={[
                { value: "banned", label: "Banned" },
                { value: "anonymous", label: "Anonymous" },
                { value: "linked", label: "Linked account" },
                { value: "not_onboarded", label: "Not onboarded" },
              ]}
            />
            <UrlSelect name="admins" label="Admins" allLabel="Hidden" options={[{ value: "show", label: "Show" }]} />
            <ClearFilters names={["q", "status", "admins"]} />
          </>
        }
      />
    </>
  );
}
