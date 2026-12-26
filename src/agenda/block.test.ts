import { describe, expect, it } from "vitest";

import { readAgendaBlock, stripAgendaBlock, writeAgendaBlock } from "./block";
import { toAgendaLines } from "./format";

const START = "%% calget:start %%";
const END = "%% calget:end %%";
const EVENT = "- 09:00–10:30 **Rapat**";
const NONE = "- Tidak ada agenda";
const HEADING = "## Agenda";
const NOTES = "## Catatan";

const write = (content: string, lines = [EVENT], keepHistory = false) =>
  writeAgendaBlock(content, lines, {
    heading: HEADING,
    notesHeading: NOTES,
    keepHistory,
  });

const block = (...lines: string[]) => [START, ...lines, END].join("\n");

describe("writeAgendaBlock", () => {
  const agenda = `${HEADING}\n${block(EVENT)}\n`;

  it.each([
    ["an empty note", "", `${agenda}\n${NOTES}\n`],
    ["loose text", "Teks", `${agenda}\n${NOTES}\n\nTeks`],
    [
      "text after blank lines",
      "\n\nTeks  \n",
      `${agenda}\n${NOTES}\n\n\nTeks  \n`,
    ],
    [
      "frontmatter only",
      "---\ntags: [a]\n---\n",
      `---\ntags: [a]\n---\n\n${agenda}\n${NOTES}\n`,
    ],
    [
      "frontmatter, title and text",
      "---\na: 1\n---\n# Selasa\n\nTeks\n",
      `---\na: 1\n---\n# Selasa\n\n${agenda}\n${NOTES}\n\nTeks\n`,
    ],
    ["empty frontmatter", "---\n---", `---\n---\n\n${agenda}\n${NOTES}\n`],
    [
      "a note that already has sections",
      "## Tugas\n- [ ] a\n",
      `${agenda}\n## Tugas\n- [ ] a\n`,
    ],
    [
      "a note that already has the notes heading",
      "## Catatan\nTeks\n",
      `${agenda}\n## Catatan\nTeks\n`,
    ],
    [
      "a notes heading in the other language",
      "## Notes\nTeks\n",
      `${agenda}\n## Notes\nTeks\n`,
    ],
  ])("puts the agenda on top of %s", (_name, before, after) => {
    expect(write(before)).toEqual({ kind: "write", content: after });
  });

  describe("an agenda below loose text", () => {
    const tidy = `${agenda}\n${NOTES}\n\nTeks\n`;

    it.each([
      ["at the end of the note", `Teks\n\n${agenda}`, tidy],
      ["with an outdated agenda", `Teks\n\n${HEADING}\n${block("- x")}\n`, tidy],
      ["above an empty notes heading", `Teks\n${agenda}\n${NOTES}\n`, tidy],
      [
        "below a title",
        `# Selasa\n\nTeks\n\n${agenda}`,
        `# Selasa\n\n${tidy}`,
      ],
    ])("moves to the top: %s", (_name, before, after) => {
      expect(write(before)).toEqual({ kind: "write", content: after });
      expect(write(after)).toEqual({ kind: "unchanged" });
    });

    it("moves with its history on a past day", () => {
      expect(write(`Teks\n\n${agenda}`, [NONE], true)).toEqual({
        kind: "write",
        content: tidy,
      });
    });

    it.each([
      ["text follows it", `Teks\n\n${agenda}\nlagi\n`],
      ["a section follows it", `Teks\n\n${agenda}\n## Tugas\n`],
      ["the text has a heading", `## Tugas\nTeks\n\n${agenda}`],
      ["the notes heading is above it", `Teks\n${NOTES}\nx\n\n${agenda}`],
      ["it has no heading of its own", `Teks\n${block(EVENT)}\n`],
    ])("stays where it is when %s", (_name, before) => {
      expect(write(before)).toEqual({ kind: "unchanged" });
    });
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
    expect(write(`## X\n${HEADING}`)).toEqual({
      kind: "write",
      content: `## X\n${HEADING}\n${block(EVENT)}`,
    });
  });

  it("ignores the heading in frontmatter and code", () => {
    const front = `---\n${HEADING}\n---\n`;
    const code = `\`\`\`md\n${HEADING}\n\`\`\`\n`;
    expect(write(front + code)).toEqual({
      kind: "write",
      content: `${front}\n${agenda}\n${NOTES}\n\n${code}`,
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

  it.each([
    "",
    "Catatan",
    "# Judul",
    "\n\n",
    "---\na: 1\n---",
    `${HEADING}\nteks`,
    `teks\n${HEADING}\n`,
    "a\r\nb\r\n",
    `a\r\n${HEADING}\r\n`,
  ])(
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
    const titles = ["%% calget:end %%", "%%calget:start%%", "% calget:end"];
    const lines = toAgendaLines(
      titles.map((title) => ({
        time: "09:00–10:00",
        title,
        location: "",
        calendar: "",
        color: "",
      }))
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

it("reads the lines of a block", () => {
  expect(readAgendaBlock(`x\n${block("- a", "", "- b")}\r\ny`)).toEqual([
    "- a",
    "- b",
  ]);
  expect(readAgendaBlock(`x\n${START}`)).toBeNull();
});
