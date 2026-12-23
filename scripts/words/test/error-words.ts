// Finds failures without words and words without a failure: without its sentence a failure would reach the reader as a
// bare code. Texts in, problems out; error-words.test.ts reads the word files of the repository.
//
// Failures are the only users of word files so far, so every other key is reported as unused. The task that adds the
// next user, such as a screen or the public words of a manifest, adds its keys to `keysByFile`.
import {
  type AppLanguage,
  type ErrorCode,
  errorWordKeys,
  type LayerName,
  type ModuleId,
} from "@app/core/contracts";
import { isObject } from "../../shared/json.ts";

/** The layers whose modules can own a failure code. */
type OwnerLayer = Exclude<LayerName, "edge">;

/**
 * Where each layer keeps the folders of its modules, each named like its module.
 *
 * @remarks
 * Book formats will live one level deeper, in `engines/formats/<format>/` (docs/PLAN.md §4). The first of them that owns
 * a failure code changes `moduleFolder`.
 */
export const MODULE_FOLDERS: Readonly<Record<OwnerLayer, string>> = {
  core: "packages/core/src",
  platform: "packages/platform/src",
  engine: "packages/engines/src",
  shell: "app/src/shell",
  feature: "app/src/features",
};

/** Everything {@link findWordProblems} compares. */
export interface WordCheck {
  /** The failure codes, each with the module that owns it. */
  readonly codes: Readonly<Partial<Record<ErrorCode, ModuleId<OwnerLayer>>>>;
  readonly languages: readonly AppLanguage[];
  /** Every word file there is: its path from the root of the repository, written with `/`, and its text. */
  readonly files: ReadonlyMap<string, string>;
}

/** Returns a sentence for each problem: the file to edit, what is wrong in it and what to do. */
export function findWordProblems({ codes, languages, files }: WordCheck): readonly string[] {
  const wanted = keysByFile(codes, languages);
  const paths = new Set([...wanted.keys(), ...files.keys()]);
  return [...paths].flatMap((path) => {
    // A missing file is one that lacks all its keys: writing them is the repair in both cases.
    const text = files.get(path) ?? "{}";
    const words = parseWords(text);
    if (words === undefined) {
      return [`${path} is not one flat JSON object: write it as { "key": "text" }.`];
    }
    const problems = [...findProblemsInFile(wanted.get(path) ?? [], words), ...findRepeats(text)];
    return problems.map((problem) => `${path}: ${problem}`);
  });
}

/** Returns the path of every word file the codes need, with the keys that belong in it. */
function keysByFile(
  codes: WordCheck["codes"],
  languages: WordCheck["languages"],
): ReadonlyMap<string, readonly string[]> {
  // because Object.entries forgets which keys the object has
  const rows = Object.entries(codes) as [ErrorCode, ModuleId<OwnerLayer>][];
  const wanted = new Map<string, readonly string[]>();
  for (const [code, owner] of rows) {
    const { sentence, nextStep } = errorWordKeys(code);
    for (const language of languages) {
      const path = `${moduleFolder(owner)}/words/${language}.json`;
      wanted.set(path, [...(wanted.get(path) ?? []), sentence, nextStep]);
    }
  }
  return wanted;
}

function moduleFolder(id: ModuleId<OwnerLayer>): string {
  const dot = id.indexOf(".");
  const layer = id.slice(0, dot) as OwnerLayer; // because a module id begins with its layer
  return `${MODULE_FOLDERS[layer]}/${id.slice(dot + 1)}`;
}

/** Returns the entries of a word file, or `undefined` when it does not hold one JSON object. */
function parseWords(text: string): ReadonlyMap<string, unknown> | undefined {
  try {
    const words: unknown = JSON.parse(text);
    return isObject(words) ? new Map(Object.entries(words)) : undefined;
  } catch {
    return undefined; // because the caller reports it, with the path of the file
  }
}

/** Reports each key that is written more than once. `JSON.parse` keeps the last text and says nothing. */
function findRepeats(text: string): readonly string[] {
  // Takes every quoted text whole, so that quotes and colons inside one cannot look like a key.
  const quoted = [...text.matchAll(/"((?:[^"\\]|\\.)*)"(\s*:)?/g)];
  const keys = quoted.flatMap(([, key = "", colon]) => (colon === undefined ? [] : [key]));
  const repeated = new Set(keys.filter((key, place) => keys.indexOf(key) !== place));
  return [...repeated].map((key) => `"${key}" is written twice: remove one.`);
}

/** Reports the keys a word file lacks, the keys nobody uses and the keys without a text. */
function findProblemsInFile(
  wanted: readonly string[],
  words: ReadonlyMap<string, unknown>,
): readonly string[] {
  const missing = wanted
    .filter((key) => !words.has(key))
    .map((key) => `"${key}" is missing: add it with its text, in a new file if there is none.`);
  const unused = [...words.keys()]
    .filter((key) => !wanted.includes(key))
    .map(
      (key) => `nobody uses "${key}" here: correct the key or the place of the file, or remove it.`,
    );
  const empty = [...words]
    .filter(([, text]) => typeof text !== "string" || text.trim() === "")
    .map(([key]) => `"${key}" has no text: write one in quotes.`);
  return [...missing, ...unused, ...empty];
}
