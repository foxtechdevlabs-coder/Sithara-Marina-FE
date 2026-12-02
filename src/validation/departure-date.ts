export const DEPARTURE_DATE_MESSAGE = "Choose a future date: the earliest is tomorrow.";

/**
 * A preferred departure (YYYY-MM-DD) is a real calendar date on or after
 * `earliest` (tomorrow in the marina's time zone, from `tomorrowIn`). Both are
 * plain dates, so comparing the strings compares the days: no time zone shift.
 */
export function isFutureDeparture(date: string, earliest: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  // Rejects dates that don't exist, such as 2026-02-30.
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) return false;
  return date >= earliest;
}
