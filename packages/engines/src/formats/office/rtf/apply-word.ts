// The words of an RTF that say how letters and paragraphs look.
import { isContentsName, lookOfName } from "../paragraphs.ts";
import { type Mark, withoutMark } from "../pieces.ts";
import { type GroupState, USUAL_PARAGRAPH } from "./rtf-state.ts";
import type { StoryParagraph } from "../story.ts";

/** Changes what holds in a group. A word that nobody knows changes nothing. */
export function applyWord(
  state: GroupState,
  name: string,
  number: number | undefined,
  styles: ReadonlyMap<number, string>,
): void {
  const mark = MARKS.get(name);
  if (mark !== undefined) {
    const marks = new Set(state.marks);
    if (number === 0) marks.delete(mark);
    else marks.add(mark);
    state.marks = marks;
    return;
  }
  const { paragraph } = state;
  const align = ALIGNS.get(name);
  if (align !== undefined) {
    state.paragraph = { ...paragraph, align: align === "both" ? undefined : align };
  } else if (name === "pard") state.paragraph = USUAL_PARAGRAPH;
  else if (name === "s") {
    if (state.destination === "styles") state.style = number;
    else state.paragraph = { ...paragraph, ...lookOf(styles.get(number ?? 0) ?? "") };
  } else if (name === "outlinelevel" && state.destination === "text") {
    if ((number ?? 9) < 9) {
      state.paragraph = { ...paragraph, level: paragraph.level ?? (number ?? 0) + 1 };
    }
  } else if (name === "intbl") state.paragraph = { ...paragraph, isInTable: true };
  else if (name === "ilvl") {
    state.paragraph = { ...paragraph, depth: Math.min(Math.max(number ?? 0, 0), 8) };
  } else if (name === "ulnone") state.marks = withoutMark(state.marks, "u");
  else if (name === "nosupersub") state.marks = withoutMark(withoutMark(state.marks, "sup"), "sub");
  else if (name === "v" || name === "deleted") state.isHidden = number !== 0;
  else if (name === "uc") state.standIns = Math.max(0, number ?? 1);
}

const MARKS: ReadonlyMap<string, Mark> = new Map([
  ["b", "b"],
  ["i", "i"],
  ["ul", "u"],
  ["strike", "s"],
  ["super", "sup"],
  ["sub", "sub"],
]);

const ALIGNS: ReadonlyMap<string, "center" | "right" | "both"> = new Map([
  ["qc", "center"],
  ["qr", "right"],
  ["ql", "both"],
  ["qj", "both"],
]);

const lookOf = (name: string): Partial<StoryParagraph> => ({
  ...lookOfName(name),
  isContents: isContentsName(name),
});
