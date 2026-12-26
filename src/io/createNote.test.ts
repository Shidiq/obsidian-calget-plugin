import { createDailyNote } from "obsidian-daily-notes-interface";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { defaultSettings } from "src/settings";

import { tryToCreateNote } from "./createNote";
import { createWeeklyNote } from "./weeklyNotes";

const settings = { ...defaultSettings, shouldConfirmBeforeCreate: false };

describe.each([
  ["daily", createDailyNote, "YYYY-MM-DD", "2026-12-27.md"],
  ["weekly", createWeeklyNote, "gggg-[W]ww", "2027-W01.md"],
])("creating a %s note", (title, create, format, path) => {
  const kind = () => {
    const date = window.moment("2026-12-27");
    return {
      title,
      filename: date.format(format),
      create: () => create(date),
    };
  };

  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("opens the new note", async () => {
    const done = vi.fn();
    await tryToCreateNote(kind(), false, settings, done);
    expect(done).toHaveBeenCalledWith(expect.objectContaining({ path }));
    expect(window.app.workspace.getLeaf(false).openFile).toHaveBeenCalledOnce();
  });

  it("opens nothing when the file cannot be created", async () => {
    vi.mocked(window.app.vault.create).mockRejectedValue(new Error("nope"));
    const done = vi.fn();
    await tryToCreateNote(kind(), false, settings, done);
    expect(done).not.toHaveBeenCalled();
    expect(window.app.workspace.getLeaf(false).openFile).not.toHaveBeenCalled();
  });
});
