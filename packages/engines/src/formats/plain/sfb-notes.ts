// The notes of a text in SFB. They stand behind the paragraph that asks for them and would come between two others, so they are kept
// until the next title, and the asterisk leads to its note.
import { makeElement, type MarkupElement } from "@app/engines/books";
import { readMarks } from "./inline-marks.ts";
import { type Content, write } from "./written-text.ts";

/** The notes of one book, in the order of its lines. */
export interface SfbNotes {
  /** Reads the marks in a line, with those that lead to a note. */
  readonly mark: (line: string) => Content;
  /** Says whether a line begins a note. */
  readonly begins: (line: string) => boolean;
  /** Takes a note from the lines with which it begins, and returns how many it has besides the first. */
  readonly take: (lines: readonly string[]) => number;
  /** Gives the notes since the last call, as one block, or nothing. */
  readonly takeAll: () => Content;
}

const NOTE = /^\[(\*{1,5}\d{0,3})\s+(.*)$/;
/** A mark is written right behind a word. */
const ASKED = /(?<=[^\s*])\*{1,5}\d{0,3}(?!\*)/g;
/** A picture lies beside the text, in a file that is not here. What stands under it is a text. */
const PICTURE = /\{img:[^{}|]{0,200}(?:\|#?([^{}]{0,1000}))?\}/g;
/** An address with its name. Nothing leads out of a book, so the name stays. */
const NAMED_ADDRESS = /\[\[[^\]|]{0,500}\|([^\]]{0,500})\]\]/g;
/** A note has no more lines. One that is not ended would take the rest of the book. */
const MOST_LINES = 30;

/** Makes the notes of a book. */
export function createNotes(text: string): SfbNotes {
  const written = new Set(text.split("\n").map((line) => NOTE.exec(line.trim())?.[1]));
  /** The notes that were asked for and did not come yet: their mark, and the id that the link has. */
  const asked = new Map<string, string>();
  let count = 0;
  let taken: MarkupElement[] = [];
  const idOf = (mark: string): string => {
    count += 1;
    const id = `hoglit-note-${String(count)}`;
    asked.set(mark, id);
    return id;
  };
  const linkNotes = (content: Content): Content =>
    content.flatMap((node) => {
      if (typeof node !== "string") return [{ ...node, content: linkNotes(node.content) }];
      const nodes: Content[number][] = [];
      let from = 0;
      for (const { index, 0: mark } of node.matchAll(ASKED)) {
        if (!written.has(mark)) continue;
        nodes.push(node.slice(from, index));
        nodes.push(makeElement("a", { href: `#${idOf(mark)}`, class: "note" }, [mark]));
        from = index + mark.length;
      }
      nodes.push(node.slice(from));
      return nodes.filter((one) => one !== "");
    });
  return {
    mark: (line) => linkNotes(readMarks(line.replace(PICTURE, "$1").replace(NAMED_ADDRESS, "$1"))),
    begins: (line) => NOTE.test(line),
    take: (lines) => {
      const [, mark = "", first = ""] = NOTE.exec(lines[0] ?? "") ?? [];
      const end = lines.slice(0, MOST_LINES).findIndex((line) => line.trimEnd().endsWith("]"));
      const others = lines.slice(1, end + 1); // none when nobody has ended it
      const paragraphs = [first, ...others].map((line) => line.trim());
      const last = paragraphs.pop() ?? "";
      const id = asked.get(mark) ?? idOf(mark);
      asked.delete(mark);
      const inside = [...paragraphs, last.replace(/\]$/, "")].map((line) =>
        write("p", undefined, readMarks(line)),
      );
      taken.push(
        makeElement("div", { id, class: "note-text" }, [
          write("p", "note-title", [mark]),
          ...inside,
        ]),
      );
      return others.length;
    },
    takeAll: () => {
      const block = taken.length === 0 ? [] : [write("div", "notes", taken)];
      taken = [];
      return block;
    },
  };
}
