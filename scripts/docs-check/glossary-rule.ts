// The rule about words: what a module or an event is called is explained in the glossary.
import { describeFile } from "../structure/rule.ts";
import type { DocsRule } from "./documentation.ts";

const GLOSSARY = "docs/GLOSSARY.md";

/** The glossary has the id of every module that is built, and every event that its manifest names. */
export const glossaryWords: DocsRule = {
  name: "names in the glossary",
  find: ({ repository: { modules }, prose }) => {
    const glossary = prose.get(GLOSSARY) ?? "";
    return modules.flatMap(({ folder, id, events }) =>
      [id, ...events]
        .filter((name) => !glossary.includes(`\`${name}\``))
        .map((name) =>
          describeFile(
            `${folder}/module.ts`,
            `names ${name}, which ${GLOSSARY} does not explain. Add its line there, in the words of the reader, or ` +
              "use the name it has there.",
          ),
        ),
    );
  },
};
