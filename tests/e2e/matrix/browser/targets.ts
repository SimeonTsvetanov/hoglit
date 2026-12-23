// The check "targets": every control is large enough for a thumb (WCAG 2.2 AA, 2.5.8; for main actions our own bar).
import { controlsOf, type Drawn } from "./drawn.ts";

const SMALLEST = 24;
const SMALLEST_MAIN_ACTION = 44;
/** The class that `Button` of shell.look gives to `kind="main"`; proof.spec.ts holds the two together. */
export const MAIN_ACTION = ".button--main";
/** The browser may give 43.99 for 44. */
const TOLERANCE = 0.1;

/** Finds each control that is too small to hit. */
export function findSmallTargets(screen: Element): readonly string[] {
  return controlsOf(screen).flatMap(judge);
}

function judge({ element, name }: Drawn): readonly string[] {
  if (isInSentence(element)) return [];
  // A label takes the press for its field, so the larger of the two counts.
  const boxes = [element, element.closest("label") ?? element].map((one) =>
    one.getBoundingClientRect(),
  );
  const width = Math.max(...boxes.map((box) => box.width));
  const height = Math.max(...boxes.map((box) => box.height));
  const needed = element.matches(MAIN_ACTION) ? SMALLEST_MAIN_ACTION : SMALLEST;
  if (Math.min(width, height) >= needed - TOLERANCE) return [];
  return [
    `${name} is ${width.toFixed(0)}x${height.toFixed(0)} px and needs ${String(needed)}x${String(needed)}. ` +
      `Give it a smallest size or more padding.`,
  ];
}

/** WCAG leaves out a link in the middle of a sentence: its line decides how tall it can be. */
function isInSentence(element: Element): boolean {
  const isInline = getComputedStyle(element).display === "inline";
  // Other links beside it are no sentence, and neither is a dot or a line between them.
  const beside = [...(element.parentElement?.childNodes ?? [])].filter(
    (one) => one instanceof Text,
  );
  return isInline && beside.some(({ data }) => /\p{Letter}/u.test(data));
}
