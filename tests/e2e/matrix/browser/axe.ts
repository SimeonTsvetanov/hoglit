// The check "axe": the rules of WCAG that a program can judge and that no check of ours asks: names, roles, languages,
// lists, tables, fields, the title of the page.
import axe, { type NodeResult, type Result, type RunOptions } from "axe-core";

const OPTIONS: RunOptions = {
  runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
  // Our own checks judge these two, and more strictly: `contrast` also sees a gradient, `targets` asks more of a main action.
  rules: { "color-contrast": { enabled: false }, "target-size": { enabled: false } },
  // The page of a book is the work of its publisher, and nothing may run in its frame.
  iframes: false,
  resultTypes: ["violations"],
};

/** Finds what axe calls a violation, of any weight. It looks at the whole page, because its language and title belong to it. */
export async function findViolations(): Promise<readonly string[]> {
  const { violations } = await axe.run(document, OPTIONS);
  return violations
    .map((found) =>
      found.id === "label-content-name-mismatch"
        ? { ...found, nodes: found.nodes.filter((node) => !isSaidTwice(node)) }
        : found,
    )
    .filter(({ nodes }) => nodes.length > 0)
    .map(describe);
}

/** The words on a cover and below it. */
const COVER_WORDS = ["drawn-title", "drawn-authors", "caption-title", "caption-authors"]
  .map((part) => `.library-${part}`)
  .join(", ");

/**
 * Whether a cover has each of its words in its name. The title stands on its picture and again below it, perhaps cut, and axe
 * looks for all that in one row.
 */
function isSaidTwice({ target }: NodeResult): boolean {
  const button = document.querySelector(target.join(" "));
  const name = button?.getAttribute("aria-label") ?? "";
  const words = [...(button?.querySelectorAll(COVER_WORDS) ?? [])];
  return (
    words.length > 0 &&
    words.every(({ textContent }) => name.includes(textContent.replace(/…$/, "").trim()))
  );
}

function describe({ id, help, helpUrl, nodes }: Result): string {
  const places = nodes.map(({ target }) => target.join(" "));
  return `axe, ${id}: ${help}. At ${places.join(", ")}. ${helpUrl}`;
}
