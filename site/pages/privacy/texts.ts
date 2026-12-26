// What the privacy page has to say in every language. The texts are beside this file, one file for each language.
import type { Section } from "../home/texts.ts";

/**
 * The parts of the page, in the order the page shows them. `loading` and `writing` stand under `reachesUs`, and what follows
 * `profile` up to `deletingProfile` stands under that one.
 */
export type PrivacySectionId =
  | "kept"
  | "deleting"
  | "reachesUs"
  | "loading"
  | "writing"
  | "profile"
  | "serverKeeps"
  | "bookList"
  | "google"
  | "deletingProfile"
  | "reason"
  | "others"
  | "rights"
  | "age"
  | "owner"
  | "changes";

/**
 * All texts of the privacy page in one language; a language that lacks one does not compile.
 *
 * @remarks
 * Every sentence is true for the app as it is today, not as it will be. Whoever makes the app keep, send or show
 * something new changes these texts in the same commit (docs/STACK.md, "The privacy page").
 *
 * A fact stands in braces, as on the home page: `{name}`, `{minimumAge}`, `{ownerName}`, `{mailProvider}`,
 * `{privacyMail}`, `{appHost}`. A mail address and an address that ends with a slash become links by themselves.
 */
export interface PrivacyTexts {
  readonly title: string;
  readonly description: string;
  /** The link to the app. */
  readonly back: string;
  /** The words before the date of the last change. */
  readonly changedOn: string;
  readonly inShort: string;
  /** Kind of record → what it is for the reader. `app/test/stored-kinds.test.ts` asks for each kind the app can write. */
  readonly keptRecords: Readonly<Record<string, string>>;
  /** The files of the books and their covers. They are no records either, so no check asks for this one. */
  readonly keptBookFiles: string;
  /** The files that the service worker keeps. They are no record, so no check asks for this one. */
  readonly keptFiles: string;
  /** What our server keeps of somebody who has signed in: what, why, on which reason in law and until when. */
  readonly serverKeeps: readonly string[];
  readonly sections: Readonly<Record<PrivacySectionId, Section>>;
}
