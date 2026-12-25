// The check "axe": the rules of WCAG that a program can judge and that no check of ours asks: names, roles, languages,
// lists, tables, fields, the title of the page.
import axe, { type Result, type RunOptions } from "axe-core";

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
  return violations.map(describe);
}

function describe({ id, help, helpUrl, nodes }: Result): string {
  const places = nodes.map(({ target }) => target.join(" "));
  return `axe, ${id}: ${help}. At ${places.join(", ")}. ${helpUrl}`;
}
