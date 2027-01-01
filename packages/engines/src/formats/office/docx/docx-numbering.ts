// Reads how the lists of a DOCX count.
import { attributeOf, type MarkupElement } from "@app/engines/books";
import {
  type CountedLevel,
  type CountedList,
  createListCounter,
  MOST_DEPTH,
  type ParagraphNumber,
} from "../count-lists.ts";
import { childAt, childrenOf, valueAt } from "../look-inside.ts";

/** Counts a paragraph by its `numPr`. It has to be asked in the order of the text, once for each. */
export type CountParagraph = (numbering: MarkupElement | undefined) => ParagraphNumber | undefined;

/** Reads how the lists count, and begins to. */
export function createCounter(file: MarkupElement | undefined): CountParagraph {
  const count = createListCounter(readLists(file && childAt(file, "numbering")));
  return (numbering) => {
    if (numbering === undefined) return undefined;
    const written = Number(valueAt(numbering, ["ilvl"]) ?? "0");
    const depth = Number.isInteger(written) ? Math.min(Math.max(written, 0), MOST_DEPTH) : 0;
    return count(valueAt(numbering, ["numId"]) ?? "", depth);
  };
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
      return [id, { plan, beginsAt, levels }];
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
