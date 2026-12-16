import type { Metadata } from "next";

import { LeaderboardTable } from "@/app/(panel)/leaderboard/leaderboard-table";
import { UrlSelect } from "@/components/data-table/url-filters";
import { PageHeader } from "@/components/page-header";
import { requireAdmin } from "@/lib/auth";
import { fmtDate, fmtNumber } from "@/lib/format";
import { getLeaderboard, leaderboardWeeks } from "@/lib/leaderboard";
import { str } from "@/lib/search-params";
import { addDays, istanbulDayStart, istanbulWeekStart } from "@/lib/time";

export const metadata: Metadata = { title: "Leaderboard" };

const weekLabel = (w: string, current: string) =>
  `${fmtDate(istanbulDayStart(w).toISOString())} – ${fmtDate(istanbulDayStart(addDays(w, 6)).toISOString())}${w === current ? " (this week)" : ""}`;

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
        title="Leaderboard"
        description={`${period === "all" ? "All time" : weekLabel(week, current)}: ${fmtNumber(players)} players earned coins, showing the top 100. Ledger total as in the game; the week starts Monday 00:00 (Istanbul time). Admins excluded.`}
        actions={
          <>
            <UrlSelect
              name="period"
              label="Period"
              fallback="week"
              options={[
                { value: "week", label: "Weekly" },
                { value: "all", label: "All time" },
              ]}
            />
            {period === "week" && <UrlSelect name="week" label="Week" fallback={current} options={weeks.map((w) => ({ value: w, label: weekLabel(w, current) }))} />}
          </>
        }
      />
      <LeaderboardTable entries={entries} />
    </>
  );
}
