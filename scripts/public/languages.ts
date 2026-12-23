// What a page has to know about each language besides its texts.
import type { AppLanguage } from "@app/core/contracts";
import type { SitePath } from "./addresses.ts";
import { html, type Html } from "./html.ts";

/**
 * How each language is called by the people who speak it, and the language with its region, which decides how a date is
 * written and is told to a chat that shows a preview.
 */
export const LANGUAGES: Readonly<
  Record<AppLanguage, { readonly ownName: string; readonly locale: string }>
> = {
  en: { ownName: "English", locale: "en-GB" },
  bg: { ownName: "Български", locale: "bg-BG" },
};

/** Returns the link to a page in another language, named in that language. */
export function renderLanguageLink(language: AppLanguage, path: SitePath): Html {
  const { ownName } = LANGUAGES[language];
  return html`<a class="language" href="${path}" hreflang="${language}" lang="${language}"
    >${ownName}</a
  >`;
}

/** Writes a day, `2026-12-23`, as the readers of a language say it: "23 December 2026". */
export function sayDate(day: string, language: AppLanguage): string {
  const { locale } = LANGUAGES[language];
  return new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(day),
  );
}
