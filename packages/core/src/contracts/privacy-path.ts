// Where the privacy page stands. The app links to it and the build writes it, and neither may import the other.
import type { AppLanguage } from "./errors.ts";

/**
 * Returns the address of the privacy page in a language, from the root of the app: `/privacy/`, `/privacy/bg/`.
 *
 * Permanent: listings in stores and letters to readers name it. English has the short one, because a visitor who reads
 * neither of our languages gets English everywhere else too.
 */
export function privacyPath(language: AppLanguage): `/privacy/${string}` {
  return language === "en" ? "/privacy/" : `/privacy/${language}/`;
}
