// The licence check behind `pnpm licences:write` and `pnpm licences:check`. It reads a list from pnpm on standard
// input and touches the outside world; what the list means is decided in outcome.ts.
//   --check    every installed package is allowed and docs/LICENCES.md is up to date
//   --write    every installed package is allowed; writes docs/LICENCES.md
//   --shipped  the list holds only what ships to the reader (`--prod`), and no exception is in it
// Each of them also reads the copied libraries, which pnpm does not know.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { text } from "node:stream/consumers";
import { fileURLToPath } from "node:url";
import { readCopiedLibraries } from "../shared/copied-library-folders.ts";
import { endWith, ExpectedFailure, failWith } from "../shared/expected-failure.ts";
import {
  describePackage,
  parseListing,
  type InstalledPackage,
  type ListedPackage,
} from "./installed-packages.ts";
import { checkInstalled, checkShipped, describeAccepted, type Outcome } from "./outcome.ts";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const DOCUMENT = join(ROOT, "docs/LICENCES.md");

try {
  carryOut(await judge(process.argv[2] ?? ""));
} catch (error) {
  endWith(error);
}

async function judge(argument: string): Promise<Outcome> {
  switch (argument) {
    case "--check":
      return judgeInstalled("check");
    case "--write":
      return judgeInstalled("write");
    case "--shipped":
      return checkShipped([...(await readPackages()), ...readCopied()]);
    default:
      throw new ExpectedFailure(
        "The licence check was not told what to do: run `pnpm licences:check` or `pnpm licences:write`.",
      );
  }
}

async function judgeInstalled(mode: "check" | "write"): Promise<Outcome> {
  const packages = await readPackages();
  const note = describeAccepted(packages);
  if (note !== "") console.warn(note);
  const currentText = existsSync(DOCUMENT) ? readFileSync(DOCUMENT, "utf8") : undefined;
  return checkInstalled({ packages, copied: readCopied(), mode, currentText });
}

async function readPackages(): Promise<readonly InstalledPackage[]> {
  return parseListing(await text(process.stdin)).map((listed) =>
    describePackage(listed, readManifest(listed)),
  );
}

/** A copied library goes with the app on every computer, so none is bound to a platform. */
function readCopied(): readonly InstalledPackage[] {
  return readCopiedLibraries(ROOT).map(({ name, version, licence }) => ({
    name,
    version,
    licence,
    platformBound: false,
  }));
}

function readManifest({ folder }: ListedPackage): string {
  try {
    return readFileSync(join(folder, "package.json"), "utf8");
  } catch (cause) {
    throw new ExpectedFailure(`package.json in ${folder} cannot be read: run \`pnpm install\`.`, {
      cause,
    });
  }
}

function carryOut(outcome: Outcome): void {
  if (outcome.kind === "write") writeFileSync(DOCUMENT, outcome.text);
  if (outcome.kind === "fail") failWith(outcome.message);
}
