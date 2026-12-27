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
    vi.useFakeTimers();
    await openView();
    const file = createFile("2026-12-27");
    window.app.vault.getRoot().children.push(file);
    dailyNotes.reindex();
    expect(Object.keys(get(dailyNotes))).toHaveLength(1);

    file.basename = "Arsip";
    file.path = "Arsip.md";
    window.app.vault.trigger("rename", file, "2026-12-27.md");
    vi.advanceTimersByTime(1000);
    expect(Object.keys(get(dailyNotes))).toHaveLength(0);
  });

  it("knows a new note at once, and shares one update in a burst", async () => {
    vi.useFakeTimers();
    await openView();
    const { vault } = window.app;
    const reindex = vi.spyOn(dailyNotes, "reindex");
    const create = (basename: string) => {
      const file = createFile(basename);
      vault.getRoot().children.push(file);
      vault.trigger("create", file);
    };

    create("2026-12-01");
    expect(Object.keys(get(dailyNotes))).toHaveLength(1);
    for (let i = 10; i < 30; i++) {
      create(`2026-12-${i}`);
    }
    vi.advanceTimersByTime(1000);
    expect(Object.keys(get(dailyNotes))).toHaveLength(21);
    expect(reindex).toHaveBeenCalledTimes(2);
  });

  it("forgets deleted notes with one update", async () => {
    vi.useFakeTimers();
    await openView();
    const { vault } = window.app;
    const files = ["2026-12-01", "2026-12-02"].map(createFile);
    vault.getRoot().children.push(...files);
    dailyNotes.reindex();
    const reindex = vi.spyOn(dailyNotes, "reindex");

    vault.getRoot().children.length = 0;
    files.forEach((file) => vault.trigger("delete", file));
    vi.advanceTimersByTime(1000);
    expect(get(dailyNotes)).toEqual({});
    expect(reindex).toHaveBeenCalledOnce();
  });

  it("refreshes once the tags of a changed note are indexed", async () => {
    vi.useFakeTimers();
    const view = await openView();
    const calendar = { tick: vi.fn() };
    Object.assign(view, { calendar });
    const file = createFile("2026-12-27");

    window.app.vault.trigger("modify", file);
    window.app.metadataCache.trigger("changed", file);
    vi.advanceTimersByTime(1000);
    expect(calendar.tick).toHaveBeenCalledOnce();

    window.app.metadataCache.trigger("changed", file);
    vi.advanceTimersByTime(1000);
    expect(calendar.tick).toHaveBeenCalledTimes(2);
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
