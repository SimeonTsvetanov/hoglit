// The styles that stand in the elements themselves, `<img style="width: 5ex">`. Our policy forbids them there, but not as rules
// of a style sheet, so each becomes a class with a rule.
import { isBlank } from "./html-tree.ts";
import { ESCAPED, findQuoteEnd, freeOfAddresses } from "./style-addresses.ts";

/** Returns the class that stands for the style of an element, or `undefined` when the style says nothing. */
export type NameStyle = (style: string) => string | undefined;

/** Collects the styles of the elements in a chapter. `writeStyles` gives one sheet with all of them, or none. */
export function collectOwnStyles(): {
  readonly nameStyle: NameStyle;
  readonly writeStyles: () => readonly string[];
} {
  const classes = new Map<string, string>();
  return {
    nameStyle: (style) => {
      // Such a character has no meaning in an element, and would end the rule that is made here.
      if (isBlank(style) || /[{}]/.test(style)) return undefined;
      const name = classes.get(style) ?? `own-style-${String(classes.size)}`;
      classes.set(style, name);
      return name;
    },
    writeStyles: () => {
      const rules = [...classes].map(([style, name]) => writeRule(name, style));
      return rules.length === 0 ? [] : [rules.join("\n")];
    },
  };
}

/**
 * Writes a style as a rule. It wins over what the sheets of the book say, even of "#map img": no element has three ids, so each
 * fits the part in brackets, and that counts as much as three.
 */
function writeRule(name: string, style: string): string {
  return `.${name}:not(#a#b#c) { ${closeStyle(freeOfAddresses(style).css)} }`;
}

/** What can leave something open. A character that a "\" marks opens and closes nothing. */
const PART = new RegExp(`${ESCAPED.source}|["'()[\\]]`, "g");
/** A "\\" at the very end that marks nothing. It would mark what is written behind the style. */
const LOOSE_ESCAPE = /(?<!\\)((?:\\\\)*)\\$/;

/**
 * Closes the quotes and brackets that a style leaves open. In its element the end of the attribute does that; in a sheet they
 * would swallow every rule behind it, and with them the sizes of other pictures.
 */
function closeStyle(style: string): string {
  const css = style.replace(LOOSE_ESCAPE, "$1");
  const missing: string[] = [];
  const parts = new RegExp(PART);
  for (let found = parts.exec(css); found !== null; found = parts.exec(css)) {
    const [part] = found;
    if (part === "(") missing.push(")");
    else if (part === "[") missing.push("]");
    else if (part === missing.at(-1)) missing.pop();
    else if (part === '"' || part === "'") {
      const end = findQuoteEnd(css, found.index);
      if (end === css.length) missing.push(part);
      parts.lastIndex = end + 1;
    }
  }
  return css + missing.toReversed().join("");
}
