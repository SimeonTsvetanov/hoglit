// The texts of the store listing, one folder for each language, made of the same sentences as the website.
import type { AppFacts } from "../../app.config.ts";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import { renderBullets } from "../shared/markdown.ts";
import { mailAddress } from "./addresses.ts";
import type { FilledTexts } from "./texts.ts";

/** The folder of the store texts. Every `.txt` file in it is written by `pnpm public:write`. */
export const STORE_FOLDER = "store";

/** One text of the listing. */
interface StoreText {
  readonly path: string;
  /** The most characters Google Play takes. */
  readonly limit: number;
  readonly text: string;
}

/**
 * Returns the store texts of a language, path → text.
 *
 * @throws {@link ExpectedFailure} when one is longer than the store takes.
 */
export function renderStoreTexts(
  facts: AppFacts,
  texts: FilledTexts,
): readonly (readonly [path: string, text: string])[] {
  const folder = `${STORE_FOLDER}/${texts.language}`;
  // The limits: Play Console Help, read 2026-12-22 (docs/PLAN.md §9.1).
  const listing: readonly StoreText[] = [
    { path: `${folder}/title.txt`, limit: 30, text: texts.title },
    { path: `${folder}/short-description.txt`, limit: 80, text: texts.description },
    { path: `${folder}/full-description.txt`, limit: 4000, text: describeFully(facts, texts) },
  ];
  listing.forEach(refuseTooLong);
  return listing.map(({ path, text }) => [path, `${text}\n`]);
}

/** Counted as JavaScript counts, never less than a person would: a text that passes here also passes in the store. */
function refuseTooLong({ path, limit, text }: StoreText): void {
  if (text.length <= limit) return;
  throw new ExpectedFailure(
    `${path} would have ${String(text.length)} characters, and Google Play takes at most ${String(limit)}: shorten its ` +
      "texts in app.config.ts or site/pages/home/.",
  );
}

/** The store shows plain text, so headings are lines of their own and lists begin with a dash. */
function describeFully(facts: AppFacts, texts: FilledTexts): string {
  const { description, status, sections, plans, proLines, contacts } = texts;
  return [
    ...(status === undefined ? [description] : [description, status]),
    ...Object.values(sections).map(({ heading, paragraphs }) =>
      [heading, ...paragraphs].join("\n"),
    ),
    `${plans.freeHeading}\n${renderBullets(plans.free)}`,
    `${plans.proHeading}\n${renderBullets(proLines)}`,
    plans.note,
    ...(facts.mailboxes.includes("support")
      ? [`${contacts.support}: ${mailAddress(facts, "support")}`]
      : []),
  ].join("\n\n");
}
