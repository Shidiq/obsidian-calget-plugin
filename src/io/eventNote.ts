import type { Moment } from "moment";
import { normalizePath, type TFile } from "obsidian";
import {
  DEFAULT_DAILY_NOTE_FORMAT,
  getDailyNote,
  getDailyNoteSettings,
} from "obsidian-daily-notes-interface";
import { get } from "svelte/store";

import { dailyNotes, settings } from "src/ui/stores";

import { tryToCreateNote } from "./createNote";

const MAX_TITLE_LENGTH = 100;

/**
 * shortcut: events with the same title on one day share a note; add the start
 * time to the name if that turns out to matter.
 */
export function getEventNoteName(title: string, date: Moment): string {
  const safeTitle = [
    ...title
      // Not allowed in file names, or in links to them.
      .replace(/[\\/:*?"<>|#^[\]]/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
  ]
    .slice(0, MAX_TITLE_LENGTH)
    .join("")
    .replace(/[\s.]+$/, "");
  const day = date.clone().locale("en").format("YYYY-MM-DD");
  return `${day} ${safeTitle || "Agenda"}`;
}

/** Opens the note of an agenda item, or creates it as a child of the day. */
export async function openEventNote(
  title: string,
  date: Moment,
  inNewSplit: boolean
): Promise<void> {
  const { fileManager, metadataCache, vault, workspace } = window.app;
  const name = getEventNoteName(title, date);

  const existing = metadataCache.getFirstLinkpathDest(name, "");
  if (existing) {
    await workspace
      .getLeaf(inNewSplit ? "split" : false)
      .openFile(existing, { active: true });
    return;
  }

  const create = (): Promise<TFile> => {
    const daily = getDailyNote(date, get(dailyNotes));
    const folder = fileManager.getNewFileParent(daily?.path ?? "").path;
    const path = normalizePath(`${folder}/${name}.md`);
    const parent = daily
      ? metadataCache.fileToLinktext(daily, path)
      : date.format(getDailyNoteSettings().format || DEFAULT_DAILY_NOTE_FORMAT);
    return vault.create(
      path,
      `---\nparent: ${JSON.stringify(`[[${parent}]]`)}\n---\n\n`
    );
  };

  await tryToCreateNote(
    { title: "Note agenda baru", filename: name, create },
    inNewSplit,
    get(settings)
  );
}
