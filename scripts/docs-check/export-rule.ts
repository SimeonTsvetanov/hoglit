// The rule about code: whoever meets an exported name reads in its TSDoc what it is for.
import { isCopiedLibraryFile } from "../shared/copied-library.ts";
import { parseSource } from "../structure/repository.ts";
import { describePlace, type DocsRule } from "./documentation.ts";
import { listExports } from "./exports.ts";

/** The ending of files that break a rule of the structure check on purpose. Their first lines say which. */
const BROKEN_ON_PURPOSE = ".fixture.ts";

/**
 * Every exported name is explained where it is declared.
 *
 * @remarks
 * It looks at every source file, not only at the doors: each name behind a door is an export of the file that declares
 * it, so no re-export has to be followed. Whether the sentence says more than the name is for the reviewer.
 */
export const explainedExports: DocsRule = {
  name: "TSDoc on every export",
  find: ({ repository: { sources, texts } }) =>
    sources.flatMap(({ path }) => {
      if (path.endsWith(BROKEN_ON_PURPOSE) || isCopiedLibraryFile(path)) return [];
      const text = texts.get(path) ?? "";
      return listExports(parseSource(path, text))
        .filter(({ isExplained }) => isExplained === false)
        .map(({ name, index }) =>
          describePlace({
            path,
            text,
            index,
            problem:
              `exports ${name} without a sentence about it. Write /** What it is or does. */ above its declaration, or ` +
              "take the export away when no other file needs it.",
          }),
        );
    }),
};
