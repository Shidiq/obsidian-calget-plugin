import { expect, it } from "vitest";

import { parseHelperOutput } from "./helper";

const failure = (extra: object) => ({ message: "x", ...extra });

it("returns the helper's answer", () => {
  expect(parseHelperOutput(null, '{"ok":true,"events":[]}')).toEqual({
    ok: true,
    events: [],
  });
});

it.each([
  [failure({ code: "ENOENT" }), "", "helper_missing"],
  [failure({ killed: true }), "", "timeout"],
  [
    failure({ code: 1 }),
    '{"ok":false,"error":{"code":"permission_denied","message":"m"}}',
    "permission_denied",
  ],
  [failure({ code: 1 }), "dyld: crash", "internal"],
  [null, "", "internal"],
])("turns a failure into a code (%#)", (error, stdout, code) => {
  expect(() => parseHelperOutput(error, stdout)).toThrow(
    expect.objectContaining({ code })
  );
});
