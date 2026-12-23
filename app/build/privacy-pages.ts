// Puts the privacy page beside the app, in every language, at the permanent addresses of `privacyPath`. Its words and its
// markup come from scripts/public/privacy-page.ts. Vite then treats it like the page of the app: styles, fonts, security
// policy and service worker need nothing of their own here.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { APP_LANGUAGES, type AppLanguage, privacyPath } from "@app/core/contracts";
import type { Plugin } from "vite";
import { APP } from "../../app.config.ts";
import { DATES_FILE, lastChange, parseDates } from "../../scripts/public/change-dates.ts";
import { renderPrivacyPage } from "../../scripts/public/privacy-page.ts";

const ROOT = join(import.meta.dirname, "../..");
const APP_ROOT = join(import.meta.dirname, "..");

/** The file that each page would be. None of them exists on the disk: the plugin gives Vite their text. */
const LANGUAGE_OF_FILE: ReadonlyMap<string, AppLanguage> = new Map(
  APP_LANGUAGES.map((language) => [join(APP_ROOT, privacyPath(language), "index.html"), language]),
);

/** Adds the privacy page in every language, to the build and to the server that is used while developing. */
export function addPrivacyPages(): Plugin {
  return {
    name: "privacy-pages",
    config: () => ({
      build: {
        rolldownOptions: { input: [join(APP_ROOT, "index.html"), ...LANGUAGE_OF_FILE.keys()] },
      },
    }),
    resolveId: (id) => (LANGUAGE_OF_FILE.has(id) ? id : undefined),
    load: (id) => {
      const language = LANGUAGE_OF_FILE.get(id);
      return language === undefined ? undefined : renderPage(language);
    },
    configureServer: (server) => {
      // Without it the server would answer with the page of the app, as it does for every address it does not know.
      server.middlewares.use((request, response, next) => {
        const { url = "" } = request;
        const language = APP_LANGUAGES.find((one) => privacyPath(one) === url);
        if (language === undefined) {
          next();
          return;
        }
        server.transformIndexHtml(url, renderPage(language)).then((page) => {
          response.setHeader("Content-Type", "text/html").end(page);
        }, next);
      });
    },
  };
}

function renderPage(language: AppLanguage): string {
  const dates = parseDates(readFileSync(join(ROOT, DATES_FILE), "utf8"));
  return renderPrivacyPage({
    facts: APP,
    language,
    changedOn: lastChange(dates, privacyPath(language)),
  });
}
