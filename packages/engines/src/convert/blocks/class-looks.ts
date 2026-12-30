// Finds out what the classes of a publisher do to a text. Many books write no word in <i>, only in <span class="c7">, and a
// format without style sheets would lose every such word.
import type { Look, TextBlock } from "./block.ts";

/** What a style changes. What is missing stays as it was. */
export interface StyleChange {
  readonly look: Partial<Pick<Look, "isBold" | "isItalic" | "isUnderlined" | "isStruck" | "shift">>;
  readonly align: TextBlock["align"];
}

/** What the elements of a chapter look like, by class. */
export type ClassLooks = ReadonlyMap<string, StyleChange>;

/** A rule whose selectors are read below. */
const RULE = /([^{}]+)\{([^{}]*)\}/g;
/** Only a single class, with or without an element before it: what stands in what is not looked at. */
const SINGLE_CLASS = /^[a-z\d]*\.([\w-]+)$/i;
const ALIGNS: ReadonlyMap<string, TextBlock["align"]> = new Map([
  ["left", "left"],
  ["start", "left"],
  ["center", "center"],
  ["right", "right"],
  ["end", "right"],
  ["justify", "justify"],
]);

/** Reads the style sheets of a chapter. */
export function readClassLooks(styles: readonly string[]): ClassLooks {
  const looks = new Map<string, StyleChange>();
  const rules = styles.flatMap((style) => [
    ...style.replaceAll(/\/\*[\s\S]*?\*\//g, "").matchAll(RULE),
  ]);
  for (const [, selectors = "", declarations = ""] of rules) {
    const change = readDeclarations(declarations);
    for (const selector of selectors.split(",")) {
      const [, name] = SINGLE_CLASS.exec(selector.trim()) ?? [];
      if (name !== undefined) looks.set(name, join(looks.get(name), change));
    }
  }
  return looks;
}

/** Reads what stands between the brackets of a rule, or in the attribute `style`. */
export function readDeclarations(declarations: string): StyleChange {
  const values = new Map(
    declarations.split(";").map((line) => {
      const [name = "", ...value] = line.toLowerCase().split(":");
      return [name.trim(), value.join(":").replace("!important", "").trim()] as const;
    }),
  );
  const weight = values.get("font-weight");
  const slant = values.get("font-style");
  const line = values.get("text-decoration") ?? values.get("text-decoration-line");
  const height = values.get("vertical-align");
  return {
    look: {
      ...(weight === undefined
        ? {}
        : { isBold: weight.startsWith("bold") || Number(weight) >= 600 }),
      ...(slant === undefined
        ? {}
        : { isItalic: slant === "italic" || slant.startsWith("oblique") }),
      ...(line === undefined
        ? {}
        : { isUnderlined: line.includes("underline"), isStruck: line.includes("line-through") }),
      ...(height === "super" ? { shift: "up" } : {}),
      ...(height === "sub" ? { shift: "down" } : {}),
    },
    align: ALIGNS.get(values.get("text-align") ?? ""),
  };
}

const join = (before: StyleChange | undefined, change: StyleChange): StyleChange => ({
  look: { ...before?.look, ...change.look },
  align: change.align ?? before?.align,
});

/** Joins what the classes and the own style of an element do. */
export function changeOf(attributes: ReadonlyMap<string, string>, looks: ClassLooks): StyleChange {
  const classes = (attributes.get("class") ?? "")
    .split(/\s+/)
    .flatMap((name) => looks.get(name) ?? []);
  const own = attributes.get("style");
  const all = own === undefined ? classes : [...classes, readDeclarations(own)];
  return all.reduce(join, { look: {}, align: undefined });
}
