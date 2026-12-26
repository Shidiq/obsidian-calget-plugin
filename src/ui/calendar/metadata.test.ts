import { expect, it, vi } from "vitest";

import { getDailyMetadata, getWeeklyMetadata } from "./metadata";

const dot = { className: "", color: "default", isFilled: true };
const good = {
  getDailyMetadata: async () => ({ dots: [dot] }),
};

it("keeps the other sources when one fails", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const bad = {
    getDailyMetadata: async () => {
      throw new Error("file is gone");
    },
  };
  const { dots } = await getDailyMetadata([bad, good], window.moment());
  expect(dots).toEqual([dot]);
});

it("accepts sources without weekly metadata", async () => {
  const { dots } = await getWeeklyMetadata([good], window.moment());
  expect(dots).toEqual([]);
});
