/** How long a warranty lasts, and the day it ends. */

/** The server's own month arithmetic (addMonths in context.ts, which screens may not import), so the day shown is the day saved. */
export function endDay(start: string, months: number): string {
  const [y, m, d] = start.split("-").map(Number);
  const last = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + months, Math.min(d, last))).toISOString().slice(0, 10);
}

export const QUICK_YEARS = [1, 2, 3, 5, 7, 10];
