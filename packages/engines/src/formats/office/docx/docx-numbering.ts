// The numbers of lists and headings. A DOCX does not write them: it says how a list counts, and whoever shows it has to count.
import { attributeOf, type MarkupElement } from "@app/engines/books";
import { childAt, childrenOf, valueAt } from "../look-inside.ts";
import type { ListLine } from "../nest-lists.ts";

/** How one depth of a list counts. */
interface CountedLevel {
  /** "bullet", "decimal", "lowerLetter" and many more. */
  readonly format: string;
  /** What is written, with "%1" for the number of the first depth. */
  readonly pattern: string;
  readonly start: number;
}

/** What stands in front of a paragraph. */
export interface ParagraphNumber extends Omit<ListLine, "content"> {
  /** All of it, such as "Article 5." Empty for a dot. */
  readonly label: string;
  /** Whether HTML writes the same label by itself. */
  readonly isUsual: boolean;
}

/** Counts a paragraph by its `numPr`. It has to be asked in the order of the text, once for each. */
export type CountParagraph = (numbering: MarkupElement | undefined) => ParagraphNumber | undefined;

const MOST_DEPTH = 8;

/** Reads how the lists count, and begins to. */
export function createCounter(file: MarkupElement | undefined): CountParagraph {
  const lists = readLists(file && childAt(file, "numbering"));
  const counts = new Map<string | undefined, number[]>();
  /** The depths of a list that have already begun with a number of their own. */
  const begun = new Set<string>();
  return (numbering) => {
    const list = lists.get((numbering && valueAt(numbering, ["numId"])) ?? "");
    if (numbering === undefined || list === undefined) return undefined;
    const written = Number(valueAt(numbering, ["ilvl"]) ?? "0");
    const depth = Number.isInteger(written) ? Math.min(Math.max(written, 0), MOST_DEPTH) : 0;
    const level = list.levels.get(depth);
    if (level === undefined) return undefined;
    const startOf = (at: number): number => list.levels.get(at)?.start ?? 1;
    const before = counts.get(list.plan) ?? [];
    const place = `${list.id} ${String(depth)}`;
    if (list.beginsAt.has(depth) && !begun.has(place)) before.splice(depth);
    begun.add(place);
    const numbers = Array.from({ length: depth }, (_, at) => before[at] ?? startOf(at));
    numbers.push((before[depth] ?? level.start - 1) + 1);
    counts.set(list.plan, numbers);
    return describe(level, depth, numbers, (at) => list.levels.get(at)?.format ?? "decimal");
  };
}

function describe(
  { format, pattern }: CountedLevel,
  depth: number,
  numbers: readonly number[],
  formatAt: (depth: number) => string,
): ParagraphNumber | undefined {
  const number = numbers.at(-1) ?? 1;
  if (format === "bullet") return { depth, type: undefined, number, label: "", isUsual: true };
  if (format === "none" || pattern === "") return undefined;
  const label = pattern.replaceAll(/%([1-9])/g, (_, digit: string) => {
    const at = Number(digit) - 1;
    return writeNumber(numbers[at] ?? 1, formatAt(at));
  });
  const type = TYPES.get(format);
  const isUsual = type !== undefined && new RegExp(`^%${String(depth + 1)}[.)]?$`).test(pattern);
  return { depth, type: type ?? "1", number, label, isUsual };
}

const TYPES: ReadonlyMap<string, ListLine["type"]> = new Map([
  ["decimal", "1"],
  ["lowerLetter", "a"],
  ["upperLetter", "A"],
  ["lowerRoman", "i"],
  ["upperRoman", "I"],
]);

interface CountedList {
  readonly id: string;
  /** Lists with the same plan go on counting where the other has stopped. */
  readonly plan: string | undefined;
  /** The depths at which the list begins again when it is there for the first time, all the same. */
  readonly beginsAt: ReadonlySet<number>;
  readonly levels: ReadonlyMap<number, CountedLevel>;
}

function readLists(root: MarkupElement | undefined): ReadonlyMap<string, CountedList> {
  if (root === undefined) return new Map();
  const plans = new Map(
    childrenOf(root, "abstractNum").map((plan) => [
      attributeOf(plan, "abstractNumId"),
      readLevels(plan),
    ]),
  );
  return new Map(
    childrenOf(root, "num").map((list) => {
      const id = attributeOf(list, "numId") ?? "";
      const plan = valueAt(list, ["abstractNumId"]);
      const levels = new Map(plans.get(plan));
      const beginsAt = new Set<number>();
      for (const change of childrenOf(list, "lvlOverride")) {
        const depth = Number(attributeOf(change, "ilvl") ?? "0");
        const own = readLevels(change).get(depth) ?? levels.get(depth);
        const written = valueAt(change, ["startOverride"]);
        if (written !== undefined) beginsAt.add(depth);
        const start = Number(written ?? own?.start ?? 1);
        if (own !== undefined) levels.set(depth, { ...own, start });
      }
      return [id, { id, plan, beginsAt, levels }];
    }),
  );
}

function readLevels(plan: MarkupElement): ReadonlyMap<number, CountedLevel> {
  return new Map(
    childrenOf(plan, "lvl").map((level) => [
      Number(attributeOf(level, "ilvl") ?? "0"),
      {
        format: valueAt(level, ["numFmt"]) ?? "decimal",
        pattern: valueAt(level, ["lvlText"]) ?? "",
        start: Number(valueAt(level, ["start"]) ?? "1") || 0,
      },
    ]),
  );
}

const ROMAN = [
  [1000, "m"],
  [900, "cm"],
  [500, "d"],
  [400, "cd"],
  [100, "c"],
  [90, "xc"],
  [50, "l"],
  [40, "xl"],
  [10, "x"],
  [9, "ix"],
  [5, "v"],
  [4, "iv"],
  [1, "i"],
] as const;
/** A Roman number above this is written in digits. */
const MOST_ROMAN = 3999;

function writeNumber(number: number, format: string): string {
  const type = TYPES.get(format) ?? "1";
  if (type === "1" || number < 1 || number > MOST_ROMAN) return String(number);
  const small = type.toLowerCase() === "i" ? writeRoman(number) : writeLetters(number);
  return type === type.toLowerCase() ? small : small.toUpperCase();
}

function writeRoman(number: number): string {
  let [left, written] = [number, ""];
  for (const [value, letters] of ROMAN) {
    for (; left >= value; left -= value) written += letters;
  }
  return written;
}

/** After "z" come "aa", "bb": so Word counts. */
function writeLetters(number: number): string {
  const letter = String.fromCharCode(97 + ((number - 1) % 26));
  return letter.repeat(Math.ceil(number / 26));
}
