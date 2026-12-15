/**
 * Europe/Istanbul days. Türkiye has used a fixed UTC+3 since 2016, so the offset is constant; the
 * database computes the same days with `at time zone 'Europe/Istanbul'`.
 */
const OFFSET_MS = 3 * 60 * 60 * 1000;

/** yyyy-mm-dd of the Istanbul day containing `date`. */
export function istanbulDay(date: Date = new Date()): string {
  return new Date(date.getTime() + OFFSET_MS).toISOString().slice(0, 10);
}

/** UTC instant of 00:00 Istanbul on the given yyyy-mm-dd. */
export function istanbulDayStart(day: string): Date {
  return new Date(new Date(`${day}T00:00:00Z`).getTime() - OFFSET_MS);
}

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Monday 00:00 Istanbul of the week containing `date` (the leaderboard week). */
export function istanbulWeekStart(date: Date = new Date()): string {
  const day = istanbulDay(date);
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  return addDays(day, -((weekday + 6) % 7));
}
