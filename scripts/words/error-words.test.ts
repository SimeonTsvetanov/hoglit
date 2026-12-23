// The rules are shown on made-up word files; the first test applies them to the ones of this repository.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { APP_LANGUAGES, defineModule, ERROR_CODES } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { MODULES } from "../../app/src/modules.ts";
import { MODULE_FOLDERS } from "../shared/module-folders.ts";
import { findWordProblems } from "./test/error-words.ts";

const ROOT = new URL("../../", import.meta.url);

/** Reads every word file of every layer, also one that no code asks for. */
function readWordFiles(): ReadonlyMap<string, string> {
  const paths = Object.values(MODULE_FOLDERS)
    .filter((folder) => existsSync(new URL(folder, ROOT))) // a layer's folder comes with its first module
    .flatMap((folder) =>
      readdirSync(new URL(folder, ROOT), { recursive: true, encoding: "utf8" }).map(
        (path) => `${folder}/${path.replaceAll("\\", "/")}`,
      ),
    )
    .filter((path) => /\/words\/[^/]+\.json$/.test(path));
  return new Map(paths.map((path) => [path, readFileSync(new URL(path, ROOT), "utf8")]));
}

describe("the word files of this repository", () => {
  it("have the words of every failure and every public page, in every language, and nothing else", () => {
    const users = { codes: ERROR_CODES, manifests: MODULES };
    const files = readWordFiles();
    expect(findWordProblems({ ...users, languages: APP_LANGUAGES, files })).toEqual([]);
  });
});

describe("findWordProblems", () => {
  const PATH = "app/src/features/notes/words/en.json";
  const GOOD = { "error.STORAGE_FULL.sentence": "Full.", "error.STORAGE_FULL.nextStep": "Tidy." };

  /** Checks one code of a made-up owner, `feature.notes`, against the given word files. */
  const problemsIn = (files: Readonly<Record<string, string>>): readonly string[] =>
    findWordProblems({
      codes: { STORAGE_FULL: "feature.notes" },
      manifests: [],
      languages: ["en"],
      files: new Map(Object.entries(files)),
    });

  it("is content when every code has both texts in the folder of its owner", () => {
    expect(problemsIn({ [PATH]: JSON.stringify(GOOD) })).toEqual([]);
  });

  it("names the file to edit and both keys when a code has no words", () => {
    const missing = [
      `${PATH}: "error.STORAGE_FULL.sentence" is missing: add it with its text, in a new file if there is none.`,
      `${PATH}: "error.STORAGE_FULL.nextStep" is missing: add it with its text, in a new file if there is none.`,
    ];
    expect(problemsIn({})).toEqual(missing);
    expect(problemsIn({ [PATH]: "{}" })).toEqual(missing);
  });

  it.each([
    ["core.notes", "packages/core/src/notes/words/en.json"],
    ["platform.notes", "packages/platform/src/notes/words/en.json"],
    ["engine.notes", "packages/engines/src/notes/words/en.json"],
    ["shell.notes", "app/src/shell/notes/words/en.json"],
    ["feature.notes", "app/src/features/notes/words/en.json"],
  ] as const)("looks for the words of %s in %s", (owner, path) => {
    const codes = { STORAGE_FULL: owner };
    const files = new Map([[path, JSON.stringify(GOOD)]]);
    expect(findWordProblems({ codes, manifests: [], languages: ["en"], files })).toEqual([]);
  });

  it("asks for every language", () => {
    const problems = findWordProblems({
      codes: { STORAGE_FULL: "feature.notes" },
      manifests: [],
      languages: ["en", "bg"],
      files: new Map([[PATH, JSON.stringify(GOOD)]]),
    });
    expect(problems).toHaveLength(2);
    expect(problems.join()).toContain("app/src/features/notes/words/bg.json");
  });

  it("reports a key nobody uses, also in a module that owns no code", () => {
    const stray = JSON.stringify({ "error.STORAGE_FUL.sentence": "Full." });
    const problem =
      'nobody uses "error.STORAGE_FUL.sentence" here: correct the key or the place of the file, or remove it.';
    const other = "packages/core/src/text/words/en.json";
    expect(problemsIn({ [PATH]: JSON.stringify(GOOD), [other]: stray })).toEqual([
      `${other}: ${problem}`,
    ]);
  });

  describe("with the public words of a manifest", () => {
    const FEATURE = {
      wave: 1,
      what: "Made up for a test",
      needs: [],
      switchedOff: "never",
      emits: [],
      hears: {},
    } as const;
    const questions = [{ question: "public.where.question", answer: "public.where.answer" }];
    const notes = defineModule({
      ...FEATURE,
      id: "feature.notes",
      slots: {},
      publicWords: { sentence: "public.sentence", questions },
    });
    const silent = defineModule({ ...FEATURE, id: "engine.pages", publicWords: "none" });
    const publicProblems = (words: Readonly<Record<string, string>>): readonly string[] =>
      findWordProblems({
        codes: { STORAGE_FULL: "feature.notes" },
        manifests: [notes, silent],
        languages: ["en"],
        files: new Map([[PATH, JSON.stringify({ ...GOOD, ...words })]]),
      });

    it("asks for the sentence, each question and each answer, beside the words of failures", () => {
      const sentence = { "public.sentence": "Notes." };
      const missing = (key: string): string =>
        `${PATH}: "${key}" is missing: add it with its text, in a new file if there is none.`;
      expect(publicProblems(sentence)).toEqual([
        missing("public.where.question"),
        missing("public.where.answer"),
      ]);
      const answered = { "public.where.question": "Where?", "public.where.answer": "Here." };
      expect(publicProblems({ ...sentence, ...answered })).toEqual([]);
    });
  });

  it.each(["", "  ", 3, null, { one: "a", other: "b" }])("does not take %j for a text", (text) => {
    const words = { ...GOOD, "error.STORAGE_FULL.nextStep": text };
    expect(problemsIn({ [PATH]: JSON.stringify(words) })).toEqual([
      `${PATH}: "error.STORAGE_FULL.nextStep" has no text: write one in quotes.`,
    ]);
  });

  it("reports a key that is written twice, because JSON keeps only the last text", () => {
    const twice = `{ "error.STORAGE_FULL.sentence": "", ${JSON.stringify(GOOD).slice(1)}`;
    expect(problemsIn({ [PATH]: twice })).toEqual([
      `${PATH}: "error.STORAGE_FULL.sentence" is written twice: remove one.`,
    ]);
  });

  it("does not take a text for a key, whatever quotes and colons it holds", () => {
    const words = {
      "error.STORAGE_FULL.sentence": 'The device said "full": "full": no space.',
      "error.STORAGE_FULL.nextStep": ":",
    };
    expect(problemsIn({ [PATH]: JSON.stringify(words) })).toEqual([]);
  });

  it.each(["", "{", "[]", "null", '"text"'])("does not take %j for a word file", (text) => {
    expect(problemsIn({ [PATH]: text })).toEqual([
      `${PATH} is not one flat JSON object: write it as { "key": "text" }.`,
    ]);
  });
});
