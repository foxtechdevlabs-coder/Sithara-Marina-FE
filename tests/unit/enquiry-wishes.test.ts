import { describe, expect, it } from "vitest";

import {
  bookingStateText,
  enquiryFacts,
  enquiryWishes,
} from "@/features/admin/enquiries/utils/enquiry-format";
import { proposalDraft } from "@/features/admin/enquiries/utils/proposal-form";
import type { EnquiryDetail } from "@/services/admin/enquiries.service";
import { createEnquiryRequestSchema } from "@/services/user/enquiries.service";

const enquiry = {
  id: "e-1",
  reference: "ENQ-2026-0001",
  status: "new",
  yacht: { id: "y-1", name: "Astra One", slug: "astra-one" },
  preferred_date: "2026-12-20",
  end_date: null,
  days: 1,
  preferred_start_time: null,
  preferred_end_time: null,
  guests: 8,
  duration_minutes: 240,
  expected_amount: 15_000_000,
  destinations: [],
  occasion: null,
  budget: null,
  preferences: null,
  message: null,
  created_at: "2026-11-01T00:00:00.000Z",
  contact: { full_name: "Ananya Rao", email: "a@example.com", phone: "+919800000000" },
  customer_id: null,
  context: { days: 3 },
  assigned_to: null,
  updated_at: "2026-11-01T00:00:00.000Z",
  proposals: [],
  history: [],
} as EnquiryDetail;

describe("the customer's wishes", () => {
  it("come from the enquiry's own fields", () => {
    const multi = {
      ...enquiry,
      end_date: "2026-12-22",
      days: 3,
      preferred_start_time: "09:00",
      preferred_end_time: "13:00",
      context: {},
    };
    expect(enquiryWishes(multi)).toEqual({
      requestedMinutes: 240,
      expectedAmount: 15_000_000,
      days: 3,
      endDate: "2026-12-22",
      startTime: "09:00",
      endTime: "13:00",
    });
    const rows = Object.fromEntries(enquiryFacts(multi).request);
    expect(rows["Preferred dates"]).toBe("20 – 22 December 2026");
    expect(rows["Number of days"]).toBe("3 days");
    expect(rows["Preferred start time"]).toBe("09:00 – 13:00 each day");
  });

  it("read the days an older enquiry carried in context (no end date)", () => {
    // `days` is 1 without an end date; the customer had typed 3 in `context.days`.
    expect(enquiryWishes(enquiry).days).toBe(3);
  });

  it("fall back to context for enquiries sent before the fields existed", () => {
    const older = {
      ...enquiry,
      duration_minutes: null,
      expected_amount: null,
      context: { duration_minutes: 300, expected_amount_paise: 9_000_000 },
    };
    expect(enquiryWishes(older)).toMatchObject({
      requestedMinutes: 300,
      expectedAmount: 9_000_000,
      days: 1,
    });
    // Shown in their rows, not repeated among the other choices.
    const rows = enquiryFacts(older).request;
    expect(Object.fromEntries(rows)["Requested duration"]).toBe("5 h");
    expect(rows.some(([t]) => t === "Duration minutes" || t === "Expected amount paise")).toBe(
      false,
    );
  });

  it("pre-fill a new proposal", () => {
    const d = proposalDraft(enquiry);
    expect([d.hours, d.minutes, d.charter]).toEqual(["4", "0", "150000"]);
  });
});

describe("booking of an accepted proposal", () => {
  const p = (over: object) => ({
    booking_id: "b-1",
    booking_status: "pending_payment",
    booking_awaiting_payment: true,
    ...over,
  });
  it("is only booked once paid", () => {
    expect(bookingStateText(p({ booking_id: null, booking_status: null }))).toMatch(
      /no booking yet/,
    );
    expect(bookingStateText(p({}))).toBe("Booking held · waiting for payment");
    expect(bookingStateText(p({ booking_awaiting_payment: false }))).toMatch(/hold ended/);
    expect(
      bookingStateText(p({ booking_status: "confirmed", booking_awaiting_payment: false })),
    ).toBe("Booked · paid");
  });
});

describe("customer enquiry request", () => {
  const base = { full_name: "Ananya Rao", phone: "+919800000000" };
  it("accepts the daily duration and expected amount as their own fields", () => {
    expect(
      createEnquiryRequestSchema.safeParse({
        ...base,
        duration_minutes: 240,
        expected_amount: 15_000_000,
      }).success,
    ).toBe(true);
  });
  it("refuses values the API refuses", () => {
    expect(createEnquiryRequestSchema.safeParse({ ...base, duration_minutes: 30 }).success).toBe(
      false,
    );
    expect(createEnquiryRequestSchema.safeParse({ ...base, expected_amount: 0 }).success).toBe(
      false,
    );
  });
});
