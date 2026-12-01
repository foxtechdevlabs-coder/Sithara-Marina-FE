import {
  formatAmount,
  formatDayMonth,
  formatLongDate,
  formatTimeRange,
  guests,
} from "@/features/user/account/utils/account-format";
import type { Enquiry, Proposal } from "@/services/user/enquiries.service";

/** "20 December 2026", or "20 December – 22 December 2026" for a multi-day charter. */
export function charterDates(first: string, last?: string | null): string {
  if (!last || last === first) return formatLongDate(first);
  return `${first.slice(0, 4) === last.slice(0, 4) ? formatDayMonth(first) : formatLongDate(first)} – ${formatLongDate(last)}`;
}

/** 3 → "3 days". */
export const daysLabel = (days: number) => `${days} ${days === 1 ? "day" : "days"}`;

/** "09:00 – 14:00 each day", "from 09:00 each day", or null when no start was given. */
export function dailyTime(start?: string | null, end?: string | null): string | null {
  if (!start) return null;
  return end ? `${start} – ${end} each day` : `from ${start} each day`;
}

/** "20 – 22 December 2026 · 3 days · 09:00 – 14:00 each day · 10 guests". */
export function enquiryLine(enquiry: Enquiry): string {
  return [
    enquiry.preferred_date ? charterDates(enquiry.preferred_date, enquiry.end_date) : null,
    enquiry.days && enquiry.days > 1 ? daysLabel(enquiry.days) : null,
    dailyTime(enquiry.preferred_start_time, enquiry.preferred_end_time),
    enquiry.guests ? guests(enquiry.guests) : null,
    enquiry.slot_type?.name,
    enquiry.destinations?.length ? enquiry.destinations.join(", ") : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

export const PROPOSAL_STATUS_LABELS: Record<Proposal["status"], string> = {
  draft: "Being prepared",
  sent: "Awaiting your decision",
  accepted: "Accepted",
  rejected: "Declined",
  superseded: "Replaced by a newer proposal",
  expired: "Expired",
};

/** "20 December 2026 · 16:00–18:00 · 8 guests" (a date range and "each day" for several days). */
export const proposalLine = (proposal: Proposal) =>
  proposal.days > 1
    ? `${charterDates(proposal.date, proposal.end_date)} · ${daysLabel(proposal.days)} · ${formatTimeRange(proposal.start_time, proposal.end_time)} each day · ${guests(proposal.guests)}`
    : `${formatLongDate(proposal.date)} · ${formatTimeRange(proposal.start_time, proposal.end_time)} · ${guests(proposal.guests)}`;

/** An add-on's name, with its quantity and, on a multi-day proposal, the days it is for. */
export function addonLabel(addon: Proposal["pricing"]["addons"][number]): string {
  const name = addon.quantity > 1 ? `${addon.name} × ${addon.quantity}` : addon.name;
  return addon.dates?.length ? `${name} · ${addon.dates.map(formatDayMonth).join(", ")}` : name;
}

/** The proposal's total, or null until the GST rate is set. */
export const proposalTotal = (proposal: Proposal) =>
  proposal.pricing.total_amount === null
    ? null
    : formatAmount(proposal.pricing.total_amount, proposal.pricing.currency);
