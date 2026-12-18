/* COL helpers. Content stays in content/site.ts → `columns`; this file only
   orders it and derives what can be computed from it (never new text). */

import { columns, type ColumnItem } from "@/content/site";

/** Newest first. ISO dates sort correctly as strings; id breaks ties so the
 *  order is stable when two columns share a day. */
export function sortedColumns(): ColumnItem[] {
  return [...columns.items].sort((a, b) =>
    a.date === b.date ? a.id.localeCompare(b.id) : b.date.localeCompare(a.date),
  );
}

export function getColumn(slug: string): ColumnItem | undefined {
  return columns.items.find((c) => c.slug === slug);
}

/** Older and newer neighbour in the newest-first list. */
export function columnNeighbours(slug: string): {
  older: ColumnItem | null;
  newer: ColumnItem | null;
} {
  const list = sortedColumns();
  const i = list.findIndex((c) => c.slug === slug);
  if (i < 0) return { older: null, newer: null };
  return {
    newer: i > 0 ? list[i - 1] : null,
    older: i < list.length - 1 ? list[i + 1] : null,
  };
}

/** Same format as NEWS: "18. 12. 2026." */
export function formatColumnDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}. ${m}. ${y}.`;
}

/** A plain-text description for metadata: the opening paragraph, cut on a
 *  word boundary. Derived from the column itself, so nothing is invented. */
export function columnDescription(item: ColumnItem, max = 160): string {
  const first = item.body[0] ?? "";
  if (first.length <= max) return first;
  const cut = first.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > 0 ? lastSpace : max).replace(/[,;:]$/, "")}…`;
}
