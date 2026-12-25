// Which licences may enter the repository. The rule is the forge's (engineering → security §6); a change to
// either table needs a line in docs/DECISIONS.md.
import type { InstalledPackage } from "./installed-packages.ts";

/**
 * Licences anyone may add without asking, by their SPDX name.
 *
 * @remarks
 * A name is compared as a whole. A choice such as `(MIT OR Apache-2.0)` is therefore refused until a person has read
 * it; once accepted, the whole expression is added to this set as one more name.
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
  /**
   * How the names of its binaries begin, for a tool that brings one per system as a package of its own.
   * Without it only the package itself is accepted.
   */
  readonly binaryPrefix?: string;
}

/** The systems a binary can be made for, by Node's names (`process.platform`). */
const BINARY_SYSTEMS = ["android", "darwin", "freebsd", "linux", "win32"];

/**
 * Accepted by Moni, build only: tools with a licence outside the allowed ones (docs/DECISIONS.md, 2026-12-22).
 * None of them may ship to the reader: `pnpm licences:check` refuses them there. The acceptance names the package
 * together with its licence: another package with the same licence is refused until it gets a row of its own.
 */
export const ACCEPTED_BUILD_ONLY: readonly AcceptedException[] = [
  {
    packageName: "lightningcss",
    licence: "MPL-2.0",
    reason: "Vite makes the style files smaller with it",
    acceptedOn: "2026-12-22",
    binaryPrefix: "lightningcss-",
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
  {
    packageName: "axe-core",
    licence: "MPL-2.0",
    reason: "the browser tests ask it for faults of accessibility",
    acceptedOn: "2026-12-23",
  },
];

/** The packages that are not simply allowed. */
export interface LicenceReview {
  /** Outside the allowed licences, accepted by name for building only. */
  readonly accepted: readonly InstalledPackage[];
  /** Outside the allowed licences, and not accepted by anyone. */
  readonly refused: readonly InstalledPackage[];
}

/**
 * Sorts out the packages whose licence is not an allowed one.
 *
 * @param packages - The packages to judge.
 * @param exceptions - The packages accepted by name; none for what ships to the reader.
 */
export function reviewLicences(
  packages: readonly InstalledPackage[],
  exceptions: readonly AcceptedException[],
): LicenceReview {
  const isAccepted = (installed: InstalledPackage): boolean =>
    exceptions.some((exception) => covers(exception, installed));
  const notAllowed = packages.filter(({ licence }) => !ALLOWED_LICENCES.has(licence));
  return {
    accepted: notAllowed.filter(isAccepted),
    refused: notAllowed.filter((installed) => !isAccepted(installed)),
  };
}

function covers(exception: AcceptedException, installed: InstalledPackage): boolean {
  return (
    exception.licence === installed.licence &&
    (exception.packageName === installed.name || isBinaryOf(exception, installed))
  );
}

/** Tells a tool's own binary, such as `lightningcss-linux-x64-gnu`, from a stranger with a similar name. */
function isBinaryOf({ binaryPrefix }: AcceptedException, installed: InstalledPackage): boolean {
  if (binaryPrefix === undefined || !installed.platformBound) return false;
  return BINARY_SYSTEMS.some((system) => installed.name.startsWith(`${binaryPrefix}${system}-`));
}
