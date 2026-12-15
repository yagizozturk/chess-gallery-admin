/** Turkish formatting; times shown in Europe/Istanbul like the game's week. */
export const TZ = "Europe/Istanbul";

const dateTime = new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, dateStyle: "short", timeStyle: "short" });
const dateOnly = new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, dateStyle: "medium" });
const number = new Intl.NumberFormat("tr-TR");

export function fmtDateTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  return dateTime.format(typeof value === "string" ? new Date(value) : value);
}

export function fmtDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  return dateOnly.format(typeof value === "string" ? new Date(value) : value);
}

export function fmtNumber(value: number | null | undefined, digits = 0): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return digits === 0 ? number.format(Math.round(value)) : value.toLocaleString("tr-TR", { maximumFractionDigits: digits });
}

export function fmtDuration(ms: number | null | undefined): string {
  if (ms === null || ms === undefined) return "—";
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s} sn`;
  const m = Math.floor(s / 60);
  return `${m} dk ${s % 60} sn`;
}

export function shortId(id: string | null | undefined): string {
  return id ? id.slice(0, 8) : "—";
}
