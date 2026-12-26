import type { Moment } from "moment";
import { Platform } from "obsidian";

import type { IAgendaEvent } from "./format";

export interface ICalendarInfo {
  id: string;
  title: string;
  color: string;
  account: string;
}

const SECOND = 1000;

/** `code` comes from the helper, or is "helper_missing" or "timeout". */
export class HelperError extends Error {
  constructor(
    readonly code: string,
    message: string
  ) {
    super(message);
  }
}

/** Only a Mac has Calendar.app and can run the helper. */
export function canReadCalendar(): boolean {
  // Mobile emulation counts as a desktop app, but blocks Node modules.
  return Platform.isDesktopApp && Platform.isMacOS && !Platform.isMobile;
}

export function parseHelperOutput<T>(
  error: { code?: unknown; killed?: boolean; message: string } | null,
  stdout: string
): T {
  if (error?.code === "ENOENT") {
    throw new HelperError("helper_missing", error.message);
  }
  if (error?.killed) {
    throw new HelperError("timeout", error.message);
  }
  let output;
  try {
    output = JSON.parse(stdout);
  } catch {
    throw new HelperError("internal", error?.message ?? "Unreadable output");
  }
  if (!output.ok) {
    throw new HelperError(output.error.code, output.error.message);
  }
  return output;
}

function runHelper<T>(args: string[], timeout: number): Promise<T> {
  if (!canReadCalendar()) {
    throw new HelperError("internal", "Calendar is only available on a Mac");
  }
  // Required here, not imported: these modules do not exist on mobile.
  /* eslint-disable @typescript-eslint/no-require-imports */
  const { execFile } =
    require("child_process") as typeof import("child_process");
  const { homedir } = require("os") as typeof import("os");
  /* eslint-enable @typescript-eslint/no-require-imports */
  const helper = `${homedir()}/Library/Application Support/obsidian-calget/calget-helper`;

  return new Promise((resolve, reject) => {
    execFile(helper, args, { timeout }, (error, stdout) => {
      try {
        resolve(parseHelperOutput<T>(error, stdout));
      } catch (err) {
        reject(err);
      }
    });
  });
}

/** `request` may show the macOS permission dialog and waits for the answer. */
export async function fetchCalendars(
  request: boolean
): Promise<ICalendarInfo[]> {
  const { calendars } = await runHelper<{ calendars: ICalendarInfo[] }>(
    ["calendars", ...(request ? ["--request"] : [])],
    request ? 120 * SECOND : 10 * SECOND
  );
  return calendars;
}

/** The events of one day. `calendars` is a list of ids, or null for all. */
export async function fetchEvents(
  date: Moment,
  calendars: string[] | null,
  refresh: boolean
): Promise<IAgendaEvent[]> {
  const day = (at: Moment) => at.locale("en").format("YYYY-MM-DD");
  const { events } = await runHelper<{ events: IAgendaEvent[] }>(
    [
      "events",
      "--from",
      day(date.clone()),
      "--to",
      day(date.clone().add(1, "day")),
      ...(calendars ? ["--calendars", calendars.join(",")] : []),
      ...(refresh ? ["--refresh"] : []),
    ],
    15 * SECOND
  );
  return events;
}

/** What went wrong, for the user. */
export function describeError(err: unknown): string {
  const code = err instanceof HelperError ? err.code : "";
  switch (code) {
    case "permission_denied":
      return "izin Calendar ditolak. Buka System Settings → Privacy & Security → Calendars, lalu beri Obsidian Full Access.";
    case "not_determined":
      return "akses Calendar belum diizinkan. Buka setelan CalGet, lalu tekan Uji akses.";
    case "helper_missing":
      return "helper belum terpasang. Jalankan npm run build:helper di folder kode plugin.";
    case "timeout":
      return "Calendar tidak merespons. Coba lagi.";
    default:
      return `terjadi kesalahan (${err instanceof Error ? err.message : err}).`;
  }
}
