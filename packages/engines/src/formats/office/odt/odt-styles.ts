// The styles of an ODT. Those that a person chose have names; for everything else the program makes one of its own, called "P1" or "T7".
import { attributeOf, type MarkupElement } from "@app/engines/books";
import { childAt, childrenOf, valueAt } from "../look-inside.ts";
import type { ListLine } from "../nest-lists.ts";
import { lookOfName, type ParagraphLook } from "../paragraphs.ts";
import type { Mark } from "../pieces.ts";

/** What a paragraph or a part of it has from its style. */
export interface OdtStyle extends ParagraphLook {
  /** For each look whether it is on or off. One that is missing stays as it is around. */
  readonly marks: ReadonlyMap<Mark, boolean>;
  readonly isHidden: boolean;
}

/** How one depth of a list is numbered. */
export interface OdtListLevel {
  /** As HTML writes it, or `undefined` for dots. */
  readonly type: ListLine["type"];
  readonly start: number;
}

/** The styles of one document. */
export interface OdtStyles {
  readonly styleOf: (family: "paragraph" | "text", name: string | undefined) => OdtStyle;
  readonly listAt: (name: string | undefined, depth: number) => OdtListLevel;
}

const TYPES = ["1", "a", "A", "i", "I"] as const;
const NO_STYLE: OdtStyle = { marks: new Map(), isHidden: false };
const DOTS: OdtListLevel = { type: undefined, start: 1 };
/** A style is based on another one, and a wrong file goes round in a circle. */
const MOST_STEPS = 20;

/** Reads the styles out of the elements that hold them: two in the file of the text, two in that of the styles. */
export function readOdtStyles(holders: readonly MarkupElement[]): OdtStyles {
  const all = holders.flatMap((holder) => childrenOf(holder));
  const elements = new Map(
    all
      .filter(({ name }) => name === "style")
      .map((style) => [
        `${attributeOf(style, "family") ?? ""} ${attributeOf(style, "name") ?? ""}`,
        style,
      ]),
  );
  const lists = new Map(
    all
      .filter(({ name }) => name === "list-style")
      .map((list) => [attributeOf(list, "name"), childrenOf(list)]),
  );
  const known = new Map<string, OdtStyle>();
  const find = (family: string, name: string | undefined, steps: number): OdtStyle => {
    const key = `${family} ${name ?? ""}`;
    const element = elements.get(key);
    if (element === undefined || steps > MOST_STEPS) {
      return { ...NO_STYLE, ...lookOfName(plainName(name)) };
    }
    const parent = (): OdtStyle =>
      find(family, attributeOf(element, "parent-style-name"), steps + 1);
    const found = known.get(key) ?? readStyle(element, parent());
    known.set(key, found);
    return found;
  };
  return {
    styleOf: (family, name) => find(family, name, 0),
    listAt: (name, depth) => {
      const level = lists.get(name)?.find((one) => Number(attributeOf(one, "level")) === depth + 1);
      if (!level?.name.endsWith("number")) return DOTS;
      const type = attributeOf(level, "num-format") ?? "";
      return {
        type: TYPES.find((one) => one === type) ?? "1",
        start: Number(attributeOf(level, "start-value") ?? "1"),
      };
    },
  };
}

function readStyle(style: MarkupElement, parent: OdtStyle): OdtStyle {
  const own = lookOfName(plainName(attributeOf(style, "name")));
  const letters = childAt(style, "text-properties");
  const align = valueAt(style, ["paragraph-properties"], "text-align");
  return {
    level: own.level ?? parent.level,
    isSubtitle: own.isSubtitle ?? parent.isSubtitle,
    isQuotation: own.isQuotation ?? parent.isQuotation,
    align: align === undefined ? parent.align : ALIGNS.get(align),
    marks: new Map([...parent.marks, ...(letters === undefined ? [] : readMarks(letters))]),
    isHidden: letters === undefined ? parent.isHidden : attributeOf(letters, "display") === "none",
  };
}

/** A space in a name is written as "_20_". */
const plainName = (name = ""): string => name.replaceAll("_20_", " ");

const ALIGNS: ReadonlyMap<string, ParagraphLook["align"]> = new Map([
  ["center", "center"],
  ["right", "right"],
  ["end", "right"],
]);

function* readMarks(letters: MarkupElement): Generator<readonly [Mark, boolean], void> {
  const weight = attributeOf(letters, "font-weight");
  if (weight !== undefined) yield ["b", weight === "bold" || Number(weight) >= 600];
  const slant = attributeOf(letters, "font-style");
  if (slant !== undefined) yield ["i", slant !== "normal"];
  const under = attributeOf(letters, "text-underline-style");
  if (under !== undefined) yield ["u", under !== "none"];
  const through = attributeOf(letters, "text-line-through-style");
  if (through !== undefined) yield ["s", through !== "none"];
  // "super 58%", or how far the letters stand above the line.
  const height = attributeOf(letters, "text-position");
  if (height === undefined) return;
  const isBelow = /^(?:sub|-)/.test(height);
  const isUsual = /^(?:0%|normal)/.test(height);
  yield ["sup", !isBelow && !isUsual];
  yield ["sub", isBelow];
}
