import { NOTES_HEADINGS } from "src/constants";

import { NO_AGENDA } from "./format";

const START = "%% calget:start %%";
const END = "%% calget:end %%";
// Also matches damaged markers, such as one with a missing "%". A leading
// backslash means it is part of an escaped event title.
const ANY_MARKER = /\\?%%?[ \t]*calget:(?:start|end)(?:[ \t]*%%?)?/g;

export type BlockResult =
  | { kind: "write"; content: string }
  | { kind: "unchanged" }
  | { kind: "broken" };

interface IBlockOptions {
  heading: string;
  /** Goes above loose text, so that it does not run into the agenda. */
  notesHeading: string;
  /** Keep recorded events when `lines` says there are none. */
  keepHistory: boolean;
}

/** The offset just past the heading's line, or -1. */
function findHeading(content: string, heading: string): number {
  let offset = 0;
  let fence: string | null = null;
  let inFrontmatter = false;

  for (const [index, raw] of content.split("\n").entries()) {
    offset += raw.length + 1;
    const line = raw.trimEnd();

    if (inFrontmatter || (index === 0 && line === "---")) {
      inFrontmatter = index === 0 || line !== "---";
      continue;
    }
    const marker = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (fence) {
      if (marker?.startsWith(fence) && line.trim() === marker) {
        fence = null;
      }
    } else if (marker) {
      fence = marker;
    } else if (line === heading) {
      return Math.min(offset, content.length);
    }
  }
  return -1;
}

/** The length of the frontmatter and the title, which stay on top. */
function headLength(content: string): number {
  const frontmatter =
    /^---[ \t]*\r?\n(?:[\s\S]*?\r?\n)??---[ \t]*(?:\r?\n|$)/.exec(content)?.[0] ??
    "";
  const title = /^\s*# [^\n]*(?:\n|$)/.exec(content.slice(frontmatter.length));
  return frontmatter.length + (title?.[0].length ?? 0);
}

const isNotesHeading = (line: string, notesHeading: string) =>
  [notesHeading, ...Object.values(NOTES_HEADINGS)].includes(line.trim());

const hasNotesHeading = (text: string, notesHeading: string) =>
  text.split("\n").some((line) => isNotesHeading(line, notesHeading));

const startsWithHeading = (text: string) => /^\s*#{1,6}\s/.test(text);

/** Agenda first, then the user's own text under a heading. */
function assemble(
  head: string,
  agenda: string,
  text: string,
  notesHeading: string,
  eol: string
): string {
  const headGap = !head || /\n\r?\n$/.test(head) ? "" : eol;
  const top =
    head + (head && !head.endsWith("\n") ? eol : "") + headGap + agenda + eol;
  const isSectioned =
    startsWithHeading(text) || hasNotesHeading(text, notesHeading);
  // The text keeps its own blank lines; add one only if it has none.
  const textGap = !text || /^\r?\n/.test(text) ? "" : eol;
  return isSectioned
    ? top + textGap + text
    : top + eol + notesHeading + eol + textGap + text;
}

/**
 * Moves an agenda that ended up below loose text to the top. Notes with
 * sections of their own keep the order the user gave them.
 */
function tidy(
  content: string,
  { heading, notesHeading }: IBlockOptions,
  eol: string
): string {
  const block = findBlock(content);
  if (!block) {
    return content;
  }
  const lead = content.slice(0, block[0]).trimEnd();
  const headingAt = lead.length - heading.length;
  const start = headLength(content);
  if (
    !lead.endsWith(heading) ||
    headingAt <= start ||
    content[headingAt - 1] !== "\n"
  ) {
    return content;
  }
  const text = content.slice(start, headingAt);
  const rest = content.slice(block[1]).trim();
  if (
    !text.trim() ||
    startsWithHeading(text) ||
    hasNotesHeading(text, notesHeading) ||
    (rest && !isNotesHeading(rest, notesHeading))
  ) {
    return content;
  }
  return assemble(
    content.slice(0, start),
    content.slice(headingAt, block[1]),
    text.trimEnd() + eol,
    rest || notesHeading,
    eol
  );
}

/**
 * Puts `lines` in the note's agenda block. The user's own text is never
 * changed; at most the agenda moves above it.
 */
export function writeAgendaBlock(
  content: string,
  lines: string[],
  options: IBlockOptions
): BlockResult {
  const { heading, notesHeading, keepHistory } = options;
  const eol = content.includes("\r\n") ? "\r\n" : "\n";
  const body = eol + lines.join(eol) + eol;
  const markers = [...content.matchAll(ANY_MARKER)].filter(
    ([marker]) => !marker.startsWith("\\")
  );

  if (markers.length) {
    if (markers.map(([marker]) => marker).join() !== `${START},${END}`) {
      return { kind: "broken" };
    }
    const from = markers[0].index + START.length;
    const to = markers[1].index;
    const old = content.slice(from, to);
    const hasEvents = !["", NO_AGENDA].includes(old.trim());
    const isEmpty = lines.join() === NO_AGENDA;
    const updated =
      keepHistory && isEmpty && hasEvents
        ? content
        : content.slice(0, from) + body + content.slice(to);
    const result = tidy(updated, options, eol);
    return result === content
      ? { kind: "unchanged" }
      : { kind: "write", content: result };
  }

  const block = START + body + END;
  const at = findHeading(content, heading);
  if (at >= 0) {
    const before = content.slice(0, at);
    const after = content.slice(at);
    const gap = !after ? "" : /^\r?\n/.test(after) ? eol : eol + eol;
    const updated =
      before + (before.endsWith("\n") ? "" : eol) + block + gap + after;
    return { kind: "write", content: tidy(updated, options, eol) };
  }

  const start = headLength(content);
  return {
    kind: "write",
    content: assemble(
      content.slice(0, start),
      heading + eol + block,
      content.slice(start),
      notesHeading,
      eol
    ),
  };
}

/** The offsets of an intact block, markers included, or null. */
function findBlock(content: string): [from: number, to: number] | null {
  const from = content.indexOf(START);
  const end = content.indexOf(END, from);
  return from < 0 || end < 0 ? null : [from, end + END.length];
}

/** The note without its agenda, which is not the user's own writing. */
export function stripAgendaBlock(content: string): string {
  const block = findBlock(content);
  return block ? content.slice(0, block[0]) + content.slice(block[1]) : content;
}

/** The lines of the note's agenda block, or null if it has none. */
export function readAgendaBlock(content: string): string[] | null {
  const block = findBlock(content);
  return (
    block &&
    content
      .slice(block[0] + START.length, block[1] - END.length)
      .split(/\r?\n/)
      .filter((line) => line.trim())
  );
}
