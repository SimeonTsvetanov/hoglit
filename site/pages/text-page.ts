// What a page has to say that is only headings and paragraphs, in every language.
import type { Section } from "./home/texts.ts";

/** All texts of such a page in one language. A fact stands in braces, as on the privacy page. */
export interface TextPageTexts {
  readonly title: string;
  readonly description: string;
  /** The link to the app. */
  readonly back: string;
  /** The words before the date of the last change. */
  readonly changedOn: string;
  readonly inShort: string;
  /** A link that leads to where the reader can do what the page is about. */
  readonly action?: { readonly text: string; readonly href: `/#${string}` };
  readonly sections: readonly Section[];
}
