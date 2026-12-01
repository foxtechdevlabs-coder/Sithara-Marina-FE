import { afterEach, describe, expect, it } from "vitest";

import {
  clearCheckoutState,
  readCheckoutState,
} from "@/features/user/checkout/utils/checkout-store";
import {
  bookingStatusLabel,
  canPayNow,
  lastPaymentAttemptNote,
  PAYMENT_TIME_ENDED_LABEL,
  payableBookingId,
} from "@/features/user/customer-bookings/utils/booking-view";
import {
  payExistingBooking,
  takePaymentRequest,
} from "@/features/user/payments/utils/pay-intent";
import type { BookingStatus } from "@/services/user/booking.service";

// Paying again for a booking that still waits for payment (My Bookings, an
// accepted proposal), from the backend's own fields: status and hold_expires_at.

const NOW = Date.parse("2026-12-01T10:00:00.000Z");
const inMinutes = (minutes: number) => new Date(NOW + minutes * 60_000).toISOString();

const booking = (over: {
  status?: BookingStatus;
  hold_expires_at?: string | null;
  charter?: { lead_booking_id: string } | null;
}) => ({
  id: "b-1",
  status: "pending_payment" as BookingStatus,
  hold_expires_at: inMinutes(8),
  charter: null,
  ...over,
});

describe("whether a booking can be paid now", () => {
  it("a booking waiting for payment on a live hold (after a cancelled or failed attempt)", () => {
    expect(canPayNow(booking({}), NOW)).toBe(true);
    expect(payableBookingId(booking({}), NOW)).toBe("b-1");
  });

  it("not once the hold has ended or the slot was released", () => {
    expect(payableBookingId(booking({ hold_expires_at: inMinutes(-1) }), NOW)).toBeNull();
    expect(payableBookingId(booking({ hold_expires_at: null }), NOW)).toBeNull();
  });

  it("never for a booking that isn't waiting for payment", () => {
    for (const status of ["confirmed", "completed", "cancelled", "refunded", "no_show"] as const) {
      expect(payableBookingId(booking({ status }), NOW)).toBeNull();
    }
  });

  it("a multi-day charter is paid once, on its first day", () => {
    expect(payableBookingId(booking({ charter: { lead_booking_id: "b-lead" } }), NOW)).toBe(
      "b-lead",
    );
  });
});

describe("the booking's status line", () => {
  it("awaiting payment while it can be paid", () => {
    expect(bookingStatusLabel(booking({}), NOW)).toBe("Awaiting payment");
  });

  it("says the time to pay ended, instead of awaiting payment that can't happen", () => {
    expect(bookingStatusLabel(booking({ hold_expires_at: inMinutes(-1) }), NOW)).toBe(
      PAYMENT_TIME_ENDED_LABEL,
    );
  });

  it("keeps the usual label for every other status", () => {
    expect(bookingStatusLabel(booking({ status: "confirmed" }), NOW)).toBe("Confirmed · Paid");
  });
});

describe("the last payment attempt", () => {
  it("explains a failed or cancelled attempt, and that paying again is possible", () => {
    expect(lastPaymentAttemptNote("failed")).toMatch(/didn’t go through.*pay again/);
    expect(lastPaymentAttemptNote("cancelled")).toMatch(/cancelled.*pay again/);
  });

  it("warns that a processing payment may still arrive", () => {
    expect(lastPaymentAttemptNote("processing")).toMatch(/on its way/);
  });

  it("says nothing when there's nothing to explain", () => {
    expect(lastPaymentAttemptNote("not_started")).toBeNull();
    expect(lastPaymentAttemptNote("pending")).toBeNull();
    expect(lastPaymentAttemptNote("succeeded")).toBeNull();
  });
});

describe("Pay now for an existing booking", () => {
  afterEach(() => clearCheckoutState());

  it("opens the checkout's payment step for that booking, with nothing to create again", () => {
    payExistingBooking("b-1");
    expect(readCheckoutState()).toMatchObject({
      bookingId: "b-1",
      sessionId: null,
      draft: null,
      checkoutToken: null, // the signed-in customer's own booking: bearer token
    });
  });

  it("asks the payment step to open Razorpay at once, exactly once", () => {
    payExistingBooking("b-2");
    expect(takePaymentRequest("b-2")).toBe(true);
    expect(takePaymentRequest("b-2")).toBe(false); // a refresh never reopens it by itself
  });

  it("replaces an earlier checkout, so the old session can't be resumed by mistake", () => {
    payExistingBooking("b-1");
    payExistingBooking("b-3");
    expect(readCheckoutState().bookingId).toBe("b-3");
    takePaymentRequest("b-1");
    takePaymentRequest("b-3");
  });
});
