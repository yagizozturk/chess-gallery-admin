import type { Metadata } from "next";

import { LeaderboardTable } from "@/app/(panel)/leaderboard/leaderboard-table";
import { UrlSelect } from "@/components/data-table/url-filters";
import { PageHeader } from "@/components/page-header";
import { requireAdmin } from "@/lib/auth";
import { fmtDate, fmtNumber } from "@/lib/format";
import { getLeaderboard, leaderboardWeeks } from "@/lib/leaderboard";
import { str } from "@/lib/search-params";
import { addDays, istanbulDayStart, istanbulWeekStart } from "@/lib/time";

export const metadata: Metadata = { title: "Sıralama" };

const weekLabel = (w: string, current: string) =>
  `${fmtDate(istanbulDayStart(w).toISOString())} – ${fmtDate(istanbulDayStart(addDays(w, 6)).toISOString())}${w === current ? " (bu hafta)" : ""}`;

export default async function LeaderboardPage({ searchParams }: PageProps<"/leaderboard">) {
  await requireAdmin();
  const params = await searchParams;
  const current = istanbulWeekStart();
  const weeks = await leaderboardWeeks(current);
  const period = str(params, "period") === "all" ? "all" : "week";
  const wanted = str(params, "week");
  const week = wanted && weeks.includes(wanted) ? wanted : current;
  const { entries, players } = await getLeaderboard(period === "all" ? null : week, 100);

  return (
    <>
      <PageHeader
        title="Sıralama"
        description={`${period === "all" ? "Tüm zamanlar" : weekLabel(week, current)}: ${fmtNumber(players)} oyuncu coin kazandı, ilk 100 gösteriliyor. Oyundaki gibi ledger toplamı; hafta pazartesi 00:00 (İstanbul) başlar. Adminler hariç.`}
        actions={
          <>
            <UrlSelect
              name="period"
              label="Dönem"
              fallback="week"
              options={[
                { value: "week", label: "Haftalık" },
                { value: "all", label: "Tüm zamanlar" },
              ]}
            />
            {period === "week" && <UrlSelect name="week" label="Hafta" fallback={current} options={weeks.map((w) => ({ value: w, label: weekLabel(w, current) }))} />}
          </>
        }
      />
      <LeaderboardTable entries={entries} />
    </>
  );
}
