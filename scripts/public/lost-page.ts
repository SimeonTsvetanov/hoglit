// The page for an address that does not exist. Nobody knows which language its visitor reads, so it speaks all of them.
import { APP_LANGUAGES } from "@app/core/contracts";
import type { AppFacts } from "../../app.config.ts";
import { homePath } from "./addresses.ts";
import { renderBasics } from "./head.ts";
import { html, joinHtml } from "./html.ts";
import { LANGUAGES } from "./languages.ts";

const WORDS = {
  en: { lost: "This page sailed away.", back: "Back to the ship" },
  bg: { lost: "Тази страница отплава.", back: "Обратно на кораба" },
} as const;

/** Returns it. No search engine lists it. */
export function renderLostPage(facts: AppFacts): string {
  const { markup } = html`<!doctype html>
    <html lang="en" data-look="glass">
      <head>
        ${renderBasics(facts.name, false)}
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="stylesheet" href="/site.css" />
      </head>
      <body class="page page--lost">
        <main class="lost">
          <img src="/hedgehog-boat.svg" width="434" height="382" alt="" />
          ${joinHtml(
            APP_LANGUAGES.map(
              (language) =>
                html`<div lang="${language}">
                  <p class="lead">${WORDS[language].lost}</p>
                  <a class="button" href="${homePath(language)}" hreflang="${language}"
                    >${WORDS[language].back} (${LANGUAGES[language].ownName})</a
                  >
                </div>`,
            ),
          )}
        </main>
      </body>
    </html>`;
  return `${markup}\n`;
}
