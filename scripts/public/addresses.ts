// Where each public page stands. The two languages have an address each (docs/PLAN.md §9.2).
import type { AppLanguage } from "@app/core/contracts";
import type { AppFacts, Mailbox, WebAddress } from "../../app.config.ts";

/** The language of a visitor who reads neither of ours, and of the address without a language. */
export const DEFAULT_LANGUAGE: AppLanguage = "en";

/** A path on the website, from its root. */
export type SitePath = `/${string}`;

/** The pages of the website below the home page, by the last part of their path. */
export type SubPage = "compare" | "formats" | "help" | "whats-new";

/** Returns the path of the home page in a language: `/` for the language of everybody, `/bg/` for the other. */
export function homePath(language: AppLanguage): SitePath {
  return language === DEFAULT_LANGUAGE ? "/" : `/${language}/`;
}

/** Returns the path of a page below it: `/bg/help/`. */
export function subPath(page: SubPage, language: AppLanguage): SitePath {
  return `${homePath(language)}${page}/`;
}

/** Returns the picture that a chat shows with a link: the ship, the name and the two lines of the home page. */
export function sharePath(language: AppLanguage): SitePath {
  return `/share-${language}.png`;
}

/** Returns the full address of a path on the website. */
export function siteAddress({ domain }: AppFacts, path: SitePath): WebAddress {
  return `https://${domain}${path}`;
}

/** Returns one of our mail addresses. */
export function mailAddress({ domain }: AppFacts, mailbox: Mailbox): string {
  return `${mailbox}@${domain}`;
}
