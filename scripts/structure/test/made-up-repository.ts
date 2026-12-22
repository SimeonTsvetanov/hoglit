// Made-up repositories for the tests of the structure check: the real settings and packages, and a few files
// that exist only in the test.
import { fileURLToPath } from "node:url";
import { readTexts } from "../files-on-disk.ts";
import { isSourcePath } from "../paths.ts";
import { checkStructure } from "../report.ts";
import { readRepository, type FileTexts, type Repository } from "../repository.ts";
import { RULES } from "../rules.ts";

const ROOT = fileURLToPath(new URL("../../..", import.meta.url));

/** The real structure.config.json, package.json files and documents. No source file. */
const SETTINGS: FileTexts = new Map([...readTexts(ROOT)].filter(([path]) => !isSourcePath(path)));

/**
 * Returns this repository with other source files.
 *
 * @param files - Path from the root → text. A settings file named here replaces the real one.
 */
export function makeRepository(files: Readonly<Record<string, string>>): Repository {
  return readRepository(new Map([...SETTINGS, ...Object.entries(files)]));
}

/** Returns the `FAIL` and `WARN` lines of the whole check for made-up source files. */
export function findProblems(files: Readonly<Record<string, string>>): readonly string[] {
  return checkStructure(makeRepository(files), RULES)
    .text.split("\n")
    .filter((line) => /^(FAIL|WARN) /.test(line));
}

/** Returns only the `FAIL` lines. A made-up file is imported by nothing, so it always earns a `WARN` as well. */
export function findFailures(files: Readonly<Record<string, string>>): readonly string[] {
  return findProblems(files).filter((line) => line.startsWith("FAIL"));
}
