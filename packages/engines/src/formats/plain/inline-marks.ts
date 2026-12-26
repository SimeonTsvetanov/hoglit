// The marks inside a line that people write by hand: _leaning_ and __strong__ words.

import { type Content, write } from "@app/engines/books";
/** A mark opens before a letter and closes behind one, so "snake_case" and a line of "____" have none. */
const MARKED = /(?<![\p{L}\p{N}_])(__?)(?=[^\s_])((?:(?!\1)[^\n])*?[^\s_])\1(?![\p{L}\p{N}_])/gu;

/** Turns the marks in a line into elements. */
export function readMarks(line: string): Content {
  if (!line.includes("_")) return line === "" ? [] : [line];
  const content: Content[number][] = [];
  let from = 0;
  for (const { index, 0: whole, 1: mark, 2: inside = "" } of line.matchAll(MARKED)) {
    if (index > from) content.push(line.slice(from, index));
    // Leaning words can stand among strong ones.
    if (mark === "__") content.push(write("strong", undefined, readMarks(inside)));
    else content.push(write("em", undefined, [inside]));
    from = index + whole.length;
  }
  if (from < line.length) content.push(line.slice(from));
  return content;
}
