// Finds failures and public words without a text, and texts that nobody uses: without its sentence a failure would
// reach the reader as a bare code. Texts in, problems out; error-words.test.ts reads the word files of the repository.
//
// Three kinds of users have words. The keys of failures are put together from the code, and a manifest names those of the
// public pages, which nothing but this check would miss: `keysByFile` lists both. The keys of a screen stand written out, in
// quotes, in the source of its own module, `say("shelf.title")`; a missing one does not compile, so only unused ones are
// left to find.
import {
  type AppLanguage,
  type ErrorCode,
  errorWordKeys,
  type LayerName,
  type ModuleId,
  type ModuleManifest,
} from "@app/core/contracts";
import { isObject } from "../../shared/json.ts";
import { moduleFolder } from "../../shared/module-folders.ts";

/** The layers whose modules can own a failure code. */
type OwnerLayer = Exclude<LayerName, "edge">;

/** Everything {@link findWordProblems} compares. */
export interface WordCheck {
  /** The failure codes, each with the module that owns it. */
  readonly codes: Readonly<Partial<Record<ErrorCode, ModuleId<OwnerLayer>>>>;
  /** The values that the words of a code have to name in braces, such as `{format}`. Without it, none has any. */
  readonly values?: Readonly<Partial<Record<ErrorCode, readonly string[]>>>;
  /** The modules of the app. A manifest with `publicWords` names keys that its module has to hold. */
  readonly manifests: readonly ModuleManifest[];
  readonly languages: readonly AppLanguage[];
  /** Every word file there is: its path from the root of the repository, written with `/`, and its text. */
  readonly files: ReadonlyMap<string, string>;
  /** Every source file that ships, by its path, written the same way, and its text: here a key is used. */
  readonly sources: ReadonlyMap<string, string>;
}

/** Returns a sentence for each problem: the file to edit, what is wrong in it and what to do. */
export function findWordProblems({
  files,
  sources,
  values = {},
  ...users
}: WordCheck): readonly string[] {
  const wanted = keysByFile(users);
  const paths = new Set([...wanted.keys(), ...files.keys()]);
  return [...paths].flatMap((path) => {
    // A missing file is one that lacks all its keys: writing them is the repair in both cases.
    const text = files.get(path) ?? "{}";
    const words = parseWords(text);
    if (words === undefined) {
      return [`${path} is not one flat JSON object: write it as { "key": "text" }.`];
    }
    const code = joinSourcesOfModule(path, sources);
    const problems = [
      ...findProblemsInFile({ wanted: wanted.get(path) ?? [], words, code }),
      ...findRepeats(text),
      ...findWrongBraces(words, values),
    ];
    return problems.map((problem) => `${path}: ${problem}`);
  });
}

/** Returns the path of every word file that someone needs, with the keys that belong in it. */
function keysByFile({
  codes,
  manifests,
  languages,
}: Omit<WordCheck, "files" | "sources">): ReadonlyMap<string, readonly string[]> {
  const wanted = new Map<string, readonly string[]>();
  for (const { owner, keys } of [...listFailureWords(codes), ...listPublicWords(manifests)]) {
    for (const language of languages) {
      const path = `${moduleFolder(owner)}/words/${language}.json`;
      wanted.set(path, [...(wanted.get(path) ?? []), ...keys]);
    }
  }
  return wanted;
}

/** Keys that belong in the word files of one module. */
interface OwnedKeys {
  readonly owner: ModuleId;
  readonly keys: readonly string[];
}

function listFailureWords(codes: WordCheck["codes"]): readonly OwnedKeys[] {
  // because Object.entries forgets which keys the object has
  const rows = Object.entries(codes) as [ErrorCode, ModuleId<OwnerLayer>][];
  return rows.map(([code, owner]) => {
    const { sentence, nextStep } = errorWordKeys(code);
    return { owner, keys: [sentence, nextStep] };
  });
}

function listPublicWords(manifests: readonly ModuleManifest[]): readonly OwnedKeys[] {
  return manifests.flatMap((manifest) => {
    if (!("publicWords" in manifest) || manifest.publicWords === "none") return [];
    const { sentence, questions } = manifest.publicWords;
    const asked = questions.flatMap(({ question, answer }) => [question, answer]);
    // A feature alone can have rows in the menu.
    const rows = "menu" in manifest ? [manifest.menu].flat().map(({ label }) => label) : [];
    return [{ owner: manifest.id, keys: [sentence, ...asked, ...rows] }];
  });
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

/**
 * Compares the braces in the words of each failure with the values of its code. One without a value would stand on the
 * screen as it is, and a value without its braces is one that the reader never hears.
 */
function findWrongBraces(
  words: ReadonlyMap<string, unknown>,
  values: NonNullable<WordCheck["values"]>,
): readonly string[] {
  // because the keys of a word file are any text, and most of them belong to no failure
  const valuesOf: ReadonlyMap<string, readonly string[]> = new Map(Object.entries(values));
  const codes = new Set(
    [...words.keys()].flatMap((key) => /^error\.(.+)\.\w+$/.exec(key)?.[1] ?? []),
  );
  return [...codes].flatMap((code) => {
    const texts = ["sentence", "nextStep"].map((part) => words.get(`error.${code}.${part}`));
    const inBraces = [...texts.join("\n").matchAll(/\{(\w*)\}/g)].map(([, name = ""]) => name);
    const named = valuesOf.get(code) ?? [];
    return [
      ...named
        .filter((name) => !inBraces.includes(name))
        .map(
          (name) => `the words of ${code} do not say its value: write {${name}} where it belongs.`,
        ),
      ...[...new Set(inBraces)]
        .filter((name) => !named.includes(name))
        .map(
          (name) =>
            `${code} has no value for {${name}}: correct it, or name it in VALUES_IN_WORDS.`,
        ),
    ];
  });
}

/** One word file beside those who use it. */
interface WordFileInUse {
  /** The keys that failures and public words need here. */
  readonly wanted: readonly string[];
  readonly words: ReadonlyMap<string, unknown>;
  /** The source of the module. */
  readonly code: string;
}

/** Tells whether a source names a key: whole, or without its form when the text is one of a number, `"minutes"`. */
function isNamedIn(code: string, key: string): boolean {
  const names = [key, key.replace(/\.(one|other)$/, "")];
  return names.some((name) => code.includes(`"${name}"`));
}

/** Reports the keys a word file lacks, the keys nobody uses and the keys without a text. */
function findProblemsInFile({ wanted, words, code }: WordFileInUse): readonly string[] {
  const missing = wanted
    .filter((key) => !words.has(key))
    .map((key) => `"${key}" is missing: add it with its text, in a new file if there is none.`);
  const unused = [...words.keys()]
    .filter((key) => !wanted.includes(key) && !isNamedIn(code, key))
    .map(
      (key) => `nobody uses "${key}" here: correct the key or the place of the file, or remove it.`,
    );
  const empty = [...words]
    .filter(([, text]) => typeof text !== "string" || text.trim() === "")
    .map(([key]) => `"${key}" has no text: write one in quotes.`);
  return [...missing, ...unused, ...empty];
}

/**
 * Joins the source files of the module that a word file belongs to. Not those of other modules: a module says only its own
 * words, so a key that stands only elsewhere is in the wrong file.
 */
function joinSourcesOfModule(path: string, sources: WordCheck["sources"]): string {
  const folder = path.slice(0, path.lastIndexOf("words/"));
  return [...sources]
    .filter(([source]) => source.startsWith(folder))
    .map(([, text]) => text)
    .join("\n");
}
