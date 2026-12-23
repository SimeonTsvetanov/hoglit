// Made-up repositories for the tests of the structure check: the real settings and packages, and a few files
// that exist only in the test.
import { posix } from "node:path";
import { fileURLToPath } from "node:url";
import { parseObject } from "../../shared/json.ts";
import { CONFIG_FILE } from "../config.ts";
import { readTexts } from "../files-on-disk.ts";
import { isSourcePath } from "../paths.ts";
import { checkStructure } from "../report.ts";
import { readRepository, type FileTexts, type Repository } from "../repository.ts";
import { RULES } from "../rules.ts";

const ROOT = fileURLToPath(new URL("../../..", import.meta.url));

/** The real settings, package.json files and documents. No source file, so nothing there can wait for a task. */
const SETTINGS: FileTexts = new Map(
  [...readTexts(ROOT)]
    .filter(([path]) => !isSourcePath(path))
    .map(([path, text]) => [
      path,
      path === CONFIG_FILE ? replaceKeys(text, { awaited: [] }) : text,
    ]),
);

/** Returns the settings of the made-up repository with some of their keys changed, as the text of the file. */
export function changeSettings(change: object): string {
  return replaceKeys(SETTINGS.get(CONFIG_FILE) ?? "", change);
}

/**
 * Returns the two files every module has: its manifest and its door.
 *
 * @example
 * makeModule("app/src/features/notes", "feature.notes", ["engine.marks"]);
 */
export function makeModule(
  folder: string,
  id: string,
  needs: readonly string[] = [],
): Readonly<Record<string, string>> {
  return {
    [posix.join(folder, "module.ts")]:
      `export const manifest = defineModule({ id: "${id}", needs: ${JSON.stringify(needs)} });`,
    [posix.join(folder, "index.ts")]: 'export { manifest } from "./module.ts";',
  };
}

/**
 * Returns this repository with other source files.
 *
 * @param files - Path from the root → text. A settings file named here replaces the real one.
 */
export function makeRepository(files: Readonly<Record<string, string>>): Repository {
  return readRepository(new Map([...SETTINGS, ...Object.entries(files)]));
}

/** Returns the `FAIL` lines of the whole check for made-up source files. */
export function findFailures(files: Readonly<Record<string, string>>): readonly string[] {
  return checkStructure(makeRepository(files), RULES)
    .text.split("\n")
    .filter((line) => line.startsWith("FAIL"));
}

/** The same without dead files, because nothing imports a file made up for one import. */
export function findFailuresExceptDeadFiles(
  files: Readonly<Record<string, string>>,
): readonly string[] {
  return findFailures(files).filter((line) => !line.startsWith("FAIL  dead files"));
}

/** Returns the names of the rules that made-up source files break, without dead files. */
export function findBrokenRules(files: Readonly<Record<string, string>>): readonly string[] {
  return findFailuresExceptDeadFiles(files).map((line) =>
    line.replace(/^FAIL {2}(.*?) — .*/, "$1"),
  );
}

function replaceKeys(settings: string, change: object): string {
  const source = { name: CONFIG_FILE, nextStep: "repair the real one" };
  return JSON.stringify({ ...parseObject(settings, source), ...change });
}
