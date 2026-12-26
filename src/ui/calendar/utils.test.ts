import { beforeEach, describe, expect, it } from "vitest";

import { getMonth } from "./utils";

describe("getMonth", () => {
  beforeEach(() => {
    window.moment.locale("en");
  });

  it.each([
    ["en", "2026-12-15", "2026-11-29", "2027-01-09"],
    ["id", "2026-12-15", "2026-11-30", "2027-01-10"],
    ["en", "2026-02-10", "2026-02-01", "2026-03-14"],
  ])("covers six full weeks (%s, %s)", (locale, day, first, last) => {
    window.moment.updateLocale(locale, { week: { dow: locale === "id" ? 1 : 0, doy: 6 } });
    window.moment.locale(locale);
    const month = getMonth(window.moment(day));
    const days = month.flatMap((week) => week.days);
    expect(month).toHaveLength(6);
    expect(days).toHaveLength(42);
    expect(days[0].format("YYYY-MM-DD")).toBe(first);
    expect(days[41].format("YYYY-MM-DD")).toBe(last);
  });
});
