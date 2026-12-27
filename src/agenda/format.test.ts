import { describe, expect, it } from "vitest";

import {
  fromAgendaLines,
  type IAgendaEvent,
  toAgendaItems,
  toAgendaLines,
  withoutLinks,
} from "./format";

const OPTIONS = { showLocation: true, showCalendar: false };

function event(overrides: Partial<IAgendaEvent>): IAgendaEvent {
  return {
    title: "Rapat",
    start: "2026-12-27T09:00:00",
    end: "2026-12-27T10:30:00",
    allDay: false,
    location: "",
    calendar: "Kerja",
    color: "",
    status: "confirmed",
    ...overrides,
  };
}

const format = (events: Partial<IAgendaEvent>[], day = "2026-12-27") =>
  toAgendaLines(toAgendaItems(events.map(event), window.moment(day), OPTIONS));

describe("agenda lines", () => {
  it("puts all-day events first, then sorts by start time", () => {
    expect(
      format([
        {
          title: "Bimbingan S2",
          start: "2026-12-27T13:00:00",
          end: "2026-12-27T14:00:00",
        },
        { title: "Rapat Prodi", location: "Ruang S2.01" },
        {
          title: "Libur Natal",
          allDay: true,
          start: "2026-12-27T00:00:00",
          end: "2026-12-27T23:59:59",
        },
      ])
    ).toEqual([
      "- Sepanjang hari: Libur Natal",
      "- 09:00–10:30 **Rapat Prodi** (Ruang S2.01)",
      "- 13:00–14:00 **Bimbingan S2**",
    ]);
  });

  it("splits an event that crosses midnight", () => {
    const night = {
      title: "Jaga",
      start: "2026-12-27T22:00:00",
      end: "2026-12-28T02:00:00",
    };
    expect(format([night])).toEqual(["- 22:00–24:00 (berlanjut) **Jaga**"]);
    expect(format([night], "2026-12-28")).toEqual([
      "- 00:00–02:00 (lanjutan) **Jaga**",
    ]);
    expect(format([night], "2026-12-29")).toEqual(["- Tidak ada agenda"]);
  });

  it("shows a timed multi-day event on every day it covers", () => {
    const trip = {
      title: "Survei",
      start: "2026-12-26T08:00:00",
      end: "2026-12-28T17:00:00",
    };
    expect(
      ["2026-12-26", "2026-12-27", "2026-12-28"].map(
        (day) => format([trip], day)[0]
      )
    ).toEqual([
      "- 08:00–24:00 (berlanjut) **Survei**",
      "- 00:00–24:00 (berlanjut) **Survei**",
      "- 00:00–17:00 (lanjutan) **Survei**",
    ]);
  });

  it("shows an all-day multi-day event on every day it covers", () => {
    const leave = {
      title: "Cuti",
      allDay: true,
      start: "2026-12-26T00:00:00",
      end: "2026-12-27T23:59:59",
    };
    expect(format([leave])).toEqual(["- Sepanjang hari: Cuti"]);
    expect(format([leave], "2026-12-28")).toEqual(["- Tidak ada agenda"]);
  });

  it("does not repeat an event that ends exactly at midnight", () => {
    const late = {
      start: "2026-12-27T22:00:00",
      end: "2026-12-28T00:00:00",
    };
    expect(format([late])).toEqual(["- 22:00–24:00 **Rapat**"]);
    expect(format([late], "2026-12-28")).toEqual(["- Tidak ada agenda"]);
  });

  it("shows one time for an event without duration", () => {
    expect(format([{ end: "2026-12-27T09:00:00" }])).toEqual([
      "- 09:00 **Rapat**",
    ]);
    const midnight = {
      start: "2026-12-27T00:00:00",
      end: "2026-12-27T00:00:00",
    };
    expect(format([midnight])).toEqual(["- 00:00 **Rapat**"]);
  });

  it("leaves out canceled events", () => {
    expect(format([{ status: "canceled" }])).toEqual(["- Tidak ada agenda"]);
  });

  it("escapes Markdown and Obsidian syntax", () => {
    expect(format([{ title: "a*b_c [[x]] #tag `k` ==h== $m$ <b>" }])).toEqual([
      "- 09:00–10:30 **a\\*b\\_c \\[\\[x\\]\\] \\#tag \\`k\\` \\=\\=h\\=\\= \\$m\\$ \\<b\\>**",
    ]);
  });

  it("keeps a title with a marker in it on one harmless line", () => {
    expect(format([{ title: "Diskon\n%% calget:end %%" }])).toEqual([
      "- 09:00–10:30 **Diskon \\%\\% calget:end \\%\\%**",
    ]);
  });

  it("names an untitled event", () => {
    expect(format([{ title: " \n " }])).toEqual([
      "- 09:00–10:30 **(Tanpa judul)**",
    ]);
  });

  it("follows the location and calendar options", () => {
    const events = [event({ location: "Ruang 1" })];
    const day = window.moment("2026-12-27");
    const options = { showLocation: false, showCalendar: true };
    expect(toAgendaLines(toAgendaItems(events, day, options))).toEqual(["- 09:00–10:30 **Rapat** · Kerja"]);
  });
});

describe("fromAgendaLines", () => {
  it("reads back what was written", () => {
    const items = toAgendaItems(
      [
        event({ title: "a*b [x] 50%% \\\\ (y)", location: "R. (2) #1" }),
        event({ start: "2026-12-26T22:00:00" }),
        event({ title: "Libur (cuti)", allDay: true, location: "Kampus" }),
      ],
      window.moment("2026-12-27"),
      { showLocation: true, showCalendar: true }
    );
    expect(fromAgendaLines(toAgendaLines(items))).toEqual(items);
  });

  it("reads all-day events and an empty agenda", () => {
    expect(fromAgendaLines(["- Sepanjang hari: Libur \\#1"])).toEqual([
      expect.objectContaining({ time: "Sepanjang hari", title: "Libur #1" }),
    ]);
    expect(fromAgendaLines(["- Sepanjang hari: Cuti (sakit)"])).toEqual([
      expect.objectContaining({ title: "Cuti (sakit)", location: "" }),
    ]);
    expect(fromAgendaLines(["- Tidak ada agenda"])).toEqual([]);
  });

  it("shows a line it does not understand as it is", () => {
    expect(fromAgendaLines(["- catatan bebas"])).toEqual([
      expect.objectContaining({ time: "", title: "catatan bebas" }),
    ]);
  });
});

describe("withoutLinks", () => {
  it.each([
    ["https://ugm-id.zoom.us/j/123?pwd=rahasia", ""],
    ["Ruang S2.01; https://meet.google.com/abc-defg-hij", "Ruang S2.01"],
    ["zoom.us/j/123?pwd=x, Ruang Sidang", "Ruang Sidang"],
    ["Ruang S2.01/02", "Ruang S2.01/02"],
    ["Gd. Sekip Utara, Lt. 3", "Gd. Sekip Utara, Lt. 3"],
  ])("%s -> %s", (location, expected) => {
    expect(withoutLinks(location)).toBe(expected);
  });
});
