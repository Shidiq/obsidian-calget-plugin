import type { Moment } from "moment";
import { MarkdownView, Notice, type TFile } from "obsidian";
import { getDailyNote, getDateFromFile } from "obsidian-daily-notes-interface";
import { get } from "svelte/store";

import { getNotesHeading } from "src/settings";
import { dailyNotes, refreshing, selectedDate, settings } from "src/ui/stores";

import { type BlockResult, writeAgendaBlock } from "./block";
import { fetchAgenda } from "./fetch";
import { toAgendaLines } from "./format";
import { canReadCalendar, describeError } from "./helper";
import { showAgenda } from "./panel";

const BROKEN_MARKERS =
  "CalGet: penanda agenda di note ini tidak lengkap atau ganda, jadi tidak ada yang ditulis. Perbaiki atau hapus baris %% calget:… %% lalu coba lagi.";

const QUIET_MS = 1000;
const MAX_WAIT_MS = 60 * 1000;

/** The last job per note; the next one starts when it is done. */
const queue = new Map<TFile, Promise<unknown>>();
const filling = new Set<TFile>();
let lastFillError = "";

function enqueue<T>(file: TFile, job: () => Promise<T>): Promise<T> {
  const run = (queue.get(file) ?? Promise.resolve()).then(job);
  const settled = run
    .catch(() => {})
    .then(() => {
      if (queue.get(file) === settled) {
        queue.delete(file);
      }
    });
  queue.set(file, settled);
  return run;
}

/**
 * Templater fills a new note 300 ms after it appears, and applies a folder
 * template only if the note is still empty by then.
 */
function waitForTemplates(file: TFile): Promise<void> {
  const { vault } = window.app;
  const isPending = () =>
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (window.app as any).plugins
      .getPlugin("templater-obsidian")
      ?.templater?.files_with_pending_templates?.has(file.path);

  return new Promise((resolve) => {
    const start = Date.now();
    let lastChange = start;
    const ref = vault.on("modify", (changed) => {
      if (changed === file) {
        lastChange = Date.now();
      }
    });
    const timer = setInterval(() => {
      const now = Date.now();
      const isBusy = now - lastChange < QUIET_MS || isPending();
      if (!isBusy || now - start > MAX_WAIT_MS) {
        clearInterval(timer);
        vault.offref(ref);
        resolve();
      }
    }, 100);
  });
}

/** Saves what is being typed in the note, so that no merge is needed. */
async function saveOpenEditors(file: TFile): Promise<void> {
  const views: MarkdownView[] = [];
  window.app.workspace.iterateAllLeaves(({ view }) => {
    if (view instanceof MarkdownView && view.file === file) {
      views.push(view);
    }
  });
  for (const view of views) {
    await view.save();
  }
}

async function updateAgenda(
  file: TFile,
  date: Moment,
  isManual: boolean
): Promise<BlockResult["kind"]> {
  const { vault } = window.app;
  const options = get(settings);
  const lines = toAgendaLines(await fetchAgenda(date, isManual));
  const write = (content: string) =>
    writeAgendaBlock(content, lines, {
      heading: options.agendaHeading,
      notesHeading: getNotesHeading(options),
      // An empty answer about the past may just mean that an account is gone.
      keepHistory: !isManual && date.isBefore(window.moment(), "day"),
    });

  await saveOpenEditors(file);
  let kind: BlockResult["kind"] = "unchanged";
  // Obsidian skips the write when the callback returns the same content.
  await vault.process(file, (content) => {
    const result = write(content);
    kind = result.kind;
    return result.kind === "write" ? result.content : content;
  });
  return kind;
}

/** Fills in the agenda of a note that was just opened from the calendar. */
export async function fillAgenda(
  file: TFile,
  date: Moment,
  isNew: boolean
): Promise<void> {
  if (
    !canReadCalendar() ||
    !get(settings).agendaAutoFill ||
    filling.has(file)
  ) {
    return;
  }
  filling.add(file);
  try {
    if (isNew) {
      await waitForTemplates(file);
    }
    const kind = await enqueue(file, () => updateAgenda(file, date, false));
    lastFillError = "";
    if (kind === "broken") {
      new Notice(BROKEN_MARKERS);
    }
  } catch (err) {
    console.error(`[CalGet] No agenda for '${file.path}'`, err);
    // Clicking through a month must not repeat the same complaint.
    const message = describeError(err);
    if (message !== lastFillError) {
      new Notice(`CalGet: ${message}`);
      lastFillError = message;
    }
  } finally {
    filling.delete(file);
  }
}

/** The active daily note, or else the one for the date picked in the calendar. */
function getRefreshTarget(): { file: TFile | null; date: Moment } {
  dailyNotes.reindex();
  const notes = get(dailyNotes);
  const active = window.app.workspace.getActiveFile();
  const activeDate =
    active && Object.values(notes).includes(active)
      ? getDateFromFile(active, "day")
      : null;
  if (activeDate) {
    return { file: active, date: activeDate };
  }
  const date = get(selectedDate) ?? window.moment();
  return { file: getDailyNote(date, notes), date };
}

export async function refreshAgenda(): Promise<void> {
  if (get(refreshing)) {
    return;
  }
  const { file, date } = getRefreshTarget();
  const label = date.format("D MMM YYYY");
  refreshing.set(true);
  try {
    if (!file) {
      await fetchAgenda(date, true);
      new Notice(
        `CalGet: belum ada daily note untuk ${label}, jadi agenda hanya tampil di panel.`
      );
      return;
    }
    const kind = await enqueue(file, () => updateAgenda(file, date, true));
    new Notice(
      {
        write: `CalGet: agenda ${label} diperbarui.`,
        unchanged: `CalGet: tidak ada perubahan untuk ${label}.`,
        broken: BROKEN_MARKERS,
      }[kind]
    );
  } catch (err) {
    console.error(`[CalGet] Refresh failed for ${label}`, err);
    new Notice(`CalGet: gagal memperbarui agenda ${label}: ${describeError(err)}`);
  } finally {
    refreshing.set(false);
    void showAgenda(get(selectedDate) ?? window.moment());
  }
}
