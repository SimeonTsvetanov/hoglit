// Reads SFB, the way in which the volunteers of the Bulgarian library "Моята библиотека" (chitanka.info) write down books. Every line has a
// mark, a tab and its text:
//
//   |  the author, then the title of the book        >  >>  >>>   a title, the smaller the more of them
//   #  a small title                                 @  who signs    @@  a date or an address
//   F  a line whose spaces count                     N  what a stage shows
//
// "P>" opens a poem and "P$" ends it, and so do E (epigraph), C (quotation), A (what the book is about), D (dedication), I (about this
// edition) and others. A note stands in a line of its own, "[* text]" or "[*2 text]", behind the paragraph with that mark. Learned from the
// files themselves: there is no description of the format that could be found on 2026-12-26.
import { type Content, joinLines, write, type WrittenText } from "@app/engines/books";
import { createNotes, type SfbNotes } from "./sfb-notes.ts";
import { PLAIN_STYLES } from "./plain-styles.ts";

/** Says whether a text is SFB, by its first line. */
export function isSfb(text: string): boolean {
  return /^\s*(?:\|\t|>{1,5}\t|[A-Z]>\s*\n)/.test(text.slice(0, 2000));
}

/** What a block becomes. Any other is a box without a look of its own. */
const BLOCKS: ReadonlyMap<string, readonly [name: string, className: string]> = new Map([
  ["P", ["div", "poem"]],
  ["E", ["blockquote", "epigraph"]],
  ["C", ["blockquote", "cite"]],
  ["A", ["div", "annotation"]],
  ["D", ["div", "dedication"]],
  ["I", ["div", "about-edition"]],
]);
/** What a line with a mark becomes. */
const LINES: ReadonlyMap<string, string> = new Map([
  ["#", "subtitle"],
  ["@", "signed"],
  ["@@", "date"],
  ["N", "stage"],
]);

const LINE = /^([^\t]{0,5})\t(.*)$/;
/** A mark of a title alone, whose tab somebody has cut off. */
const BARE_MARK = /^>{1,5}$/;
/** What the library notes for its programs, such as "$id = 4909". */
const FOR_PROGRAMS = /^\t?\$\w+ *=.*$/gm;
/** A block that begins, and one that ends. */
const BLOCK = /^([A-Z])([>$])\s*$/;
/** More blocks in each other than any text has. */
const MOST_DEPTH = 10;

/** Reads a text in SFB. */
export function readSfb(text: string): WrittenText {
  // A tab at the end belongs to a mark without a text.
  const lines = text
    .replaceAll(FOR_PROGRAMS, "")
    .split("\n")
    .map((line) => line.replace(/ +$/, ""));
  const head = lines.flatMap((line) => (line.startsWith("|\t") ? [line.slice(2).trim()] : []));
  const [author, ...title] = head.length > 1 ? head : ["", ...head];
  return {
    format: "sfb",
    styles: [PLAIN_STYLES],
    title: title.join(". "),
    authors: (author ?? "").split(/,\s*/).filter((name) => name !== ""),
    blocks: readBlocks(lines, createNotes(text)),
  };
}

function readBlocks(lines: readonly string[], notes: SfbNotes): Content {
  const book: Content[number][] = [];
  /** The blocks that are not ended yet. The last one is where a line goes. */
  const open: { readonly mark: string; readonly content: Content[number][] }[] = [
    { mark: "", content: book },
  ];
  const close = (): void => {
    const block = open.pop();
    if (block === undefined) return;
    const [name, className] = BLOCKS.get(block.mark) ?? ["div", "block"];
    dropGap(block.content);
    if (block.content.length > 0) open.at(-1)?.content.push(write(name, className, block.content));
  };
  for (let at = 0; at < lines.length; at += 1) {
    const line = lines[at] ?? "";
    const content = open.at(-1)?.content ?? book;
    const [, mark = "", kind] = BLOCK.exec(line) ?? [];
    if (kind === ">" && open.length <= MOST_DEPTH) open.push({ mark, content: [] });
    else if (kind === "$" && open.some((block) => block.mark === mark)) {
      while (open.at(-1)?.mark !== mark) close(); // because a block in it was not ended
      close();
    } else if (kind === undefined) {
      at += takeLine(lines, at, { content, notes, isBook: open.length === 1 });
    }
  }
  while (open.length > 1) close();
  book.push(...notes.takeAll());
  return book;
}

/** Where a line goes. */
interface Place {
  readonly content: Content[number][];
  readonly notes: SfbNotes;
  /** Whether it stands in no block. */
  readonly isBook: boolean;
}

/** Writes a line, with those behind it that belong to it, and returns how many of these there were. */
function takeLine(lines: readonly string[], at: number, { content, notes, isBook }: Place): number {
  const [mark, text] = divide(lines[at] ?? "");
  if (text === "" && mark === "") {
    if (content.length > 0 && !isGap(content.at(-1)) && !isTitle(content.at(-1))) content.push(GAP);
    return 0;
  }
  if (mark === "" && notes.begins(text)) {
    return notes.take(lines.slice(at).map((line) => divide(line)[1]));
  }
  if (/^(?:\||>{1,5}|F)$/.test(mark)) {
    let end = at + 1;
    while (divide(lines[end] ?? "")[0] === mark) end += 1;
    const texts = lines.slice(at, end).map((line) => divide(line)[1]);
    if (mark === "F") {
      content.push(write("pre", undefined, [texts.join("\n")]));
    } else {
      dropGap(content);
      if (isBook) content.push(...notes.takeAll());
      const written = texts.filter((title) => title.trim() !== "");
      const level = mark === "|" ? 1 : mark.length + 1;
      if (written.length > 0) {
        content.push(write(`h${String(level)}`, undefined, joinLines(written.map(notes.mark))));
      }
    }
    return end - at - 1;
  }
  const isBreak = /^(?:\* ?){1,5}$|^-{3,}$/.test(text);
  content.push(
    write("p", isBreak ? "break" : LINES.get(mark), isBreak ? ["* * *"] : notes.mark(text)),
  );
  return 0;
}

/** Returns the mark of a line and its text. One without a tab is a text: somebody wrote it by hand. */
function divide(line: string): readonly [mark: string, text: string] {
  if (BARE_MARK.test(line)) return [line, ""];
  const [, mark = "", text = line] = LINE.exec(line) ?? [];
  return [mark, text];
}

const GAP = write("div", "empty-line", []);
const isGap = (node: Content[number] | undefined): boolean => node === GAP;
const isTitle = (node: Content[number] | undefined): boolean =>
  typeof node === "object" && /^h\d$/.test(node.name);

function dropGap(content: Content[number][]): void {
  if (isGap(content.at(-1))) content.pop();
}
