import { expect, it } from "vitest";

import { defaultSettings, getNotesHeading, normalizeHeading } from "./settings";

it.each([
  ["", "## Agenda"],
  ["##", "## Agenda"],
  ["Jadwal", "## Jadwal"],
  ["#Jadwal", "## Jadwal"],
  [" ### Jadwal Hari Ini ", "### Jadwal Hari Ini"],
])("normalizes the heading %j", (value, expected) => {
  expect(normalizeHeading(value)).toBe(expected);
});

it("names the notes heading by language unless the user did", () => {
  expect(getNotesHeading(defaultSettings)).toBe("## Notes");
  window.moment.locale("id");
  expect(getNotesHeading(defaultSettings)).toBe("## Catatan");
  expect(getNotesHeading({ ...defaultSettings, notesHeading: "# Log" })).toBe(
    "# Log"
  );
});
