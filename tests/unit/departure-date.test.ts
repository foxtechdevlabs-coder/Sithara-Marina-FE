import { describe, expect, it } from "vitest";

import { todayIn, tomorrowIn } from "@/features/user/yachts/utils/yacht-view";
import { DEPARTURE_DATE_MESSAGE, isFutureDeparture } from "@/validation/departure-date";

// Plan your charter: the preferred departure must be a future day (tomorrow at
// the earliest), by the marina's calendar (Asia/Kolkata).
const MARINA = "Asia/Kolkata";

describe("tomorrow in the marina's time zone", () => {
  it("is the day after today there", () => {
    const now = new Date("2026-12-02T06:00:00Z"); // 11:30 in Kochi
    expect(todayIn(MARINA, now)).toBe("2026-12-02");
    expect(tomorrowIn(MARINA, now)).toBe("2026-12-03");
  });

  it("follows the marina's date, not UTC's: just after midnight in Kochi", () => {
    const now = new Date("2026-12-02T19:00:00Z"); // 00:30 on 3 December in Kochi
    expect(tomorrowIn(MARINA, now)).toBe("2026-12-04");
  });

  it("crosses months and years", () => {
    expect(tomorrowIn(MARINA, new Date("2026-12-31T06:00:00Z"))).toBe("2027-01-01");
    expect(tomorrowIn(MARINA, new Date("2028-02-28T06:00:00Z"))).toBe("2028-02-29");
  });
});

describe("a preferred departure date", () => {
  const earliest = "2026-12-03"; // tomorrow, when today is 2 December

  it("refuses today and every earlier day", () => {
    expect(isFutureDeparture("2026-12-02", earliest)).toBe(false); // today
    expect(isFutureDeparture("2026-12-01", earliest)).toBe(false);
    expect(isFutureDeparture("2025-12-25", earliest)).toBe(false);
  });

  it("accepts tomorrow and later", () => {
    expect(isFutureDeparture("2026-12-03", earliest)).toBe(true);
    expect(isFutureDeparture("2027-06-15", earliest)).toBe(true);
  });

  it("refuses anything that isn't a real date, so typing can't get round it", () => {
    expect(isFutureDeparture("2027-02-30", earliest)).toBe(false);
    expect(isFutureDeparture("03/12/2026", earliest)).toBe(false);
    expect(isFutureDeparture("", earliest)).toBe(false);
  });

  it("explains the rule", () => {
    expect(DEPARTURE_DATE_MESSAGE).toMatch(/future date.*tomorrow/);
  });
});
