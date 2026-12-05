const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Parses a JSON Resume partial date ("YYYY-MM" or "YYYY-MM-DD"). */
function parseYearMonth(iso: string): { year: number; month: number } {
  const [year, month] = iso.split("-").map(Number);
  return { year, month };
}

function formatYearMonth(iso: string): string {
  const { year, month } = parseYearMonth(iso);
  return `${MONTHS[month - 1]} ${year}`;
}

/** "Sep 2025 – Dec 2025", or "Jan 2026 – Present" when there is no end date. */
export function formatDateRange(start: string, end?: string): string {
  return `${formatYearMonth(start)} – ${end ? formatYearMonth(end) : "Present"}`;
}

function plural(n: number, unit: string): string {
  return `${n} ${unit}${n === 1 ? "" : "s"}`;
}

/**
 * Length of a role the way LinkedIn counts it: the first and the last month
 * both count, so Sep–Dec is 4 months. An ongoing role runs up to `now`.
 */
export function formatDuration(start: string, end?: string, now: Date = new Date()): string {
  const s = parseYearMonth(start);
  const e = end ? parseYearMonth(end) : { year: now.getFullYear(), month: now.getMonth() + 1 };
  const total = (e.year - s.year) * 12 + (e.month - s.month) + 1;
  const years = Math.floor(total / 12);
  const months = total % 12;
  return [years && plural(years, "yr"), months && plural(months, "mo")].filter(Boolean).join(" ");
}
