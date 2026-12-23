// What a run of the licence check leads to. Values in, values out: main.ts reads the files and carries it out.
import { renderDocument } from "./document.ts";
import type { InstalledPackage } from "./installed-packages.ts";
import { ACCEPTED_BUILD_ONLY, reviewLicences } from "./policy.ts";

/** What main.ts has to do after a run. */
export type Outcome =
  | { readonly kind: "ok" }
  /** Write this text to docs/LICENCES.md. */
  | { readonly kind: "write"; readonly text: string }
  /** End with an error; the message says what is wrong and what to do next. */
  | { readonly kind: "fail"; readonly message: string };

/** Everything {@link checkInstalled} decides from. */
export interface InstalledCheck {
  /** Every installed package, build tools included. */
  readonly packages: readonly InstalledPackage[];
  /** The copied libraries, which pnpm does not know. */
  readonly copied: readonly InstalledPackage[];
  /** Whether docs/LICENCES.md is only compared or written anew. */
  readonly mode: "check" | "write";
  /** The present text of docs/LICENCES.md; `undefined` when there is no such file. */
  readonly currentText: string | undefined;
}

/** Judges everything that is installed and says whether docs/LICENCES.md has to change. */
export function checkInstalled({ packages, copied, mode, currentText }: InstalledCheck): Outcome {
  // An empty list would pass every check, so it is refused instead of being believed.
  if (packages.length === 0) {
    return { kind: "fail", message: "pnpm lists no packages: run `pnpm install` first." };
  }
  const { refused } = reviewLicences([...packages, ...copied], ACCEPTED_BUILD_ONLY);
  if (refused.length > 0) {
    return {
      kind: "fail",
      message:
        `Licence not allowed:\n${renderLines(refused)}\n` +
        "Remove the package, or ask Moni and record his answer (scripts/licences/policy.ts).",
    };
  }
  const text = renderDocument(packages, ACCEPTED_BUILD_ONLY, copied);
  if (mode === "write") return { kind: "write", text };
  if (currentText === text) return { kind: "ok" };
  return {
    kind: "fail",
    message: "docs/LICENCES.md is stale: run `pnpm licences:write` and commit the file.",
  };
}

/**
 * Judges what ships to the reader, where no exception counts: they were accepted for building only.
 *
 * @param packages - The packages under `dependencies`, with everything they bring, and the copied libraries. There may be
 * none.
 */
export function checkShipped(packages: readonly InstalledPackage[]): Outcome {
  const { refused } = reviewLicences(packages, []);
  if (refused.length === 0) return { kind: "ok" };
  return {
    kind: "fail",
    message:
      `Licence not allowed in what ships to the reader:\n${renderLines(refused)}\n` +
      "Move a build tool to devDependencies; replace a package the app itself needs.",
  };
}

/** Returns the note that names the installed exceptions, or an empty text when there are none. */
export function describeAccepted(packages: readonly InstalledPackage[]): string {
  const { accepted } = reviewLicences(packages, ACCEPTED_BUILD_ONLY);
  return accepted.length === 0
    ? ""
    : `Note: accepted by name, build only:\n${renderLines(accepted)}`;
}

function renderLines(packages: readonly InstalledPackage[]): string {
  return packages
    .map(({ name, version, licence }) => `  ${name} ${version}: ${licence}`)
    .join("\n");
}
