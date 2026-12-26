import { describe, expect, it } from "vitest";

import { stripAgendaBlock, writeAgendaBlock } from "./block";
import { formatAgenda } from "./format";

const START = "%% calget:start %%";
const END = "%% calget:end %%";
const EVENT = "- 09:00–10:30 **Rapat**";
const NONE = "- Tidak ada agenda";
const HEADING = "## Agenda";

const write = (content: string, lines = [EVENT], keepHistory = false) =>
  writeAgendaBlock(content, lines, { heading: HEADING, keepHistory });

const block = (...lines: string[]) => [START, ...lines, END].join("\n");

describe("writeAgendaBlock", () => {
  it.each([
    ["an empty note", "", `${HEADING}\n${block(EVENT)}\n`],
    [
      "a note without a final newline",
      "Catatan",
      `Catatan\n\n${HEADING}\n${block(EVENT)}\n`,
    ],
    [
      "a note that ends in a blank line",
      "Catatan\n\n",
      `Catatan\n\n${HEADING}\n${block(EVENT)}\n`,
    ],
    [
      "a note with only frontmatter",
      "---\ntags: [a]\n---\n",
      `---\ntags: [a]\n---\n\n${HEADING}\n${block(EVENT)}\n`,
    ],
  ])("appends heading and block to %s", (_name, before, after) => {
    expect(write(before)).toEqual({ kind: "write", content: after });
  });

  it("inserts under an existing heading", () => {
    expect(write(`# Hari\n\n${HEADING}\n\n## Catatan\nisi\n`)).toEqual({
      kind: "write",
      content: `# Hari\n\n${HEADING}\n${block(EVENT)}\n\n## Catatan\nisi\n`,
    });
  });

  it("separates the block from text right below the heading", () => {
    expect(write(`${HEADING}\ncatatan saya`)).toEqual({
      kind: "write",
      content: `${HEADING}\n${block(EVENT)}\n\ncatatan saya`,
    });
  });

  it("inserts under a heading on the last line", () => {
    expect(write(`x\n${HEADING}`)).toEqual({
      kind: "write",
      content: `x\n${HEADING}\n${block(EVENT)}`,
    });
  });

  it("ignores the heading in frontmatter and code", () => {
    const before = `---\n${HEADING}\n---\n\`\`\`md\n${HEADING}\n\`\`\`\n`;
    expect(write(before)).toEqual({
      kind: "write",
      content: `${before}\n${HEADING}\n${block(EVENT)}\n`,
    });
  });

  it("changes only what is between the markers", () => {
    const head = "---\na: 1\n---\n  teks \t\n\n## Agenda lama\n";
    const tail = "\n\n\nCatatan   \n%% komentar %%\n- [ ] tugas";
    expect(write(head + block("- lama", "- 08:00 **x**") + tail)).toEqual({
      kind: "write",
      content: head + block(EVENT) + tail,
    });
  });

  it("keeps CRLF line endings", () => {
    const crlf = (text: string) => text.replace(/\n/g, "\r\n");
    expect(write(crlf(`a\n${block("- lama")}\nb\n`))).toEqual({
      kind: "write",
      content: crlf(`a\n${block(EVENT)}\nb\n`),
    });
    expect(write(crlf(`a\n${HEADING}\n\nb\n`))).toEqual({
      kind: "write",
      content: crlf(`a\n${HEADING}\n${block(EVENT)}\n\nb\n`),
    });
  });

  it.each(["", "Catatan", `${HEADING}\nteks`, "a\r\nb\r\n"])(
    "changes nothing the second time (%j)",
    (before) => {
      const first = write(before);
      expect(first.kind).toBe("write");
      expect(write(first.kind === "write" ? first.content : "")).toEqual({
        kind: "unchanged",
      });
    }
  );

  it("treats $ in a title literally", () => {
    expect(write(block("- lama"), ["- **$& $1 $$**"])).toEqual({
      kind: "write",
      content: block("- **$& $1 $$**"),
    });
  });

  it.each([
    ["start only", `a\n${START}\n- x\n`],
    ["end only", `a\n${END}\n`],
    ["reversed", `${END}\n- x\n${START}`],
    ["two blocks", `${block("- x")}\n${block("- y")}`],
    ["two starts", `${START}\n${block("- x")}`],
    ["a damaged end", `${START}\n- x\n%% calget:end %`],
    ["a damaged second marker", `${block("- x")}\n%%calget:start%%`],
  ])("refuses broken markers: %s", (_name, before) => {
    expect(write(before)).toEqual({ kind: "broken" });
  });

  it("survives a title that contains a marker", () => {
    const lines = ["%% calget:end %%", "%%calget:start%%", "% calget:end"].flatMap(
      (title) =>
        formatAgenda(
          [
            {
              title,
              start: "2026-12-27T09:00:00",
              end: "2026-12-27T10:00:00",
              allDay: false,
              location: "",
              calendar: "",
              status: "none",
            },
          ],
          window.moment("2026-12-27"),
          { showLocation: true, showCalendar: false }
        )
    );
    const before = `a\n${block(...lines)}\nb`;
    expect(write(before, lines)).toEqual({ kind: "unchanged" });
    expect(write(before)).toEqual({
      kind: "write",
      content: `a\n${block(EVENT)}\nb`,
    });
  });

  describe("past days", () => {
    it("keeps recorded events when the new result is empty", () => {
      expect(write(block(EVENT), [NONE], true)).toEqual({ kind: "unchanged" });
    });

    it("clears them on a manual refresh", () => {
      expect(write(block(EVENT), [NONE], false)).toEqual({
        kind: "write",
        content: block(NONE),
      });
    });

    it("still accepts other events", () => {
      expect(write(block("- 08:00 **x**"), [EVENT], true).kind).toBe("write");
    });

    it("fills in an empty block", () => {
      expect(write(block(), [NONE], true).kind).toBe("write");
    });
  });
});

it("strips the block for word counts", () => {
  expect(stripAgendaBlock(`satu\n${block(EVENT)}\ndua`)).toBe("satu\n\ndua");
  expect(stripAgendaBlock(`satu\n${START}\ndua`)).toBe(`satu\n${START}\ndua`);
});
