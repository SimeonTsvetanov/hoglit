// Finds a language whose texts come from the wrong file. All word files of a module have the same keys, so the compiler
// is content with `bg: () => import("./words/en.json")`, and only a Bulgarian reader would notice.
import { isDeepStrictEqual } from "node:util";
import type { AppLanguage, ModuleManifest } from "@app/core/contracts";

/** What {@link findLoaderProblems} compares. */
export interface LoaderCheck {
  readonly languages: readonly AppLanguage[];
  /** The modules, each with its folder seen from the root of the repository, written with `/`. */
  readonly modules: readonly { readonly folder: string; readonly manifest: ModuleManifest }[];
  /** Every word file there is: its path, written the same way, and its text. */
  readonly files: ReadonlyMap<string, string>;
}

/** Loads the texts of every module as the app does, and returns a sentence for each that are not those of its own file. */
export async function findLoaderProblems({
  languages,
  modules,
  files,
}: LoaderCheck): Promise<readonly string[]> {
  const pairs = modules.flatMap((module) => languages.map((language) => ({ ...module, language })));
  const problems = await Promise.all(
    pairs.map(async ({ folder, manifest, language }) => {
      const text = files.get(`${folder}/words/${language}.json`);
      const written: unknown = text === undefined ? undefined : JSON.parse(text);
      const loaded = (await manifest.words?.[language]())?.default;
      return isDeepStrictEqual(loaded, written) ? [] : [describeProblem(folder, language)];
    }),
  );
  return problems.flat();
}

const describeProblem = (folder: string, language: AppLanguage): string =>
  `${folder} does not show the texts of its words/${language}.json: write ` +
  `${language}: () => import("./words/${language}.json"), in its defineWords, and name that under words in module.ts.`;
