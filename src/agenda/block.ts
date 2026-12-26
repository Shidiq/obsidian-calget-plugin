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

/** Puts `lines` in the note's agenda block, and touches nothing else. */
export function writeAgendaBlock(
  content: string,
  lines: string[],
  { heading, keepHistory }: IBlockOptions
): BlockResult {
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
    if (old === body || (keepHistory && isEmpty && hasEvents)) {
      return { kind: "unchanged" };
    }
    return {
      kind: "write",
      content: content.slice(0, from) + body + content.slice(to),
    };
  }

  const block = START + body + END;
  const at = findHeading(content, heading);
  if (at >= 0) {
    const before = content.slice(0, at);
    const after = content.slice(at);
    const gap = !after ? "" : /^\r?\n/.test(after) ? eol : eol + eol;
    return {
      kind: "write",
      content: before + (before.endsWith("\n") ? "" : eol) + block + gap + after,
    };
  }

  const gap =
    !content || /(^|\n)\r?\n$/.test(content)
      ? ""
      : content.endsWith("\n")
        ? eol
        : eol + eol;
  return { kind: "write", content: content + gap + heading + eol + block + eol };
}

/** The note without its agenda, which is not the user's own writing. */
export function stripAgendaBlock(content: string): string {
  const from = content.indexOf(START);
  const to = content.indexOf(END, from);
  return from < 0 || to < 0
    ? content
    : content.slice(0, from) + content.slice(to + END.length);
}
