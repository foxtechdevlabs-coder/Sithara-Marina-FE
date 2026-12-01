import { describe, expect, it } from "vitest";

import {
  proposalLength,
  proposalNextStep,
} from "@/features/user/enquiries/components/proposal-detail";
import type { Proposal } from "@/services/user/enquiries.service";

// What the customer sees as a proposal's charter length (GET /me/proposals/{id}).
const proposal = (over: Partial<Proposal>): Proposal => ({
  id: "p-1",
  enquiry_id: "e-1",
  enquiry_reference: "ENQ-2026-0001",
  version: 1,
  status: "sent",
  yacht: { id: "y-1", name: "Astra One", slug: "astra-one" },
  slot_type_id: "s-4",
  slot_type_name: "Sunset",
  duration_minutes: null,
  date: "2026-12-20",
  end_date: null,
  days: 1,
  dates: ["2026-12-20"],
  start_time: "16:00",
  end_time: "20:00",
  guests: 8,
  inclusions: [],
  message: null,
  terms: null,
  pricing: {
    currency: "INR",
    charter_amount: 6_000_000,
    standard_amount: 6_000_000,
    special_price: false,
    addons: [],
    addons_amount: 0,
    subtotal: 6_000_000,
    tax_rate: 18,
    tax_amount: 1_080_000,
    total_amount: 7_080_000,
  },
  expires_at: null,
  sent_at: null,
  decided_at: null,
  decision_comment: null,
  checkout_session_id: null,
  booking_id: null,
  booking_status: null,
  booking_awaiting_payment: false,
  created_at: "2026-11-01T00:00:00.000Z",
  ...over,
});

describe("customer proposal length", () => {
  it("names a package and its duration", () => {
    expect(proposalLength(proposal({}))).toEqual({ name: "Sunset", duration: "4 hours" });
  });

  it("shows a custom proposal as a custom charter with its agreed length, not a package", () => {
    expect(
      proposalLength(
        proposal({
          slot_type_id: null,
          slot_type_name: "Custom",
          duration_minutes: 330,
          end_time: "21:30",
        }),
      ),
    ).toEqual({ name: "Custom charter", duration: "5 hours 30 min" });
  });
});

describe("what an accepted proposal offers next", () => {
  const accepted = (over: Partial<Proposal>) =>
    proposal({ status: "accepted", checkout_session_id: "cs-1", ...over });

  it("no booking yet: continue to checkout", () => {
    expect(proposalNextStep(accepted({}))).toEqual({ kind: "checkout", sessionId: "cs-1" });
  });

  it("a live hold waiting for payment (e.g. after a cancelled attempt): pay that booking, not its checkout again", () => {
    expect(
      proposalNextStep(
        accepted({
          booking_id: "b-1",
          booking_status: "pending_payment",
          booking_awaiting_payment: true,
        }),
      ),
    ).toEqual({ kind: "pay", bookingId: "b-1" });
  });

  it("pays the booking even without the session id: the payment needs only the booking", () => {
    expect(
      proposalNextStep(
        accepted({
          checkout_session_id: null,
          booking_id: "b-1",
          booking_status: "pending_payment",
          booking_awaiting_payment: true,
        }),
      ),
    ).toEqual({ kind: "pay", bookingId: "b-1" });
  });

  it("a hold that ended unpaid: back to the same checkout to hold again, never to pay the ended booking", () => {
    expect(
      proposalNextStep(
        accepted({
          booking_id: "b-1",
          booking_status: "pending_payment",
          booking_awaiting_payment: false,
        }),
      ),
    ).toEqual({ kind: "checkout", sessionId: "cs-1", holdEnded: true });
  });

  it("a hold that ended unpaid with no session: says so, without a link to a booking that's gone", () => {
    const next = proposalNextStep(
      accepted({
        checkout_session_id: null,
        booking_id: "b-1",
        booking_status: "pending_payment",
        booking_awaiting_payment: false,
      }),
    );
    expect(next).toMatchObject({ kind: "ended", label: "Hold ended · not booked" });
    expect(next).not.toHaveProperty("bookingId");
  });

  it("paid, completed, cancelled, refunded or no-show: the booking status", () => {
    const labels = (["confirmed", "completed", "cancelled", "refunded", "no_show"] as const).map(
      (booking_status) => {
        const next = proposalNextStep(accepted({ booking_id: "b-1", booking_status }));
        return next.kind === "booking" ? next.label : next.kind;
      },
    );
    expect(labels).toEqual([
      "Booking confirmed",
      "Charter completed",
      "Booking cancelled",
      "Booking refunded",
      "Marked as no-show",
    ]);
  });

  it("not accepted: nothing", () => {
    expect(proposalNextStep(proposal({ checkout_session_id: "cs-1" }))).toEqual({ kind: "none" });
  });
});
