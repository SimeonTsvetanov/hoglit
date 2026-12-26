// Puts the privacy page, the terms of the profile and the page about deleting it beside the app, in every language, at their
// permanent addresses. Their words and their markup come from scripts/public/privacy-page.ts and text-pages.ts.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { APP_LANGUAGES, privacyPath, textPagePath } from "@app/core/contracts";
import type { Plugin } from "vite";
import { APP } from "../../app.config.ts";
import { DATES_FILE, lastChange, parseDates } from "../../scripts/public/change-dates.ts";
import { renderPrivacyPage } from "../../scripts/public/privacy-page.ts";
import { renderTextPage, TEXT_PAGE_IDS } from "../../scripts/public/text-pages.ts";
import { addPagesBeside } from "./pages-beside.ts";

const ROOT = join(import.meta.dirname, "../..");

/** Adds the pages in every language. */
export function addPrivacyPages(): Plugin {
  const pages = APP_LANGUAGES.flatMap((language) => [
    page(privacyPath(language), (changedOn) =>
      renderPrivacyPage({ facts: APP, language, changedOn }),
    ),
    ...TEXT_PAGE_IDS.map((id) =>
      page(textPagePath(id, language), (changedOn) =>
        renderTextPage({ page: id, facts: APP, language, changedOn }),
      ),
    ),
  ]);
  return addPagesBeside("privacy-pages", new Map(pages));
}

/** Returns a page by its address. The day of its last change is read each time it is written. */
function page(
  address: string,
  render: (changedOn: string) => string,
): readonly [string, () => string] {
  return [
    address,
    () => render(lastChange(parseDates(readFileSync(join(ROOT, DATES_FILE), "utf8")), address)),
  ];
}
