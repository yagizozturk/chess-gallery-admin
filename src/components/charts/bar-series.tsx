"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";

/**
 * One measure over categories or days: one hue (chart-1), thin rounded bars, recessive grid, a tooltip
 * on hover, no legend (single series). Callers render a table view next to it where exact numbers matter.
 */
export function BarSeries({
  data,
  xKey,
  yKey,
  label,
  height = 220,
  xFormat = "raw",
}: {
  data: Record<string, string | number>[];
  xKey: string;
  yKey: string;
  label: string;
  height?: number;
  /** How to show x values; a name, not a function, so server components can pass it. */
  xFormat?: "raw" | "day";
}) {
  const xFormatter = xFormat === "day" ? (day: string) => `${day.slice(8, 10)}.${day.slice(5, 7)}` : undefined;
  const config = { [yKey]: { label, color: "var(--chart-1)" } } satisfies ChartConfig;
  return (
    <ChartContainer config={config} className="aspect-auto w-full" style={{ height }}>
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barCategoryGap={2}>
        <CartesianGrid vertical={false} strokeOpacity={0.4} />
        <XAxis
          dataKey={xKey}
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          minTickGap={12}
          tickFormatter={xFormatter}
        />
        <YAxis tickLine={false} axisLine={false} width={36} allowDecimals={false} />
        <ChartTooltip
          cursor={{ fillOpacity: 0.3 }}
          content={<ChartTooltipContent labelFormatter={(value) => (xFormatter ? xFormatter(String(value)) : String(value))} />}
        />
        <Bar dataKey={yKey} fill={`var(--color-${yKey})`} radius={[4, 4, 0, 0]} maxBarSize={28} />
      </BarChart>
    </ChartContainer>
  );
}
