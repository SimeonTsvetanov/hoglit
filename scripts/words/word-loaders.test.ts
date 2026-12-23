// The first test looks at the modules of this repository; the others show on a made-up one that a slip would be found.
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { APP_LANGUAGES, defineModule, defineWords, type WordFiles } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { loadBuiltModules } from "../generate/built-modules.ts";
import { CONFIG_FILE, parseConfig } from "../structure/config.ts";
import { findLoaderProblems } from "./test/word-loaders.ts";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const read = (path: string): string => readFileSync(join(ROOT, path), "utf8");
const listFiles = (pattern: string): readonly string[] =>
  globSync(pattern, { cwd: ROOT }).map((path) => path.replaceAll("\\", "/"));

describe("the modules of this repository", () => {
  it("show in each language the texts of the word file of that language", async () => {
    const paths = listFiles("{app,edge,packages/*}/src/**/*.ts");
    const { layers } = parseConfig(read(CONFIG_FILE));
    const modules = await loadBuiltModules({ root: ROOT, paths, layers });
    const wordFiles = listFiles("{app,packages/*}/src/**/words/*.json");
    expect(wordFiles).toContain("app/src/shell/words/words/bg.json");
    const files = new Map(wordFiles.map((path) => [path, read(path)]));
    expect(await findLoaderProblems({ languages: APP_LANGUAGES, modules, files })).toEqual([]);
  });
});

describe("findLoaderProblems", () => {
  const FOLDER = "packages/core/src/notes";
  const FILES = new Map([
    [`${FOLDER}/words/en.json`, '{ "title": "Notes" }'],
    [`${FOLDER}/words/bg.json`, '{ "title": "Бележки" }'],
  ]);
  const load = (title: string) => () => Promise.resolve({ default: { title } });

  /** Checks a made-up module that names these words. */
  const problemsWith = (words?: WordFiles, files = FILES): Promise<readonly string[]> => {
    const bare = { id: "core.notes", wave: 1, what: "Made up for a test", needs: [] } as const;
    const manifest = defineModule(words === undefined ? bare : { ...bare, words });
    const modules = [{ folder: FOLDER, manifest }];
    // Its own two languages, so that one more in the app changes nothing here.
    return findLoaderProblems({ languages: ["en", "bg"], modules, files });
  };
  const problem = (language: string): string =>
    `${FOLDER} does not show the texts of its words/${language}.json: write ` +
    `${language}: () => import("./words/${language}.json"), in its defineWords, and name that under words in module.ts.`;

  it("is content when each language has its own file", async () => {
    expect(await problemsWith(defineWords({ en: load("Notes"), bg: load("Бележки") }))).toEqual([]);
  });

  it("names the line to write when a language loads the file of another one", async () => {
    const words = defineWords({ en: load("Notes"), bg: load("Notes") });
    expect(await problemsWith(words)).toEqual([problem("bg")]);
  });

  it("finds word files that the manifest does not name", async () => {
    expect(await problemsWith()).toEqual([problem("en"), problem("bg")]);
  });

  it("asks nothing of a module without texts", async () => {
    expect(await problemsWith(undefined, new Map())).toEqual([]);
  });
});
