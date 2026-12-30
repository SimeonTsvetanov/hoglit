// Gives the gaps in a line the form in which a browser shows them: one between two words, none at the edges.
import type { Inline, Look, Run } from "./block.ts";

/** Joins neighbours of one look and takes away the gaps that nobody would see. */
export function tidyLine(content: readonly Inline[]): readonly Inline[] {
  const line: Inline[] = [];
  let isAfterGap = true;
  for (const inline of content) {
    if (inline.kind === "picture") {
      line.push(inline);
      isAfterGap = false;
      continue;
    }
    // A "\n" of the text itself is a gap. That of a <br> was marked, and is no gap.
    let text = inline.text.replaceAll(/[\t\n\f\r ]+/g, " ").replaceAll(/ ?\u2028 ?/g, "\n");
    if (isAfterGap) text = text.replace(/^ /, "");
    if (text === "") continue;
    isAfterGap = /[ \n]$/.test(text);
    pushRun(line, { ...inline, text });
  }
  return trimEnd(line);
}

/** Stands for a <br> until the gaps are tidy. */
export const LINE_BREAK = "\u2028";

/** Adds a piece of text, to the one before it when both look the same. */
export function pushRun(line: Inline[], run: Run): void {
  const last = line.at(-1);
  if (last?.kind === "run" && isSame(last.look, run.look)) {
    line[line.length - 1] = { ...last, text: last.text + run.text };
  } else line.push(run);
}

const isSame = (one: Look, other: Look): boolean =>
  one === other ||
  Object.entries(one).every(([name, value]) => other[name as keyof Look] === value);

function trimEnd(line: Inline[]): readonly Inline[] {
  for (let last = line.at(-1); last?.kind === "run"; last = line.at(-1)) {
    const text = last.text.replace(/[ \n]+$/, "");
    line.pop();
    if (text === "") continue;
    line.push({ ...last, text });
    break;
  }
  return line;
}
