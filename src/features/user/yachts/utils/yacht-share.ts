import type { YachtDetail } from "@/services/user/yachts.service";

/** Search engines show about 160 characters of a description. */
const DESCRIPTION_LIMIT = 160;

type ShareFacts = Pick<
  YachtDetail,
  "name" | "type" | "capacity" | "suites" | "description" | "departure_city" | "cruising_regions"
>;

/** "kochi" → "Kochi": the backend stores some place names in lower case. */
const titleCase = (text: string) =>
  text.replace(/(^|[\s-])\p{L}/gu, (match) => match.toUpperCase());

/** "A, B and C". */
function listOf(items: readonly string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** Cuts at a word boundary, so a description never ends mid-word. */
function clamp(text: string): string {
  if (text.length <= DESCRIPTION_LIMIT) return text;
  const cut = text.slice(0, DESCRIPTION_LIMIT - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,;:.]+$/, "")}…`;
}

/** "Astra One Superyacht Charter from Kochi"; a missing type or city drops its part. */
export function yachtShareTitle(yacht: ShareFacts): string {
  const type = yacht.type?.trim();
  const city = yacht.departure_city?.trim();
  return [yacht.name, type, "Charter", city ? `from ${titleCase(city)}` : null]
    .filter(Boolean)
    .join(" ");
}

/**
 * Built only from the yacht's own data: its suites, capacity, departure city
 * and cruising regions, then its own description when there is room. Nothing
 * is invented; a missing field drops its clause.
 */
export function yachtShareDescription(yacht: ShareFacts): string {
  const suites = yacht.suites
    ? `${yacht.suites} ${yacht.suites === 1 ? "suite" : "suites"} for `
    : "";
  const city = yacht.departure_city?.trim();
  const departing = city ? `, departing ${titleCase(city)}` : "";
  const regions = yacht.cruising_regions.map((region) => region.trim()).filter(Boolean);

  const withRegions = `${yacht.name}: ${suites}up to ${yacht.capacity} guests${departing}${
    regions.length > 0 ? ` for ${listOf(regions)}` : ""
  }.`;
  const withoutRegions = `${yacht.name}: ${suites}up to ${yacht.capacity} guests${departing}.`;
  const own = yacht.description?.trim();

  // The fullest sentence that still leaves room for the yacht's own description.
  for (const facts of [withRegions, withoutRegions]) {
    if (own && `${facts} ${own}`.length <= DESCRIPTION_LIMIT) return `${facts} ${own}`;
  }
  return clamp(withRegions.length <= DESCRIPTION_LIMIT ? withRegions : withoutRegions);
}
