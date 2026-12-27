import type { Moment } from "moment";

export interface IAgendaEvent {
  title: string;
  start: string;
  end: string;
  allDay: boolean;
  location: string;
  calendar: string;
  /** The calendar's color as #rrggbb, or empty. */
  color: string;
  status: "none" | "confirmed" | "tentative" | "canceled";
}

export interface IFormatOptions {
  showLocation: boolean;
  showCalendar: boolean;
}

/** One agenda line, as plain text. */
export interface IAgendaItem {
  /** "09:00–10:30", "22:00–24:00 (berlanjut)" or "Sepanjang hari". */
  time: string;
  title: string;
  location: string;
  calendar: string;
  color: string;
}

export const NO_AGENDA = "- Tidak ada agenda";

const ALL_DAY = "Sepanjang hari";
const SPECIAL = "[\\\\`*_[\\]<>#|~=$%^&]";

// With a scheme, or a bare domain followed by a path ("zoom.us/j/1").
const LINK = /[a-z][a-z0-9+.-]*:\/\/\S+|(?:[a-z0-9-]+\.)+[a-z]{2,}\/\S*/gi;

/**
 * Meeting links often sit in the location field, passcode included, and the
 * vault syncs to the cloud.
 */
export function withoutLinks(text: string): string {
  return text.replace(LINK, " ").replace(/^[\s,;|-]+|[\s,;|-]+$/g, "");
}

const plain = (text: string) => withoutLinks(text.replace(/\s+/g, " "));

const escapeMarkdown = (text: string) =>
  text.replace(new RegExp(SPECIAL, "g"), "\\$&");

const unescapeMarkdown = (text: string) =>
  text.replace(new RegExp(`\\\\(${SPECIAL})`, "g"), "$1");

/** The events of one day, in display order. */
export function toAgendaItems(
  events: IAgendaEvent[],
  date: Moment,
  { showLocation, showCalendar }: IFormatOptions
): IAgendaItem[] {
  const { moment } = window;
  const dayStart = date.clone().startOf("day");
  const dayEnd = dayStart.clone().add(1, "day");
  const time = (at: Moment) => at.clone().locale("en").format("HH:mm");

  return events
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
    .map(({ title, start, end, allDay, location, calendar, color }) => {
      const from = time(moment.max(start, dayStart));
      const to = end.isBefore(dayEnd) ? time(end) : "24:00";
      const range = start.isSame(end) ? from : `${from}–${to}`;
      const part = end.isAfter(dayEnd)
        ? " (berlanjut)"
        : start.isBefore(dayStart)
          ? " (lanjutan)"
          : "";
      return {
        time: allDay ? ALL_DAY : range + part,
        title: plain(title) || "(Tanpa judul)",
        location: showLocation ? plain(location) : "",
        calendar: showCalendar ? plain(calendar) : "",
        color,
      };
    });
}

/** Agenda items as Markdown bullets. */
export function toAgendaLines(items: IAgendaItem[]): string[] {
  const lines = items.map(({ time, title, location, calendar }) => {
    const name = escapeMarkdown(title);
    // Bold tells a title apart from the details, also when it is read back.
    const isPlain = time === ALL_DAY && !location && !calendar;
    return (
      `- ${time}${time === ALL_DAY ? ":" : ""} ` +
      (isPlain ? name : `**${name}**`) +
      (location ? ` (${escapeMarkdown(location)})` : "") +
      (calendar ? ` · ${escapeMarkdown(calendar)}` : "")
    );
  });
  return lines.length ? lines : [NO_AGENDA];
}

/** The reverse of `toAgendaLines`, for devices that only have the note. */
export function fromAgendaLines(lines: string[]): IAgendaItem[] {
  return lines
    .filter((line) => line !== NO_AGENDA)
    .map((line) => {
      const text = line.replace(/^\s*[-*+]\s+/, "");
      const allDay = text.startsWith(`${ALL_DAY}: `);
      const rest = allDay ? text.slice(ALL_DAY.length + 2) : text;
      const [, time = "", title = rest, location = "", calendar = ""] =
        /^(?:(\d\d:\d\d\S*(?: \((?:berlanjut|lanjutan)\))?) )?\*\*(.*)\*\*(?: \((.*)\))?(?: · (.*))?$/.exec(
          rest
        ) ?? [];
      return {
        time: allDay ? ALL_DAY : time,
        title: unescapeMarkdown(title),
        location: unescapeMarkdown(location),
        calendar: unescapeMarkdown(calendar),
        color: "",
      };
    });
}
