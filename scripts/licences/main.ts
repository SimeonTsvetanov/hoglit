// The licence check: `pnpm licences:write` and `pnpm licences:check`. It reads pnpm's list from standard input,
// fails on a licence nobody approved, then writes docs/LICENCES.md or fails when that file is stale.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { text } from "node:stream/consumers";
import { renderDocument } from "./document.ts";
import { describePackage, parseListing, type InstalledPackage } from "./installed-packages.ts";
import { ACCEPTED_BUILD_ONLY, reviewLicences } from "./policy.ts";

const DOCUMENT = new URL("../../docs/LICENCES.md", import.meta.url);

const mode = process.argv[2];
if (mode !== "--check" && mode !== "--write") {
  throw new Error("say what to do: --check or --write");
}

const packages = parseListing(await text(process.stdin)).map((listed) =>
  describePackage(listed, readFileSync(join(listed.folder, "package.json"), "utf8")),
);
const { accepted, refused } = reviewLicences(packages);
if (accepted.length > 0) {
  console.warn(`Note: accepted by name, build only:\n${renderLines(accepted)}`);
}

const document = renderDocument(packages, ACCEPTED_BUILD_ONLY);
if (refused.length > 0) {
  fail(
    `Licence not allowed:\n${renderLines(refused)}\n` +
      "Remove the package, or ask Moni and record his answer (scripts/licences/policy.ts).",
  );
} else if (mode === "--write") {
  writeFileSync(DOCUMENT, document);
} else if (!existsSync(DOCUMENT) || readFileSync(DOCUMENT, "utf8") !== document) {
  fail("docs/LICENCES.md is stale: run `pnpm licences:write` and commit the file.");
}

function renderLines(listed: readonly InstalledPackage[]): string {
  return listed.map(({ name, version, licence }) => `  ${name} ${version}: ${licence}`).join("\n");
}

function fail(message: string): void {
  console.error(message);
  process.exitCode = 1;
}
