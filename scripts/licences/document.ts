// Writes the text of docs/LICENCES.md. The same packages always give the same text, whatever their order:
// that is what lets the check compare the file with a fresh text.
import type { InstalledPackage } from "./installed-packages.ts";
import type { AcceptedException } from "./policy.ts";

const INTRODUCTION = `# LICENCES — installed packages

Written by \`pnpm licences:write\`; never edited by hand. The rule behind it: \`scripts/licences/policy.ts\`.

Packages made for one operating system or processor differ from computer to computer. Their licence is checked
like every other, but they are not listed here.`;

/**
 * Returns the whole document.
 *
 * @param packages - Every installed package, in any order. One installed twice in the same version is listed once.
 * @param decisions - The licences that wait for a decision.
 */
export function renderDocument(
  packages: readonly InstalledPackage[],
  decisions: readonly AcceptedException[],
): string {
  const exceptionRows = decisions.map(({ packageName, licence, reason, acceptedOn }) =>
    renderRow([packageName, licence, reason, acceptedOn]),
  );
  const packageRows = packages
    .filter(({ platformBound }) => !platformBound)
    .map(({ name, version, licence }) => renderRow([name, version, licence]));

  return `${[
    INTRODUCTION,
    "## Accepted by Moni, build only",
    renderTable(["Package", "Licence", "Why it is here", "Accepted on"], exceptionRows),
    "## Packages",
    // Plain sort: the order of a sort by language would depend on the computer.
    renderTable(["Package", "Version", "Licence"], [...new Set(packageRows)].sort()),
  ].join("\n\n")}\n`;
}

function renderTable(headings: readonly string[], rows: readonly string[]): string {
  return [renderRow(headings), `|${"---|".repeat(headings.length)}`, ...rows].join("\n");
}

function renderRow(cells: readonly string[]): string {
  return `| ${cells.join(" | ")} |`;
}
