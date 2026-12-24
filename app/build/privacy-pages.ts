// Puts the privacy page beside the app, in every language, at the permanent addresses of `privacyPath`. Its words and its
// markup come from scripts/public/privacy-page.ts.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { APP_LANGUAGES, type AppLanguage, privacyPath } from "@app/core/contracts";
import type { Plugin } from "vite";
import { APP } from "../../app.config.ts";
import { DATES_FILE, lastChange, parseDates } from "../../scripts/public/change-dates.ts";
import { renderPrivacyPage } from "../../scripts/public/privacy-page.ts";
import { addPagesBeside } from "./pages-beside.ts";

const ROOT = join(import.meta.dirname, "../..");

/** Adds the privacy page in every language. */
export function addPrivacyPages(): Plugin {
  const pages = APP_LANGUAGES.map(
    (language) => [privacyPath(language), () => renderPage(language)] as const,
  );
  return addPagesBeside("privacy-pages", new Map(pages));
}

function renderPage(language: AppLanguage): string {
  const dates = parseDates(readFileSync(join(ROOT, DATES_FILE), "utf8"));
  return renderPrivacyPage({
    facts: APP,
    language,
    changedOn: lastChange(dates, privacyPath(language)),
  });
}
