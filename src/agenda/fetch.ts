import type { Moment } from "moment";
import { get } from "svelte/store";

import { settings } from "src/ui/stores";

import { type IAgendaItem, toAgendaItems } from "./format";
import { fetchEvents } from "./helper";

const answers = new Map<string, Promise<IAgendaItem[]>>();

/**
 * The agenda of one day, from Calendar. A click needs it twice, for the note
 * and for the panel, so requests that overlap share one answer.
 */
export function fetchAgenda(
  date: Moment,
  isManual: boolean
): Promise<IAgendaItem[]> {
  const { agendaCalendars, agendaShowLocation, agendaShowCalendar } =
    get(settings);
  const format = {
    showLocation: agendaShowLocation,
    showCalendar: agendaShowCalendar,
  };
  const key = JSON.stringify([date.clone().startOf("day").valueOf(), agendaCalendars, format]);
  const pending = answers.get(key);
  if (pending && !isManual) {
    return pending;
  }
  const answer = fetchEvents(date, agendaCalendars, isManual)
    .then((events) => toAgendaItems(events, date, format))
    .finally(() => {
      if (answers.get(key) === answer) {
        answers.delete(key);
      }
    });
  answers.set(key, answer);
  return answer;
}
