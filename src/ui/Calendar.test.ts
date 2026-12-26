import { tick } from "svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { defaultSettings } from "src/settings";

import Calendar from "./Calendar.svelte";
import { settings } from "./stores";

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

  it("uses its own root class, not the original plugin's id", () => {
    const { calendar, target } = mount();
    expect(target.querySelector(".calget-calendar")).not.toBeNull();
    expect(target.querySelector("#calendar-container")).toBeNull();
    calendar.$destroy();
  });
});
