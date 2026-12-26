import type { Moment } from "moment";

export interface IAgendaEvent {
  title: string;
  start: string;
  end: string;
  allDay: boolean;
  location: string;
  calendar: string;
  status: "none" | "confirmed" | "tentative" | "canceled";
}

export interface IFormatOptions {
  showLocation: boolean;
  showCalendar: boolean;
}

export const NO_AGENDA = "- Tidak ada agenda";

// With a scheme, or a bare domain followed by a path ("zoom.us/j/1").
const LINK = /[a-z][a-z0-9+.-]*:\/\/\S+|(?:[a-z0-9-]+\.)+[a-z]{2,}\/\S*/gi;

/**
 * Meeting links often sit in the location field, passcode included, and the
 * vault syncs to the cloud.
 */
export function withoutLinks(text: string): string {
  return text.replace(LINK, " ").replace(/^[\s,;|-]+|[\s,;|-]+$/g, "");
}

function escapeMarkdown(text: string): string {
  return text
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[\\`*_[\]<>#|~=$%^&]/g, "\\$&");
}

/** The agenda of one day as Markdown bullets. */
export function formatAgenda(
  events: IAgendaEvent[],
  date: Moment,
  { showLocation, showCalendar }: IFormatOptions
): string[] {
  const { moment } = window;
  const dayStart = date.clone().startOf("day");
  const dayEnd = dayStart.clone().add(1, "day");
  const time = (at: Moment) => at.clone().locale("en").format("HH:mm");

  const lines = events
    .map((event) => ({
      ...event,
      start: moment(event.start),
      end: moment(event.end),
    }))
    .filter(
      ({ status, start, end }) =>
        status !== "canceled" &&
        start.isBefore(dayEnd) &&
        (end.isAfter(dayStart) || start.isSameOrAfter(dayStart))
    )
    .sort(
      (a, b) =>
        Number(b.allDay) - Number(a.allDay) ||
        a.start.valueOf() - b.start.valueOf() ||
        a.end.valueOf() - b.end.valueOf() ||
        a.title.localeCompare(b.title)
    )
    .map(({ title, start, end, allDay, location, calendar }) => {
      const name = escapeMarkdown(withoutLinks(title)) || "(Tanpa judul)";
      const place = showLocation && escapeMarkdown(withoutLinks(location));
      const details =
        (place ? ` (${place})` : "") +
        (showCalendar ? ` · ${escapeMarkdown(calendar)}` : "");

      if (allDay) {
        return `- Sepanjang hari: ${name}${details}`;
      }
      const from = time(moment.max(start, dayStart));
      const to = end.isBefore(dayEnd) ? time(end) : "24:00";
      const range = start.isSame(end) ? from : `${from}–${to}`;
      const part = end.isAfter(dayEnd)
        ? " (berlanjut)"
        : start.isBefore(dayStart)
          ? " (lanjutan)"
          : "";
      return `- ${range}${part} **${name}**${details}`;
    });

  return lines.length ? lines : [NO_AGENDA];
}
