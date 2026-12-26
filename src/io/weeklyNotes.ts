// Adapted from obsidian-daily-notes-interface 0.9.5 (MIT, Liam Cain).
// The library takes weekly note settings from the plugin with id "calendar",
// so without Periodic Notes it would never see the ones set in CalGet.
import type { Moment } from "moment";
import { normalizePath, TFile, TFolder, Vault } from "obsidian";
import {
  getDateUID,
  getTemplateInfo,
  getWeeklyNoteSettings as getPeriodicNotesSettings,
} from "obsidian-daily-notes-interface";
import { get } from "svelte/store";

import { DEFAULT_WEEK_FORMAT } from "src/constants";
import { appHasPeriodicNotesPluginLoaded } from "src/settings";
import { settings } from "src/ui/stores";

const WEEKDAYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

export function getWeeklyNoteSettings(): {
  format: string;
  folder: string;
  template: string;
} {
  if (appHasPeriodicNotesPluginLoaded()) {
    const { format, folder = "", template = "" } = getPeriodicNotesSettings();
    return { format: format || DEFAULT_WEEK_FORMAT, folder, template };
  }
  const { weeklyNoteFormat, weeklyNoteFolder, weeklyNoteTemplate } =
    get(settings);
  return {
    format: weeklyNoteFormat || DEFAULT_WEEK_FORMAT,
    folder: weeklyNoteFolder.trim(),
    template: weeklyNoteTemplate.trim(),
  };
}

/** The week a note stands for, or null if its name is not a weekly note's. */
export function getWeekFromBasename(basename: string): Moment | null {
  const format = getWeeklyNoteSettings().format.split("/").pop() ?? "";
  const date = window.moment(basename, format, true);
  if (!date.isValid()) {
    return null;
  }
  const tokens = format.replace(/\[[^\]]*\]/g, "");
  if (/w/i.test(tokens) && /[MD]/.test(tokens)) {
    // The month and day would win over the week number.
    return window.moment(basename, format.replace(/[MD]{1,4}/g, ""), false);
  }
  return date;
}

export function getAllWeeklyNotes(): Record<string, TFile> {
  const folder = window.app.vault.getAbstractFileByPath(
    normalizePath(getWeeklyNoteSettings().folder)
  );
  if (!(folder instanceof TFolder)) {
    throw new Error("Failed to find weekly notes folder");
  }
  const weeklyNotes: Record<string, TFile> = {};
  Vault.recurseChildren(folder, (note) => {
    if (note instanceof TFile) {
      const date = getWeekFromBasename(note.basename);
      if (date) {
        weeklyNotes[getDateUID(date, "week")] = note;
      }
    }
  });
  return weeklyNotes;
}

export async function createWeeklyNote(date: Moment): Promise<TFile> {
  const { vault } = window.app;
  const { template, format, folder } = getWeeklyNoteSettings();
  const [contents, folds] = await getTemplateInfo(template);
  const title = date.format(format);
  const path = normalizePath(`${folder}/${title}.md`);

  const parent = path.slice(0, Math.max(0, path.lastIndexOf("/")));
  if (parent && !vault.getAbstractFileByPath(parent)) {
    await vault.createFolder(parent);
  }

  const now = window.moment();
  const body = contents
    .replace(
      /{{\s*(date|time)\s*(([+-]\d+)([yqmwdhs]))?\s*(:.+?)?}}/gi,
      (_match, _name, calc, delta, unit, momentFormat) => {
        const current = date.clone().set({
          hour: now.get("hour"),
          minute: now.get("minute"),
          second: now.get("second"),
        });
        if (calc) {
          current.add(parseInt(delta, 10), unit);
        }
        return current.format(
          momentFormat ? momentFormat.substring(1).trim() : format
        );
      }
    )
    .replace(/{{\s*title\s*}}/gi, title)
    .replace(
      /{{\s*(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\s*:(.*?)}}/gi,
      (_match, name: string, momentFormat: string) => {
        const firstDay = window.moment.localeData().firstDayOfWeek();
        const day = (WEEKDAYS.indexOf(name.toLowerCase()) - firstDay + 7) % 7;
        return date.clone().weekday(day).format(momentFormat.trim());
      }
    );

  const note = await vault.create(path, body);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (window.app as any).foldManager.save(note, folds);
  return note;
}
