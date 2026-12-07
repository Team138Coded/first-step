/** Whole days from ISO date `a` to ISO date `b` (YYYY-MM-DD), by the calendar, timezone-free. */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}
