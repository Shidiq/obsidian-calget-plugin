import { tick } from "svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { defaultSettings } from "src/settings";

import Calendar from "./Calendar.svelte";
import { selectedDate, settings } from "./stores";

const MINUTE = 60 * 1000;

function mount() {
  const target = document.body.appendChild(document.createElement("div"));
  const calendar = new Calendar({
    target,
    props: {
      sources: [],
      onHoverDay: vi.fn(),
      onHoverWeek: vi.fn(),
      onClickDay: vi.fn(),
      onClickWeek: vi.fn(),
      onContextMenuDay: vi.fn(),
      onContextMenuWeek: vi.fn(),
    },
  });
  const title = () =>
    target.querySelector(".title")?.textContent?.replace(/\s+/g, " ").trim();
  return { calendar, target, title };
}

describe("Calendar", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    settings.set(defaultSettings);
    selectedDate.set(null);
  });

  it("moves to the new month at midnight", async () => {
    vi.setSystemTime(new Date(2026, 11, 31, 23, 59, 30));
    const { calendar, title } = mount();
    expect(title()).toBe("Dec 2026");

    await vi.advanceTimersByTimeAsync(MINUTE);
    expect(title()).toBe("Jan 2027");
    calendar.$destroy();
  });

  it("moves to the new month when a file event is what notices midnight", async () => {
    vi.setSystemTime(new Date(2026, 11, 31, 23, 59, 50));
    const { calendar, title } = mount();

    await vi.advanceTimersByTimeAsync(15 * 1000);
    calendar.tick();
    await vi.advanceTimersByTimeAsync(MINUTE);
    expect(title()).toBe("Jan 2027");
    calendar.$destroy();
  });

  it("stays on another month the user is browsing", async () => {
    vi.setSystemTime(new Date(2026, 11, 31, 23, 59, 30));
    const { calendar, title } = mount();
    calendar.$set({ displayedMonth: window.moment("2026-10-15") });
    await tick();

    await vi.advanceTimersByTimeAsync(MINUTE);
    expect(title()).toBe("Oct 2026");
    calendar.$destroy();
  });

  it("labels the reset button 'Hari ini' in the id locale", () => {
    settings.set({ ...defaultSettings, localeOverride: "id" });
    const { calendar, target } = mount();
    expect(target.querySelector(".reset-button")?.textContent?.trim()).toBe(
      "Hari ini"
    );
    calendar.$destroy();
  });

  it("applies a new locale to the month title", async () => {
    vi.setSystemTime(new Date(2026, 11, 10));
    const { calendar, title } = mount();
    settings.set({ ...defaultSettings, localeOverride: "id" });
    await tick();
    expect(title()).toBe("Des 2026");
    calendar.$destroy();
  });

  it("keeps the days under the right weekday when the week start changes", async () => {
    vi.setSystemTime(new Date(2026, 11, 10));
    const { calendar, target } = mount();
    const firstColumn = () => [
      target.querySelector("th")?.textContent,
      target.querySelector<HTMLElement>(".day")?.dataset.date,
    ];
    expect(firstColumn()).toEqual(["Sun", "2026-11-29"]);
    settings.set({ ...defaultSettings, weekStart: "monday" });
    await tick();
    expect(firstColumn()).toEqual(["Mon", "2026-11-30"]);
    settings.set({ ...defaultSettings, weekStart: "saturday" });
    await tick();
    expect(firstColumn()).toEqual(["Sat", "2026-11-28"]);
    calendar.$destroy();
  });

  it("keeps the day cells when 'Hari ini' stays in the same month", async () => {
    vi.setSystemTime(new Date(2026, 11, 10));
    const { calendar, target } = mount();
    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    const day = target.querySelector(".day");
    target.querySelector<HTMLElement>(".reset-button")?.click();
    await tick();
    expect(target.querySelector(".day")).toBe(day);
    calendar.$destroy();
  });

  it("uses its own root class, not the original plugin's id", () => {
    const { calendar, target } = mount();
    expect(target.querySelector(".calget-calendar")).not.toBeNull();
    expect(target.querySelector("#calendar-container")).toBeNull();
    calendar.$destroy();
  });

  describe("grid", () => {
    const focused = () =>
      (document.activeElement as HTMLElement | null)?.dataset.date;
    const press = async (key: string) => {
      document.activeElement?.dispatchEvent(
        new KeyboardEvent("keydown", { key, bubbles: true })
      );
      await tick();
      await tick();
    };

    beforeEach(() => {
      vi.setSystemTime(new Date(2026, 11, 27, 10));
    });

    it("has one tab stop and marks today and the picked day", async () => {
      selectedDate.set(window.moment("2026-12-10"));
      const { calendar, target } = mount();
      await tick();
      const stops = target.querySelectorAll<HTMLElement>('.day[tabindex="0"]');
      expect([...stops].map((el) => el.dataset.date)).toEqual(["2026-12-10"]);
      expect(
        target.querySelector<HTMLElement>('[aria-current="date"]')?.dataset.date
      ).toBe("2026-12-27");
      expect(
        target.querySelector('[aria-selected="true"] .day')?.ariaLabel ??
          target
            .querySelector('[aria-selected="true"] .day')
            ?.getAttribute("aria-label")
      ).toBe("Thursday, 10 December 2026");
      calendar.$destroy();
    });

    it("moves with the arrow keys, across months too", async () => {
      const { calendar, target, title } = mount();
      target.querySelector<HTMLElement>('.day[tabindex="0"]')?.focus();
      expect(focused()).toBe("2026-12-27");
      await press("ArrowDown");
      expect(focused()).toBe("2027-01-03");
      expect(title()).toBe("Jan 2027");
      await press("PageUp");
      expect(focused()).toBe("2026-12-03");
      await press("End");
      expect(focused()).toBe("2026-12-05");
      calendar.$destroy();
    });

    it("keeps the focus when the calendar refreshes", async () => {
      const { calendar, target } = mount();
      target.querySelector<HTMLElement>('.day[tabindex="0"]')?.focus();
      calendar.tick();
      await vi.advanceTimersByTimeAsync(10);
      expect(focused()).toBe("2026-12-27");
      calendar.$destroy();
    });
  });
});
