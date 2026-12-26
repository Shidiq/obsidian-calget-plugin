import type { WorkspaceLeaf } from "obsidian";
import { get } from "svelte/store";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { defaultSettings } from "./settings";
import { createFile } from "./testUtils/app";
import { activeFile, dailyNotes, settings } from "./ui/stores";
import CalendarView from "./view";

async function openView() {
  const view = new CalendarView({} as WorkspaceLeaf);
  await view.onOpen();
  return view;
}

describe("CalendarView", () => {
  beforeEach(() => {
    settings.set(defaultSettings);
  });

  it("survives a file-open event while no leaf is active", async () => {
    await openView();
    expect(() =>
      window.app.workspace.trigger("file-open", null)
    ).not.toThrow();
  });

  it("does not throw when revealing with no active note", async () => {
    const view = await openView();
    expect(() => view.revealActiveNote()).not.toThrow();
  });

  it("highlights the note that is already open", async () => {
    vi.mocked(window.app.workspace.getActiveFile).mockReturnValue(
      createFile("2026-12-27")
    );
    await openView();
    expect(get(activeFile)).toMatch(/^day-2026-12-27/);
  });

  it("reindexes when a daily note is renamed", async () => {
    await openView();
    const file = createFile("2026-12-27");
    window.app.vault.getRoot().children.push(file);
    dailyNotes.reindex();
    expect(Object.keys(get(dailyNotes))).toHaveLength(1);

    file.basename = "Arsip";
    file.path = "Arsip.md";
    window.app.vault.trigger("rename", file, "2026-12-27.md");
    expect(Object.keys(get(dailyNotes))).toHaveLength(0);
  });

  it("stops listening to settings once closed", async () => {
    const view = await openView();
    await view.onClose();
    view.unload();

    const calendar = { tick: vi.fn() };
    Object.assign(view, { calendar });
    settings.set({ ...defaultSettings, wordsPerDot: 100 });
    expect(calendar.tick).not.toHaveBeenCalled();
  });
});
