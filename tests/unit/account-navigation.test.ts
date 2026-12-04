import { describe, expect, it } from "vitest";

import { showsSiteMenu } from "@/config/user-navigation";
import { userRoutes } from "@/constants/routes";

// The header's Menu toggle: hidden on the account pages (they have their own
// navigation), shown everywhere else.

describe("header Menu toggle", () => {
  it("is hidden on My Account and every account page", () => {
    expect(showsSiteMenu(userRoutes.account)).toBe(false);
    expect(showsSiteMenu(userRoutes.accountBookings)).toBe(false);
    expect(showsSiteMenu(userRoutes.accountEnquiries)).toBe(false);
    expect(showsSiteMenu(userRoutes.accountMenu)).toBe(false);
    expect(showsSiteMenu("/account/bookings/SM-2026-0042/cancel")).toBe(false);
  });

  it("stays on every other page", () => {
    expect(showsSiteMenu(userRoutes.home)).toBe(true);
    expect(showsSiteMenu(userRoutes.yachts)).toBe(true);
    expect(showsSiteMenu(userRoutes.planCharter)).toBe(true);
    expect(showsSiteMenu(userRoutes.checkout)).toBe(true);
    expect(showsSiteMenu(userRoutes.login)).toBe(true);
  });

  it("isn't fooled by a page whose path only starts with the same letters", () => {
    expect(showsSiteMenu("/accounting")).toBe(true);
  });
});
