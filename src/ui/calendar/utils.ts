import type { Moment } from "moment";

import type { IMonth, IWeek } from "./types";

function isMacOS() {
  return navigator.appVersion.indexOf("Mac") !== -1;
}

export function isMetaPressed(e: MouseEvent): boolean {
  return isMacOS() ? e.metaKey : e.ctrlKey;
}

export function getDaysOfWeek(..._args: unknown[]): string[] {
  return window.moment.weekdaysShort(true);
}

export function getStartOfWeek(days: Moment[]): Moment {
  return days[0].weekday(0);
}

let lastId = 0;

/**
 * For `aria-labelledby`. Obsidian shows a tooltip for every `aria-label`,
 * which is a nuisance on something as large as the grid or the list.
 */
export function uniqueId(): string {
  return `calget-${++lastId}`;
}

/**
 * The month to display after `today` changes. The calendar follows along if it
 * was showing the current month, and stays put if the user is browsing.
 */
export function followToday(
  displayedMonth: Moment,
  previousToday: Moment,
  today: Moment
): Moment {
  return !today.isSame(previousToday, "month") &&
    displayedMonth.isSame(previousToday, "month")
    ? today
    : displayedMonth;
}

/**
 * Generate a 2D array of daily information to power
 * the calendar view.
 */
export function getMonth(displayedMonth: Moment, ..._args: unknown[]): IMonth {
  const locale = window.moment().locale();
  const month: IMonth = [];
  let week: IWeek = { days: [], weekNum: 0 };

  const startOfMonth = displayedMonth.clone().locale(locale).date(1);
  const startOffset = startOfMonth.weekday();
  let date: Moment = startOfMonth.clone().subtract(startOffset, "days");

  for (let _day = 0; _day < 42; _day++) {
    if (_day % 7 === 0) {
      week = {
        days: [],
        weekNum: date.week(),
      };
      month.push(week);
    }

    week.days.push(date);
    date = date.clone().add(1, "days");
  }

  return month;
}

const STEPS: Record<string, [amount: number, unit: "day" | "month"]> = {
  ArrowLeft: [-1, "day"],
  ArrowRight: [1, "day"],
  ArrowUp: [-7, "day"],
  ArrowDown: [7, "day"],
  PageUp: [-1, "month"],
  PageDown: [1, "month"],
};

/** Where a key moves the focus in the grid, or null if it does not. */
export function moveByKey(date: Moment, key: string): Moment | null {
  if (key === "Home" || key === "End") {
    return date.clone().weekday(key === "Home" ? 0 : 6);
  }
  const step = STEPS[key];
  return step ? date.clone().add(step[0], step[1]) : null;
}
