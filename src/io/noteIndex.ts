import type { Moment } from "moment";
import { normalizePath, TFile, TFolder, Vault } from "obsidian";
import { getDateUID } from "obsidian-daily-notes-interface";

/**
 * The notes in a folder by date. Skips attachments that are named after a
 * date: the agenda is written to these files, which would destroy an image.
 */
export function indexNotes(
  folderPath: string,
  granularity: "day" | "week",
  getDate: (file: TFile) => Moment | null
): Record<string, TFile> {
  const folder = window.app.vault.getAbstractFileByPath(
    normalizePath(folderPath)
  );
  if (!(folder instanceof TFolder)) {
    throw new Error(`Folder not found: ${folderPath}`);
  }
  const notes: Record<string, TFile> = {};
  Vault.recurseChildren(folder, (file) => {
    if (
      file instanceof TFile &&
      file.extension === "md" &&
      // Parsing a date is slow, and the folder can be the whole vault.
      /\p{N}/u.test(file.basename)
    ) {
      const date = getDate(file);
      if (date) {
        notes[getDateUID(date, granularity)] = file;
      }
    }
  });
  return notes;
}
