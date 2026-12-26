import { expect, it } from "vitest";

import { normalizeHeading } from "./settings";

it.each([
  ["", "## Agenda"],
  ["##", "## Agenda"],
  ["Jadwal", "## Jadwal"],
  ["#Jadwal", "## Jadwal"],
  [" ### Jadwal Hari Ini ", "### Jadwal Hari Ini"],
])("normalizes the heading %j", (value, expected) => {
  expect(normalizeHeading(value)).toBe(expected);
});
