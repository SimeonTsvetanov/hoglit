// The rule about sections: `docs/PLAN.md §7.3` and `docs/STACK.md, "Gotchas"` lead to a heading.
import { posix } from "node:path";
import {
  AFTER_DOCUMENT_NAME,
  findInProse,
  listPattern,
  proseOfToday,
  type Documentation,
  type DocsRule,
} from "./documentation.ts";

/** Short names of documents that docs/SPEC.md introduces at its head. */
const SHORT_NAMES: ReadonlyMap<string, string> = new Map([
  ["ARCH", "ARCHITECTURE"],
  ["CODE", "PLAN"],
]);

const NUMBER = /\d+(?:\.\d+)*/g;
/** `docs/PLAN.md` §3, §4 and §8 · PLAN (§2–§4) · docs/STACK.md, "CI" · also with a link in place of the name. */
const CITATION = new RegExp(
  `(?<![\\w-])(?<name>[\\w-]+)${AFTER_DOCUMENT_NAME}` +
    `(?:,?\\s+\\(?(?<numbers>${listPattern(`§${NUMBER.source}`)})|,\\s+"(?<title>[^"]+)")`,
  "g",
);

/**
 * Every section that is cited together with its document exists.
 *
 * @remarks
 * It knows the documents directly in `docs/`. A `§` without a document is not judged: it may mean this document or, in
 * the same words, a chapter of the forge.
 */
export const citedSections: DocsRule = {
  name: "cited sections exist",
  find: (documentation) => {
    const sections = listSections(documentation);
    return findInProse(proseOfToday(documentation), CITATION, ({ groups = {} }) => {
      const { name = "", numbers, title } = groups;
      const document = SHORT_NAMES.get(name) ?? name;
      const cited = numbers?.match(NUMBER) ?? [title?.replace(/\s+/g, " ") ?? ""];
      return cited
        .filter((section) => sections.get(document)?.has(section) === false)
        .map((section) => {
          const shown = numbers === undefined ? `"${section}"` : `§${section}`;
          return (
            `cites ${shown} of docs/${document}.md, which has no such heading. Cite the number or the title that ` +
            "stands there."
          );
        });
    });
  },
};

/** Returns the numbers and the titles of the headings of each document: `PLAN` → `7.3`, `The rule`, …. */
function listSections({ prose }: Documentation): ReadonlyMap<string, ReadonlySet<string>> {
  return new Map(
    [...prose]
      .filter(([path]) => /^docs\/[^/]+\.md$/.test(path))
      .map(([path, text]) => {
        const headings = text.matchAll(/^#+ (?:(\d[\d.]*?)\.? )?(.+)$/gm);
        return [
          posix.basename(path, ".md"),
          new Set([...headings].flatMap(([, number, title]) => [number ?? "", title ?? ""])),
        ];
      }),
  );
}
