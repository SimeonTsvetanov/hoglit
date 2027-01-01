// The last look before a publication: does a page still show a fact that nobody has given? `pnpm verify` stays green with one,
// because work goes on while a fact is awaited; readers may never see it.
import { ExpectedFailure } from "../shared/expected-failure.ts";
import type { BuiltFile } from "./built-files.ts";
import { isPage } from "./content-types.ts";

/** What a page tells only to programs. A list there stands in square brackets too. */
const SCRIPT = /<script[^>]*>.*?<\/script>/gs;
/**
 * Anything with a letter in square brackets, in any alphabet: our pages use them for nothing but a fact that is still open.
 * A number alone, `[1]`, is a footnote of which the news speak.
 */
const OPEN_FACT = /\[[^\]<]*\p{L}[^\]<]*\]/gu;

/**
 * Refuses a build in which a page shows an open fact. Only pages are read: in a script such signs are code.
 *
 * @throws {@link ExpectedFailure} that names each such page and what it shows.
 */
export function refuseOpenFacts(files: readonly BuiltFile[]): void {
  const problems = files
    .filter(({ contentType }) => isPage(contentType))
    .flatMap(({ path, content }) => {
      const open = new Set(Buffer.from(content).toString().replaceAll(SCRIPT, "").match(OPEN_FACT));
      return open.size === 0 ? [] : [`${path} still shows ${[...open].join(" and ")}`];
    });
  if (problems.length === 0) return;
  throw new ExpectedFailure(
    `Nothing was published: ${problems.join("; ")}. Write the real facts into app.config.ts, run \`pnpm public:write\`, ` +
      "commit both, and publish again.",
  );
}
