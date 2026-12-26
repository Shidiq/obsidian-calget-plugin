import { expect, it } from "vitest";

import { configureGlobalMomentLocale } from "./localization";

const firstDay = () => window.moment.localeData().firstDayOfWeek();

it("restores each locale's own first day of the week", () => {
  configureGlobalMomentLocale("en", "locale");
  expect(firstDay()).toBe(0);

  configureGlobalMomentLocale("en-gb", "locale");
  expect(firstDay()).toBe(1);

  configureGlobalMomentLocale("en-gb", "saturday");
  expect(firstDay()).toBe(6);

  configureGlobalMomentLocale("en-gb", "locale");
  expect(firstDay()).toBe(1);
});
