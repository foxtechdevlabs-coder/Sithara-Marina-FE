import { describe, expect, it } from "vitest";

import {
  BOOKINGS_PER_PAGE,
  pageCount,
  pageNumbers,
} from "@/features/user/customer-bookings/utils/paging";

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
