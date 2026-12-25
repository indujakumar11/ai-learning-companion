// src/lib/dates.ts - read a date as written. Our invoices put the day before the month.
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

function toIso(year: number, month: number, day: number) {
  const date = new Date(Date.UTC(year, month - 1, day));
  const real = date.getUTCMonth() === month - 1 && date.getUTCDate() === day; // 31 February becomes 3 March
  return real ? date.toISOString().slice(0, 10) : null;
}

export function parseDate(text: string): { iso: string; unclear: boolean } | null {
  const [, y, m, d] = text.match(/^(\d{4})-(\d{2})-(\d{2})$/) ?? [];
  if (y) return result(toIso(+y, +m, +d));

  const [, day, name, year] = text.match(/^(\d{1,2})\.? ([A-Za-z]{3,9})\.? (\d{4})$/) ?? [];
  if (day) return result(toIso(+year, MONTHS.indexOf(name.slice(0, 3).toLowerCase()) + 1, +day));

  const [, a, b, c] = text.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/) ?? [];
  if (a) return result(toIso(+c, +b, +a), +a <= 12 && +a !== +b); // 04/05/2026: 4 May or April 5?
  return null;
}

const result = (iso: string | null, unclear = false) => (iso ? { iso, unclear } : null);
