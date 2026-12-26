import { MarkdownView, Notice, type TFile, type WorkspaceLeaf } from "obsidian";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { defaultSettings } from "src/settings";
import { createFile } from "src/testUtils/app";
import { dailyNotes, selectedDate, settings } from "src/ui/stores";

import type { IAgendaEvent } from "./format";
import { fetchEvents, HelperError } from "./helper";
import { fillAgenda, refreshAgenda } from "./sync";

vi.mock("./helper", async (original) => ({
  ...(await original<typeof import("./helper")>()),
  fetchEvents: vi.fn(),
}));

const contents = new Map<TFile, string>();

function addNote(basename: string, content = ""): TFile {
  const file = createFile(basename);
  window.app.vault.getRoot().children.push(file);
  contents.set(file, content);
  dailyNotes.reindex();
  return file;
}

const event = (title: string): IAgendaEvent => ({
  title,
  start: "2020-01-01T00:00:00",
  end: "2027-12-31T00:00:00",
  allDay: true,
  location: "",
  calendar: "",
  color: "",
  status: "none",
});

const day = (value: string) => window.moment(value);

const notices = () => vi.mocked(Notice).mock.calls.map(([text]) => text);

beforeEach(() => {
  contents.clear();
  vi.mocked(Notice).mockClear();
  vi.mocked(fetchEvents).mockReset().mockResolvedValue([event("Rapat")]);
  settings.set(defaultSettings);
  selectedDate.set(null);
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(window.app.vault.process).mockImplementation(async (file, fn) => {
    const content = fn(contents.get(file) ?? "");
    contents.set(file, content);
    return content;
  });
});

describe("fillAgenda", () => {
  it("never mixes up days when answers arrive out of order", async () => {
    const days = ["2026-12-01", "2026-12-02", "2026-12-03"];
    const files = days.map((name) => addNote(name));
    vi.mocked(fetchEvents).mockImplementation(async (date) => {
      await new Promise((done) => setTimeout(done, 30 - date.date() * 8));
      return [event(date.format("YYYY-MM-DD"))];
    });
    await Promise.all(files.map((file, i) => fillAgenda(file, day(days[i]), false)));
    files.forEach((file, i) => {
      expect(contents.get(file)).toContain(
        `- Sepanjang hari: ${days[i]}\n%% calget:end %%`
      );
    });
  });

  it("keeps text typed while the events were being fetched", async () => {
    const file = addNote("2026-12-27", "awal");
    vi.mocked(fetchEvents).mockImplementation(async () => {
      contents.set(file, "awal dan ketikan baru");
      return [event("Rapat")];
    });
    await fillAgenda(file, day("2026-12-27"), false);
    expect(contents.get(file)).toMatch(/## Notes\n\nawal dan ketikan baru$/);
  });

  it("saves open editors before writing", async () => {
    const file = addNote("2026-12-27");
    const view = new MarkdownView({} as WorkspaceLeaf);
    view.file = file;
    vi.mocked(window.app.workspace.iterateAllLeaves).mockImplementation((cb) =>
      cb({ view } as unknown as WorkspaceLeaf)
    );
    vi.mocked(view.save).mockImplementation(async () => {
      contents.set(file, "belum tersimpan");
    });
    await fillAgenda(file, day("2026-12-27"), false);
    expect(contents.get(file)).toMatch(/## Notes\n\nbelum tersimpan$/);
  });

  it("lets Templater fill a new note first", async () => {
    vi.useFakeTimers();
    const file = addNote("2026-12-27");
    setTimeout(() => {
      expect(contents.get(file)).toBe("");
      contents.set(file, "# Dari template\n");
      window.app.vault.trigger("modify", file);
    }, 400);
    const done = fillAgenda(file, day("2026-12-27"), true);
    await vi.advanceTimersByTimeAsync(5000);
    await done;
    expect(contents.get(file)).toMatch(/^# Dari template\n\n## Agenda\n/);
  });

  it("waits for a Templater prompt", async () => {
    vi.useFakeTimers();
    const file = addNote("2026-12-27");
    const pending = new Set([file.path]);
    Object.assign(window.app, {
      plugins: {
        getPlugin: (id: string) =>
          id === "templater-obsidian"
            ? { templater: { files_with_pending_templates: pending } }
            : null,
      },
    });
    const done = fillAgenda(file, day("2026-12-27"), true);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(fetchEvents).not.toHaveBeenCalled();
    pending.clear();
    await vi.advanceTimersByTimeAsync(2000);
    await done;
    expect(contents.get(file)).toContain("Rapat");
  });

  it("leaves the note alone when fetching fails, and complains once", async () => {
    vi.mocked(fetchEvents).mockRejectedValue(
      new HelperError("permission_denied", "")
    );
    const file = addNote("2026-12-27", "isi");
    await fillAgenda(file, day("2026-12-27"), false);
    await fillAgenda(file, day("2026-12-27"), false);
    expect(contents.get(file)).toBe("isi");
    expect(notices()).toEqual([expect.stringContaining("izin Calendar ditolak")]);
  });

  it("does nothing when switched off", async () => {
    settings.set({ ...defaultSettings, agendaAutoFill: false });
    await fillAgenda(addNote("2026-12-27"), day("2026-12-27"), false);
    expect(fetchEvents).not.toHaveBeenCalled();
  });
});

describe("refreshAgenda", () => {
  it("clears a past day that a click would have kept", async () => {
    const file = addNote("2020-01-01");
    await fillAgenda(file, day("2020-01-01"), false);
    vi.mocked(fetchEvents).mockResolvedValue([]);

    await fillAgenda(file, day("2020-01-01"), false);
    expect(contents.get(file)).toContain("Rapat");

    vi.mocked(window.app.workspace.getActiveFile).mockReturnValue(file);
    await refreshAgenda();
    expect(contents.get(file)).toContain("- Tidak ada agenda");
    expect(notices()).toEqual(["CalGet: agenda 1 Jan 2020 diperbarui."]);
  });

  it("uses the picked date when the active note is not a daily note", async () => {
    const file = addNote("2026-12-27");
    vi.mocked(window.app.workspace.getActiveFile).mockReturnValue(
      createFile("2026-12-05")
    );
    selectedDate.set(day("2026-12-27"));
    await refreshAgenda();
    expect(contents.get(file)).toContain("Rapat");
    await refreshAgenda();
    expect(notices()[1]).toBe("CalGet: tidak ada perubahan untuk 27 Dec 2026.");
  });

  it("does not create a note", async () => {
    selectedDate.set(day("2026-12-27"));
    await refreshAgenda();
    expect(window.app.vault.create).not.toHaveBeenCalled();
    expect(notices()).toEqual([
      expect.stringContaining("belum ada daily note untuk 27 Dec 2026"),
    ]);
  });

  it("ignores a second click while running", async () => {
    addNote("2026-12-27");
    selectedDate.set(day("2026-12-27"));
    await Promise.all([refreshAgenda(), refreshAgenda()]);
    const manual = vi.mocked(fetchEvents).mock.calls.filter(([, , m]) => m);
    expect(manual).toHaveLength(1);
  });

  it("reports broken markers without writing", async () => {
    const file = addNote("2026-12-27", "%% calget:start %%\nisi");
    selectedDate.set(day("2026-12-27"));
    await refreshAgenda();
    expect(contents.get(file)).toBe("%% calget:start %%\nisi");
    expect(notices()).toEqual([expect.stringContaining("tidak lengkap")]);
  });
});
