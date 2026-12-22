// Which licences may enter the repository. The rule is the forge's (engineering → security §6); a change to
// either table needs a line in docs/DECISIONS.md.
import type { InstalledPackage } from "./installed-packages.ts";

/**
 * Licences anyone may add without asking, by their SPDX name.
 *
 * @remarks
 * A name is compared as a whole. A choice such as `(MIT OR GPL-3.0)` is therefore refused until a person has read it.
 */
const ALLOWED_LICENCES: ReadonlySet<string> = new Set([
  "MIT",
  "Apache-2.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "ISC",
  "0BSD",
  "Unlicense",
  "CC0-1.0",
  "OFL-1.1",
]);

/** A build tool whose licence is outside the allowed ones and which Moni accepted by name. */
export interface AcceptedException {
  readonly packageName: string;
  /** The licence he accepted. When a new version has another one, the package is refused again. */
  readonly licence: string;
  readonly reason: string;
  readonly acceptedOn: string;
}

/**
 * Accepted by Moni, build only: tools with a licence outside the allowed ones (docs/DECISIONS.md, 2026-12-22).
 * None of them ships to the reader. The acceptance names the package, not the licence: another package with the
 * same licence is refused until it gets a row of its own.
 */
export const ACCEPTED_BUILD_ONLY: readonly AcceptedException[] = [
  {
    packageName: "lightningcss",
    licence: "MPL-2.0",
    reason: "Vite makes the style files smaller with it",
    acceptedOn: "2026-12-22",
  },
  {
    packageName: "minimatch",
    licence: "BlueOak-1.0.0",
    reason: "ESLint and typescript-eslint match file names with it",
    acceptedOn: "2026-12-22",
  },
  {
    packageName: "@isaacs/nonrecursive-glob-match",
    licence: "BlueOak-1.0.0",
    reason: "minimatch is built on it",
    acceptedOn: "2026-12-22",
  },
];

/** The packages that are not simply allowed. */
export interface LicenceReview {
  /** Outside the allowed licences, accepted by name for building only. */
  readonly accepted: readonly InstalledPackage[];
  /** Outside the allowed licences, and not accepted by anyone. */
  readonly refused: readonly InstalledPackage[];
}

/** Sorts out the packages whose licence is not an allowed one. */
export function reviewLicences(packages: readonly InstalledPackage[]): LicenceReview {
  const notAllowed = packages.filter(({ licence }) => !ALLOWED_LICENCES.has(licence));
  return {
    accepted: notAllowed.filter(isAccepted),
    refused: notAllowed.filter((installed) => !isAccepted(installed)),
  };
}

function isAccepted(installed: InstalledPackage): boolean {
  return ACCEPTED_BUILD_ONLY.some(
    ({ packageName, licence }) =>
      licence === installed.licence &&
      (packageName === installed.name || isBinaryOf(packageName, installed)),
  );
}

/** A tool brings its binary as a second package named after it, for example `lightningcss-linux-x64-gnu`. */
function isBinaryOf(packageName: string, installed: InstalledPackage): boolean {
  return installed.platformBound && installed.name.startsWith(`${packageName}-`);
}
