import type { Moment } from "moment";
import { getDailyNote } from "obsidian-daily-notes-interface";
import { get, writable } from "svelte/store";

import { dailyNotes } from "src/ui/stores";

import { readAgendaBlock } from "./block";
import { fetchAgenda } from "./fetch";
import { fromAgendaLines, type IAgendaItem } from "./format";
import { canReadCalendar, describeError, HelperError } from "./helper";

export type PanelState = { day: string } & (
  | { kind: "loading" }
  | { kind: "items"; items: IAgendaItem[] }
  | { kind: "message"; text: string }
  | { kind: "denied" | "error"; text: string }
);

/** What the agenda list below the calendar shows. */
export const agendaPanel = writable<PanelState>({ day: "", kind: "loading" });

let latest = 0;

const capitalize = (text: string) => text[0].toUpperCase() + text.slice(1);

/** The agenda recorded in the day's note; null without a note or a block. */
async function readRecorded(date: Moment): Promise<IAgendaItem[] | null> {
  const note = getDailyNote(date, get(dailyNotes));
  const lines =
    note && readAgendaBlock(await window.app.vault.cachedRead(note));
  return lines && fromAgendaLines(lines);
}

async function load(day: string, date: Moment): Promise<PanelState> {
  if (!canReadCalendar()) {
    const items = await readRecorded(date);
    return items
      ? { day, kind: "items", items }
      : {
          day,
          kind: "message",
          text: "Agenda tanggal ini belum tercatat. Buka tanggalnya di Mac untuk mengisinya.",
        };
  }
  try {
    let items = await fetchAgenda(date, false);
    if (!items.length && date.isBefore(window.moment(), "day")) {
      // The note keeps past events that Calendar no longer has.
      items = (await readRecorded(date)) ?? items;
    }
    return { day, kind: "items", items };
  } catch (err) {
    const isDenied =
      err instanceof HelperError &&
      ["permission_denied", "not_determined"].includes(err.code);
    return {
      day,
      kind: isDenied ? "denied" : "error",
      text: capitalize(describeError(err)),
    };
  }
}

/** Loads a day into the panel. Only the last day asked for is shown. */
export async function showAgenda(date: Moment): Promise<void> {
  const turn = ++latest;
  const day = date.clone().locale("en").format("YYYY-MM-DD");
  if (get(agendaPanel).day !== day) {
    agendaPanel.set({ day, kind: "loading" });
  }
  const state = await load(day, date);
  if (turn === latest) {
    agendaPanel.set(state);
  }
}
