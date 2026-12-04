import { describe, expect, it } from "vitest";

import { splitPastBookings } from "@/features/user/customer-bookings/utils/booking-view";
import {
  BOOKINGS_PER_PAGE,
  pageCount,
  pageNumbers,
  pageSlice,
} from "@/features/user/customer-bookings/utils/paging";
import type { BookingStatus } from "@/services/user/booking.service";

describe("Past Journey and Cancelled Journey", () => {
  // GET /me/bookings?timeframe=past returns all of these together.
  const past = (
    ["completed", "cancelled", "no_show", "refunded", "completed"] as BookingStatus[]
  ).map((status, index) => ({ id: `b-${index}`, status }));

  it("keeps cancelled and refunded bookings out of the past journeys", () => {
    const { journeys } = splitPastBookings(past);
    expect(journeys.map((booking) => booking.status)).toEqual(["completed", "no_show", "completed"]);
  });

  it("shows only cancelled (refunded or not) bookings as cancelled journeys", () => {
    const { cancelled } = splitPastBookings(past);
    expect(cancelled.map((booking) => booking.status)).toEqual(["cancelled", "refunded"]);
  });

  it("puts every booking in exactly one tab, in the backend's order", () => {
    const { journeys, cancelled } = splitPastBookings(past);
    expect([...journeys, ...cancelled].map((b) => b.id).sort()).toEqual(past.map((b) => b.id).sort());
    expect(journeys.map((b) => b.id)).toEqual(["b-0", "b-2", "b-4"]);
  });
});

describe("a page of a list paged in the browser", () => {
  const items = Array.from({ length: 12 }, (_, index) => index + 1);

  it("takes the page's items, with a short last page", () => {
    expect(pageSlice(items, 1, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(pageSlice(items, 3, 5)).toEqual([11, 12]);
  });

  it("is empty past the last page, so the view can go back to one with bookings", () => {
    expect(pageSlice(items, 4, 5)).toEqual([]);
  });
});

// My Bookings pagination: how many pages, and which page numbers to show.

describe("page count", () => {
  it("fills pages of the chosen size, with a short last page", () => {
    expect(BOOKINGS_PER_PAGE).toBe(5);
    expect(pageCount(5, 5)).toBe(1);
    expect(pageCount(6, 5)).toBe(2);
    expect(pageCount(23, 5)).toBe(5);
  });

  it("is never zero, so an empty list still has its (only) page", () => {
    expect(pageCount(0, 5)).toBe(1);
  });
});

describe("page numbers", () => {
  it("shows every page when there are only a few", () => {
    expect(pageNumbers(1, 1)).toEqual([1]);
    expect(pageNumbers(3, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("near the start: the first pages, a gap and the last", () => {
    expect(pageNumbers(1, 12)).toEqual([1, 2, 3, 4, "gap", 12]);
    expect(pageNumbers(3, 12)).toEqual([1, 2, 3, 4, "gap", 12]);
  });

  it("in the middle: the first, the pages around the current one, and the last", () => {
    expect(pageNumbers(6, 12)).toEqual([1, "gap", 5, 6, 7, "gap", 12]);
  });

  it("near the end: the first, a gap and the last pages", () => {
    expect(pageNumbers(12, 12)).toEqual([1, "gap", 9, 10, 11, 12]);
    expect(pageNumbers(10, 12)).toEqual([1, "gap", 9, 10, 11, 12]);
  });

  it("always includes the current page, once", () => {
    for (let page = 1; page <= 20; page += 1) {
      const shown = pageNumbers(page, 20);
      expect(shown.filter((item) => item === page)).toHaveLength(1);
      expect(shown[0]).toBe(1);
      expect(shown.at(-1)).toBe(20);
    }
  });
});
