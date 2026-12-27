import { get } from "svelte/store";
import { beforeEach, expect, it } from "vitest";

import { defaultSettings } from "src/settings";
import { createFile } from "src/testUtils/app";

import { dailyNotes, settings, weeklyNotes } from "./stores";

beforeEach(() => {
  settings.set(defaultSettings);
});

it.each([
  ["2026-12-27", dailyNotes],
  ["2026-W52", weeklyNotes],
])("never takes an attachment for the note %s", (basename, store) => {
  const note = createFile(basename);
  const image = createFile(basename);
  image.extension = "png";
  image.path = image.name = `${basename}.png`;
  window.app.vault.getRoot().children.push(note, image);

  store.reindex();
  expect(Object.values(get(store))).toEqual([note]);
});
