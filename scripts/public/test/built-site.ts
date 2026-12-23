// The finished website for tests, and ways to look into a page of it.
import { APP, type AppFacts } from "../../../app.config.ts";
import type { ChangeDates } from "../change-dates.ts";
import { PAGE_PATHS, renderSite, type Files } from "../surfaces.ts";

/** A different day of March 2027 for each page, so that a mix-up shows. */
export const DATES: ChangeDates = Object.fromEntries(
  PAGE_PATHS.map((path, index) => [
    path,
    { changedOn: `2027-03-${String(index + 1).padStart(2, "0")}`, fingerprint: "" },
  ]),
);

/** Returns the website as it is built for the public, unless told otherwise. */
export function buildSite({
  facts = APP,
  isPublic = true,
}: { readonly facts?: AppFacts; readonly isPublic?: boolean } = {}): Files {
  return renderSite({ facts, dates: DATES, isPublic });
}

/**
 * Returns a text as a browser shows it: every run of spaces and line breaks is one space. A no-break space counts as
 * one too, so that a test compares words and not the kind of space between them. Use it on both sides of a comparison.
 */
export function asShown(text: string): string {
  return text.replaceAll(/\s+/g, " ");
}

/** Returns a file of the website, with its spaces as in {@link asShown}. */
export function readFile(site: Files, path: string): string {
  const text = site.get(path);
  if (text === undefined) throw new Error(`The website has no ${path}`);
  return asShown(text);
}

/** Returns every value of an attribute in a page, as a browser understands it. */
export function valuesOf(attribute: string, page: string): readonly string[] {
  return [...page.matchAll(new RegExp(`\\b${attribute}="([^"]*)"`, "g"))].map((match) =>
    unescapeText(match[1] ?? ""),
  );
}

/** Returns what a visitor reads. */
export function textOf(page: string): string {
  return unescapeText(asShown(page.replaceAll(/<[^>]*>/g, " ")));
}

/** Returns the data for machines in a page, as text. */
export function structuredDataOf(page: string): string {
  return /<script type="application\/ld\+json">(.*?)<\/script>/s.exec(page)?.[1] ?? "";
}

/** The reverse of `escapeText`. The `&` comes last: before it, the text `&lt;` would turn into `<`. */
function unescapeText(markup: string): string {
  return markup
    .replaceAll("&#39;", "'")
    .replaceAll("&quot;", '"')
    .replaceAll("&gt;", ">")
    .replaceAll("&lt;", "<")
    .replaceAll("&amp;", "&");
}
