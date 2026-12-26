import type { TFile } from "obsidian";
import { beforeEach, expect, it, vi } from "vitest";

import { defaultSettings } from "src/settings";
import { createFile } from "src/testUtils/app";
import { dailyNotes, settings } from "src/ui/stores";

import { getEventNoteName, openEventNote } from "./eventNote";

const date = () => window.moment("2026-12-22");
const created = () => vi.mocked(window.app.vault.create).mock.calls;
const opened = () =>
  vi.mocked(window.app.workspace.getLeaf(false).openFile).mock.calls;

beforeEach(() => {
  settings.set(defaultSettings);
  dailyNotes.reindex();
});

it.each([
  ["Rapat Prodi", "2026-12-22 Rapat Prodi"],
  ["[UAV/LiDAR] Interim #1: a|b?", "2026-12-22 UAV LiDAR Interim 1 a b"],
  ["???", "2026-12-22 Agenda"],
  ["a".repeat(300), `2026-12-22 ${"a".repeat(100)}`],
])("names the note of %j", (title, name) => {
  expect(getEventNoteName(title, date())).toBe(name);
});

it("creates a note whose parent is the day", async () => {
  await openEventNote("Rapat", date(), false);
  expect(created()).toEqual([
    ["Proyek/2026-12-22 Rapat.md", '---\nparent: "[[2026-12-22]]"\n---\n\n'],
  ]);
  expect(opened()).toHaveLength(1);
});

it("links to the daily note the way Obsidian would", async () => {
  window.app.vault.getRoot().children.push(createFile("2026-12-22"));
  dailyNotes.reindex();
  vi.mocked(window.app.metadataCache.fileToLinktext).mockReturnValue(
    "Harian/2026-12-22"
  );
  await openEventNote("Rapat", date(), false);
  expect(created()[0][1]).toContain('parent: "[[Harian/2026-12-22]]"');
});

it("opens the note that is already there, wherever it was moved", async () => {
  const note: TFile = createFile("2026-12-22 Rapat");
  vi.mocked(window.app.metadataCache.getFirstLinkpathDest).mockReturnValue(
    note
  );
  await openEventNote("Rapat", date(), false);
  expect(created()).toEqual([]);
  expect(opened()).toEqual([[note, { active: true }]]);
});
