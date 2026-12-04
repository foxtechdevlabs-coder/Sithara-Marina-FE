import type { BookingStatus } from "@/services/user/booking.service";
import type { BookingDetail } from "@/services/user/customer-bookings.service";
import type { Enquiry } from "@/services/user/enquiries.service";

/**
 * Status line under a booking ("Confirmed · Paid"). A booking only becomes
 * `confirmed` once paid, so "Paid" follows from the status itself.
 */
export const CUSTOMER_STATUS_LABELS: Record<BookingStatus, string> = {
  pending_payment: "Awaiting payment",
  confirmed: "Confirmed · Paid",
  completed: "Completed · Paid",
  cancelled: "Cancelled",
  refunded: "Cancelled · Refunded",
  no_show: "Not attended",
};

/** A `pending_payment` booking whose time to pay has ended: nothing is reserved or charged. */
export const PAYMENT_TIME_ENDED_LABEL = "Payment time ended · not booked";

interface PayableBooking {
  id: string;
  status: BookingStatus;
  /** While `pending_payment`, the deadline for paying; null once the slot was released. */
  hold_expires_at: string | null;
  charter?: { lead_booking_id: string } | null;
}

/** True while the booking waits for payment and its hold (the backend's deadline) is live. */
export const canPayNow = (booking: PayableBooking, now = Date.now()) =>
  booking.status === "pending_payment" &&
  booking.hold_expires_at !== null &&
  Date.parse(booking.hold_expires_at) > now;

/**
 * The booking to pay for, or null when it can't be paid now. A multi-day charter
 * is paid once, on its first day (`charter.lead_booking_id`).
 */
export function payableBookingId(booking: PayableBooking, now = Date.now()): string | null {
  if (!canPayNow(booking, now)) return null;
  return booking.charter?.lead_booking_id ?? booking.id;
}

/** The status line, telling a booking that can still be paid from one whose time ran out. */
export function bookingStatusLabel(booking: PayableBooking, now = Date.now()): string {
  if (booking.status === "pending_payment" && !canPayNow(booking, now)) {
    return PAYMENT_TIME_ENDED_LABEL;
  }
  return CUSTOMER_STATUS_LABELS[booking.status];
}

/** What the latest payment attempt says, for a booking still waiting for payment. */
export function lastPaymentAttemptNote(paymentStatus: BookingDetail["payment_status"]): string | null {
  switch (paymentStatus) {
    case "failed":
      return "Your last payment attempt didn’t go through. You can pay again before your hold ends.";
    case "cancelled":
      return "Your last payment attempt was cancelled. You can pay again before your hold ends.";
    case "processing":
      return "A payment may still be on its way. If it was taken, your booking confirms shortly.";
    default:
      return null;
  }
}

/** "Confirmed · Paid" → "Confirmed". */
export const shortStatus = (status: BookingStatus) =>
  CUSTOMER_STATUS_LABELS[status].split(" · ")[0];

export const isCancelled = (status: BookingStatus) =>
  status === "cancelled" || status === "refunded";

/**
 * GET /me/bookings?timeframe=past mixes every past booking: completed, no-show,
 * cancelled and refunded. Past Journey and Cancelled Journey each show one side.
 */
export function splitPastBookings<T extends { status: BookingStatus }>(items: readonly T[]) {
  return {
    /** Charters that took place (completed, or a no-show): never a cancelled one. */
    journeys: items.filter((booking) => !isCancelled(booking.status)),
    /** Cancelled, refunded or not. */
    cancelled: items.filter((booking) => isCancelled(booking.status)),
  };
}

/** Still ahead: active, and the charter has not ended yet. */
export const isUpcomingBooking = (booking: BookingDetail, now = Date.now()) =>
  (booking.status === "confirmed" || booking.status === "pending_payment") &&
  Date.parse(booking.slot.ends_at) > now;

/** Enquiries still in progress (not yet decided or closed). */
export const openEnquiries = (enquiries: readonly Enquiry[]) =>
  enquiries.filter(
    (enquiry) =>
      enquiry.status === "new" ||
      enquiry.status === "in_progress" ||
      enquiry.status === "proposal_sent",
  );

export const ENQUIRY_STATUS_LABELS: Record<Enquiry["status"], string> = {
  new: "Received",
  in_progress: "Being prepared",
  proposal_sent: "Proposal ready",
  accepted: "Proposal accepted",
  rejected: "Proposal declined",
  closed: "Closed",
};

/** "Day 2 of 3 of charter SM-2026-0012": where a day of a multi-day charter sits; "" for one day. */
export function charterDayText(booking: {
  id: string;
  charter: { reference: string; days: { booking_id: string }[] } | null;
}): string {
  if (!booking.charter) return "";
  const { days, reference } = booking.charter;
  const index = days.findIndex((day) => day.booking_id === booking.id);
  return `Day ${index + 1} of ${days.length} of charter ${reference}`;
}
