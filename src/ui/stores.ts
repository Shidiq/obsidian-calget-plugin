import type { Moment } from "moment";
import type { TFile } from "obsidian";
import {
  getDailyNoteSettings,
  getDateFromFile,
} from "obsidian-daily-notes-interface";
import { writable } from "svelte/store";

import { indexNotes } from "src/io/noteIndex";
import { getAllWeeklyNotes } from "src/io/weeklyNotes";
import { defaultSettings, type ISettings } from "src/settings";

import { getDateUIDFromFile } from "./utils";

function createDailyNotesStore() {
  let hasError = false;
  const store = writable<Record<string, TFile>>({});
  return {
    reindex: () => {
      try {
        const { folder = "" } = getDailyNoteSettings();
        const dailyNotes = indexNotes(folder, "day", (file) =>
          getDateFromFile(file, "day")
        );
        store.set(dailyNotes);
        hasError = false;
      } catch (err) {
        if (!hasError) {
          // Avoid error being shown multiple times
          console.log("[CalGet] Failed to find daily notes folder", err);
        }
        store.set({});
        hasError = true;
      }
    },
    ...store,
  };
}

function createWeeklyNotesStore() {
  let hasError = false;
  const store = writable<Record<string, TFile>>({});
  return {
    reindex: () => {
      try {
        const weeklyNotes = getAllWeeklyNotes();
        store.set(weeklyNotes);
        hasError = false;
      } catch (err) {
        if (!hasError) {
          // Avoid error being shown multiple times
          console.log("[CalGet] Failed to find weekly notes folder", err);
        }
        store.set({});
        hasError = true;
      }
    },
    ...store,
  };
}

export const settings = writable<ISettings>(defaultSettings);
export const dailyNotes = createDailyNotesStore();
export const weeklyNotes = createWeeklyNotesStore();

function createSelectedFileStore() {
  const store = writable<string | null>(null);

  return {
    setFile: (file: TFile | null) => {
      const id = getDateUIDFromFile(file);
      store.set(id);
    },
    ...store,
  };
}

export const activeFile = createSelectedFileStore();

/** The day last picked in the calendar or opened as a daily note. */
export const selectedDate = writable<Moment | null>(null);

/** Whether a manual agenda refresh is running. */
export const refreshing = writable(false);
