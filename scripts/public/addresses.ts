// Where each public page stands. The two languages have an address each (docs/PLAN.md §9.2).
import type { AppLanguage } from "@app/core/contracts";
import type { AppFacts, Mailbox, WebAddress } from "../../app.config.ts";

/** The language of a visitor who reads neither of ours, and of the address without a language. */
export const DEFAULT_LANGUAGE: AppLanguage = "en";

/** A path on the website, from its root. */
export type SitePath = `/${string}`;

/** Returns the path of the home page in a language, from the root of the website: `/en/`. */
export function homePath(language: AppLanguage): SitePath {
  return `/${language}/`;
}

/** Where the picture of a shared link stands. */
export const SHARE_PICTURE_PATH: SitePath = "/share.png";

/** Returns the full address of a path on the website. */
export function siteAddress({ domain }: AppFacts, path: SitePath): WebAddress {
  return `https://${domain}${path}`;
}

/** Returns one of our mail addresses. */
export function mailAddress({ domain }: AppFacts, mailbox: Mailbox): string {
  return `${mailbox}@${domain}`;
}
