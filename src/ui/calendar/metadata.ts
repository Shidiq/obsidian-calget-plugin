import type { Moment } from "moment";

import type { ICalendarSource, IDayMetadata } from "./types";

export const EMPTY_METADATA: Required<IDayMetadata> = {
  classes: [],
  dataAttributes: {},
  dots: [],
};

async function metadataReducer(
  promisedMetadata: (Promise<IDayMetadata> | undefined)[]
): Promise<Required<IDayMetadata>> {
  const merged: Required<IDayMetadata> = {
    classes: [],
    dataAttributes: {},
    dots: [],
  };
  // A source that fails must not take the whole day cell down with it.
  for (const result of await Promise.allSettled(promisedMetadata)) {
    if (result.status === "rejected") {
      console.error("[CalGet] A calendar source failed", result.reason);
      continue;
    }
    merged.classes.push(...(result.value?.classes ?? []));
    Object.assign(merged.dataAttributes, result.value?.dataAttributes);
    merged.dots.push(...(result.value?.dots ?? []));
  }
  return merged;
}

export function getDailyMetadata(
  sources: ICalendarSource[],
  date: Moment,
  ..._args: unknown[]
): Promise<Required<IDayMetadata>> {
  return metadataReducer(
    sources.map((source) => source.getDailyMetadata?.(date))
  );
}

export function getWeeklyMetadata(
  sources: ICalendarSource[],
  date: Moment,
  ..._args: unknown[]
): Promise<Required<IDayMetadata>> {
  return metadataReducer(
    sources.map((source) => source.getWeeklyMetadata?.(date))
  );
}
