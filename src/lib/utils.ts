/**
 * A month as it's printed on the pages: '2026-02' (or a Date) reads as 'Feb 2026'
 */
export function formatMonth(value: string | Date): string {
  const date = value instanceof Date ? value : /^\d{4}-\d{2}$/.test(value) ? new Date(`${value}-01`) : undefined;
  return date ? date.toLocaleString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' }) : String(value);
}
