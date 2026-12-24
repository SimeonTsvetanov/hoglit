// Cleans the styles of a book. The browser reads them first and we look at what it understood, so nobody can hide an address
// in a way of writing that the browser reads and we do not.
import { hasNoAddress } from "./allowed-styles.ts";
import { isNestedTooDeep } from "./nesting-depth.ts";
import { limitToPages } from "./page-limits.ts";

/**
 * Returns a style sheet that asks for nothing outside the page.
 *
 * Only rules for elements stay, also inside `@media` and `@supports`, but not inside each other. Fonts, imports and
 * everything else go, and so does a whole sheet that would stop the browser or could hide that it does.
 */
export function cleanStyleSheet(text: string): string {
  if (isNestedTooDeep(text)) return "";
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(text);
  return [...sheet.cssRules]
    .filter(cleanRule)
    .map(({ cssText }) => cssText)
    .join("\n");
}

/** Returns what a `style` attribute may say. Nothing is left of one that would stop the browser, as with a whole sheet. */
export function cleanOwnStyle(text: string): string {
  // Nobody has read it before: the policy keeps the browser from the `style` attributes of a chapter that is taken apart.
  if (text === "" || isNestedTooDeep(text)) return "";
  const { style } = document.createElement("span"); // it never stands in the page, so nothing is fetched
  style.cssText = text;
  cleanDeclarations(style);
  // Without its `!important`: on an element that would win even over ours, which keep the text on the page.
  for (const property of [...style]) style.setProperty(property, style.getPropertyValue(property));
  return style.cssText;
}

/** Cleans a rule and those inside it. Returns whether it may stay at all. */
function cleanRule(rule: CSSRule): boolean {
  const isForElements = rule instanceof CSSStyleRule;
  if (isForElements) cleanDeclarations(rule.style);
  else if (!(rule instanceof CSSMediaRule || rule instanceof CSSSupportsRule)) return false;
  // From the last to the first, because some go. A rule inside one for elements always does: each `&` in it stands for the
  // whole list of names around it, so 400 letters in nine levels hold the browser for longer than anybody waits.
  for (let index = rule.cssRules.length - 1; index >= 0; index -= 1) {
    const inside = rule.cssRules[index];
    if (isForElements || inside === undefined || !cleanRule(inside)) rule.deleteRule(index);
  }
  return true;
}

/** Takes out each declaration that has an address, or that could get one later, and what no page can hold. */
function cleanDeclarations(style: CSSStyleDeclaration): void {
  for (const property of [...style]) {
    // A property of the book's own (`--x`) can hold anything, and means nothing without `var()`.
    if (property.startsWith("--") || !hasNoAddress(style.getPropertyValue(property))) {
      style.removeProperty(property);
    }
  }
  limitToPages(style);
  // Should a browser ever leave a property out of its list, then all of the block goes.
  if (!hasNoAddress(style.cssText)) style.cssText = "";
}
