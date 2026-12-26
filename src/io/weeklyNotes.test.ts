import { get } from "svelte/store";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { defaultSettings } from "src/settings";
import { settings, weeklyNotes } from "src/ui/stores";

import {
  createWeeklyNote,
  getWeekFromBasename,
  getWeeklyNoteSettings,
} from "./weeklyNotes";

describe("weekly notes without Periodic Notes", () => {
  beforeEach(() => {
    settings.set({ ...defaultSettings, weeklyNoteFormat: "gggg [Pekan] ww" });
  });

  it("follows CalGet's own settings", async () => {
    const note = await createWeeklyNote(window.moment("2026-12-27"));
    expect(note.path).toBe("2027 Pekan 01.md");
    expect(getWeekFromBasename(note.basename)?.week()).toBe(1);

    weeklyNotes.reindex();
    expect(Object.values(get(weeklyNotes))).toEqual([note]);
  });

  it("trusts the week number when the format also has a date", () => {
    settings.set({ ...defaultSettings, weeklyNoteFormat: "gggg-MM [W]ww" });
    expect(getWeekFromBasename("2026-01 W30")?.week()).toBe(30);
  });
});

it("follows Periodic Notes when its weekly notes are enabled", () => {
  const plugin = { settings: { weekly: { enabled: true, folder: "Pekan" } } };
  Object.assign(window.app, {
    plugins: { getPlugin: vi.fn((id) => (id === "periodic-notes" ? plugin : null)) },
  });
  expect(getWeeklyNoteSettings()).toMatchObject({
    format: "gggg-[W]ww",
    folder: "Pekan",
  });
});
