/** Bookings per page in My Bookings. */
export const BOOKINGS_PER_PAGE = 5;

/** How many pages `total` items fill (at least one). */
export const pageCount = (total: number, perPage: number) =>
  Math.max(1, Math.ceil(total / perPage));

/** The items on `page` (from 1) of a list paged in the browser. */
export const pageSlice = <T>(items: readonly T[], page: number, perPage: number): T[] =>
  items.slice((page - 1) * perPage, page * perPage);

/**
 * The page numbers to show: the first, the last, and the pages around the
 * current one, with "gap" where some are skipped. 1 … 4 5 6 … 12
 */
export function pageNumbers(page: number, pages: number): (number | "gap")[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, index) => index + 1);
  const around = [page - 1, page, page + 1].filter((n) => n > 1 && n < pages);
  // Near either end, show a few more so the row keeps the same length.
  if (page <= 3) around.push(2, 3, 4);
  if (page >= pages - 2) around.push(pages - 3, pages - 2, pages - 1);
  const shown = [...new Set([1, ...around, pages])].sort((a, b) => a - b);
  const result: (number | "gap")[] = [];
  shown.forEach((n, index) => {
    const previous = shown[index - 1];
    if (previous !== undefined && n - previous > 1) result.push("gap");
    result.push(n);
  });
  return result;
}
