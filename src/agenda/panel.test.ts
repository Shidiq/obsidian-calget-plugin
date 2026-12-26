import { Platform } from "obsidian";
import { get } from "svelte/store";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { defaultSettings } from "src/settings";
import { createFile } from "src/testUtils/app";
import { dailyNotes, settings } from "src/ui/stores";

import type { IAgendaEvent } from "./format";
import { fetchEvents, HelperError } from "./helper";
import { agendaPanel, showAgenda } from "./panel";
import { fillAgenda } from "./sync";

vi.mock("./helper", async (original) => ({
  ...(await original<typeof import("./helper")>()),
  fetchEvents: vi.fn(),
}));

const event: IAgendaEvent = {
  title: "Rapat",
  start: "2026-12-27T09:00:00",
  end: "2026-12-27T10:00:00",
  allDay: false,
  location: "",
  calendar: "",
  color: "#aabbcc",
  status: "none",
};
const day = (value: string) => window.moment(value);
const block = (line: string) =>
  `%% calget:start %%\n${line}\n%% calget:end %%`;

function addNote(basename: string, content: string) {
  const file = createFile(basename);
  window.app.vault.getRoot().children.push(file);
  vi.mocked(window.app.vault.cachedRead).mockResolvedValue(content);
  dailyNotes.reindex();
  return file;
}

beforeEach(() => {
  settings.set(defaultSettings);
  agendaPanel.set({ day: "", kind: "loading" });
  dailyNotes.reindex();
  vi.mocked(fetchEvents).mockReset().mockResolvedValue([event]);
});

afterEach(() => {
  Platform.isDesktopApp = true;
});

it("shows Calendar's events with their color on a Mac", async () => {
  await showAgenda(day("2026-12-27"));
  expect(get(agendaPanel)).toMatchObject({
    kind: "items",
    items: [{ time: "09:00–10:00", title: "Rapat", color: "#aabbcc" }],
  });
});

it("shows only the last day asked for", async () => {
  vi.mocked(fetchEvents).mockImplementation(async (date) => {
    await new Promise((done) => setTimeout(done, date.date() === 27 ? 20 : 1));
    return [];
  });
  await Promise.all([
    showAgenda(day("2026-12-27")),
    showAgenda(day("2026-12-28")),
  ]);
  expect(get(agendaPanel)).toMatchObject({ day: "2026-12-28", items: [] });
});

it("asks Calendar once for the note and the panel together", async () => {
  const file = addNote("2026-12-27", "");
  await Promise.all([
    fillAgenda(file, day("2026-12-27"), false),
    showAgenda(day("2026-12-27")),
  ]);
  expect(fetchEvents).toHaveBeenCalledOnce();
});

it.each([
  ["permission_denied", "denied"],
  ["not_determined", "denied"],
  ["timeout", "error"],
])("tells %s apart as %s", async (code, kind) => {
  vi.mocked(fetchEvents).mockRejectedValue(new HelperError(code, ""));
  await showAgenda(day("2026-12-27"));
  expect(get(agendaPanel).kind).toBe(kind);
});

it("falls back to the note for a past day Calendar has forgotten", async () => {
  vi.mocked(fetchEvents).mockResolvedValue([]);
  addNote("2020-01-01", block("- 08:00–09:00 **Lama**"));
  await showAgenda(day("2020-01-01"));
  expect(get(agendaPanel)).toMatchObject({ items: [{ title: "Lama" }] });
});

it("reads the note on a device without Calendar", async () => {
  Platform.isDesktopApp = false;
  addNote("2026-12-27", block("- 08:00–09:00 **Dari note**"));
  await showAgenda(day("2026-12-27"));
  expect(get(agendaPanel)).toMatchObject({ items: [{ title: "Dari note" }] });

  await showAgenda(day("2026-12-28"));
  expect(get(agendaPanel).kind).toBe("message");
  expect(fetchEvents).not.toHaveBeenCalled();
});
