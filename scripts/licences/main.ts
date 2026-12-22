// The licence check behind `pnpm licences:write` and `pnpm licences:check`. It reads a list from pnpm on standard
// input and touches the outside world; what the list means is decided in outcome.ts.
//   --check    every installed package is allowed and docs/LICENCES.md is up to date
//   --write    every installed package is allowed; writes docs/LICENCES.md
//   --shipped  the list holds only what ships to the reader (`--prod`), and no exception is in it
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { text } from "node:stream/consumers";
import { ExpectedFailure } from "./expected-failure.ts";
import {
  describePackage,
  parseListing,
  type InstalledPackage,
  type ListedPackage,
} from "./installed-packages.ts";
import { checkInstalled, checkShipped, describeAccepted, type Outcome } from "./outcome.ts";

const DOCUMENT = new URL("../../docs/LICENCES.md", import.meta.url);

try {
  carryOut(await judge(process.argv[2] ?? ""));
} catch (error) {
  if (!(error instanceof ExpectedFailure)) throw error;
  fail(error.message);
}

async function judge(argument: string): Promise<Outcome> {
  switch (argument) {
    case "--check":
      return judgeInstalled("check");
    case "--write":
      return judgeInstalled("write");
    case "--shipped":
      return checkShipped(await readPackages());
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
  return checkInstalled({ packages, mode, currentText });
}

async function readPackages(): Promise<readonly InstalledPackage[]> {
  return parseListing(await text(process.stdin)).map((listed) =>
    describePackage(listed, readManifest(listed)),
  );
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
  if (outcome.kind === "fail") fail(outcome.message);
}

function fail(message: string): void {
  console.error(message);
  process.exitCode = 1;
}
