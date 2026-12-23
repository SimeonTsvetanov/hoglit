// Writes the text of docs/LICENCES.md. The same packages always give the same text, whatever their order:
// that is what lets the check compare the file with a fresh text.
import { renderRow, renderTable } from "../shared/markdown.ts";
import type { InstalledPackage } from "./installed-packages.ts";
import type { AcceptedException } from "./policy.ts";

const INTRODUCTION = `# LICENCES — installed packages

Written by \`pnpm licences:write\`; never edited by hand. The rule behind it: \`scripts/licences/policy.ts\`.

Packages made for one operating system or processor differ from computer to computer. Only the ones installed on
the computer that runs the check are checked; none is listed here.`;

/**
 * Returns the whole document.
 *
 * @param packages - Every installed package, in any order. One installed twice in the same version is listed once.
 * @param exceptions - The build tools accepted by name although their licence is not an allowed one.
 * @param copied - The copied libraries, each with its commit as the version.
 */
export function renderDocument(
  packages: readonly InstalledPackage[],
  exceptions: readonly AcceptedException[],
  copied: readonly InstalledPackage[],
): string {
  const exceptionRows = exceptions.map(({ packageName, licence, reason, acceptedOn }) =>
    renderRow([packageName, licence, reason, acceptedOn]),
  );
  const copiedRows = copied.map(({ name, version, licence }) =>
    renderRow([name, version, licence]),
  );
  const packageRows = packages
    .filter(({ platformBound }) => !platformBound)
    .map(({ name, version, licence }) => renderRow([name, version, licence]));

  return `${[
    INTRODUCTION,
    "## Accepted by Moni, build only",
    renderTable(["Package", "Licence", "Why it is here", "Accepted on"], exceptionRows),
    "## Copied into this repository",
    renderTable(["Library", "Commit", "Licence"], [...copiedRows].sort()),
    "## Packages",
    // Plain sort: the order of a sort by language would depend on the computer.
    renderTable(["Package", "Version", "Licence"], [...new Set(packageRows)].sort()),
  ].join("\n\n")}\n`;
}
