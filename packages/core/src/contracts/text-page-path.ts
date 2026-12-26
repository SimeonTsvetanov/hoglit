// Where the short text pages of the profile stand, beside the privacy page (privacy-path.ts).
import type { AppLanguage } from "./errors.ts";

/** A page that is only text: the terms of the profile, and how to delete it without the app. */
export type TextPage = "terms" | "delete-profile";

/**
 * Returns the address of such a page in a language, from the root of the app: `/terms/`, `/terms/bg/`.
 *
 * Permanent: Google Play wants the one about deleting, and readers get both in letters.
 */
export function textPagePath(page: TextPage, language: AppLanguage): `/${TextPage}/${string}` {
  return language === "en" ? `/${page}/` : `/${page}/${language}/`;
}
