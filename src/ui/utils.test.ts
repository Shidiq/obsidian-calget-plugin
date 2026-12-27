import { expect, it } from "vitest";

import { getWordCount } from "./utils";

it.each([
  ["satu dua, tiga", 3],
  ["1,000.5 kali", 2],
  ["今天天气很好", 6],
  ["ひらがな", 4],
  ["", 0],
])("counts the words in %j", (text, count) => {
  expect(getWordCount(text)).toBe(count);
});
