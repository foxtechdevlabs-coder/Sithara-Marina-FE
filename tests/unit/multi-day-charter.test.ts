import { describe, expect, it } from "vitest";

import {
  dateRangeText,
  enquiryErrorMessage,
  unavailableDay,
} from "@/features/admin/enquiries/utils/enquiry-format";
import { charterDayText } from "@/features/user/customer-bookings/utils/booking-view";
import { charterDates, proposalLine } from "@/features/user/enquiries/utils/enquiry-view";
import { priceFromBooking } from "@/features/user/checkout/components/review-pay";
import { ApiError } from "@/services/http/api-error";
import type { Booking } from "@/services/user/booking.service";
import { charterDays, charterEndDate } from "@/services/user/enquiries.service";
import type { Proposal } from "@/services/user/enquiries.service";

describe("multi-day dates", () => {
  it("counts days with both ends and finds the last day", () => {
    expect(charterDays("2026-12-20", "2026-12-22")).toBe(3);
    expect(charterEndDate("2026-12-30", 3)).toBe("2027-01-01");
  });

  it("reads a range", () => {
    expect(dateRangeText("2026-12-20", null)).toBe("20 December 2026");
    expect(dateRangeText("2026-12-20", "2026-12-22")).toBe("20 – 22 December 2026");
    expect(dateRangeText("2026-11-30", "2026-12-02")).toBe("30 November – 2 December 2026");
    expect(charterDates("2026-12-20", "2026-12-22")).toMatch(/20 December – 22 December 2026/);
  });

  it("names the customer's multi-day proposal", () => {
    const p = {
      date: "2026-12-20",
      end_date: "2026-12-22",
      days: 3,
      start_time: "09:00",
      end_time: "13:00",
      guests: 6,
    } as Proposal;
    expect(proposalLine(p)).toMatch(/3 days · .*each day · 6 guests/);
  });
});

describe("an unavailable day", () => {
  it("is named in the admin message", () => {
    const error = new ApiError("x", {
      kind: "http",
      status: 409,
      body: { code: "SLOT_DOUBLE_BOOKED", message: "x", details: { date: "2026-12-21" } },
    });
    expect(unavailableDay(error.body)).toBe("2026-12-21");
    expect(enquiryErrorMessage(error)).toMatch(/^21 December 2026: That slot is already booked/);
  });
});

describe("a booked multi-day charter", () => {
  const charter = {
    lead_booking_id: "b-1",
    reference: "SM-2026-0012",
    days: ["2026-12-20", "2026-12-21", "2026-12-22"].map((date, i) => ({
      booking_id: `b-${i + 1}`,
      reference: `SM-2026-001${i + 2}`,
      date,
      start_time: "09:00",
      end_time: "13:00",
      status: "pending_payment",
    })),
    subtotal: 30_000_000,
    tax_amount: 5_400_000,
    total_amount: 35_400_000,
  };

  it("is paid as a whole: the payment page shows the charter's total, not one day's", () => {
    const booking = {
      charter,
      pricing: {
        currency: "INR",
        charter_amount: 10_000_000,
        addons: [],
        subtotal: 10_000_000,
        tax_rate: 18,
        tax_label: "GST",
        tax_amount: 1_800_000,
        total_amount: 11_800_000,
      },
    } as unknown as Booking;
    expect(priceFromBooking(booking)).toMatchObject({
      taxable: 30_000_000,
      tax: 5_400_000,
      total: 35_400_000,
    });
  });

  it("lists where each day sits", () => {
    expect(charterDayText({ id: "b-2", charter })).toBe("Day 2 of 3 of charter SM-2026-0012");
    expect(charterDayText({ id: "b-2", charter: null })).toBe("");
  });
});
