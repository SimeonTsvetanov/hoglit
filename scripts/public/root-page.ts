// The page at the address without a language.
import { APP_LANGUAGES } from "@app/core/contracts";
import { DEFAULT_LANGUAGE, homePath, siteAddress } from "./addresses.ts";
import { renderBasics, type PageSources } from "./head.ts";
import { html, joinHtml } from "./html.ts";
import { renderLanguageLink } from "./languages.ts";

/**
 * Returns the page at `/`: it leads on to the page in the default language at once, on any server and without a script.
 * A reader whose browser does not follow finds the links.
 */
export function renderRootPage({
  facts,
  isPublic,
}: Pick<PageSources, "facts" | "isPublic">): string {
  const target = homePath(DEFAULT_LANGUAGE);
  const { markup } = html`<!doctype html>
    <html lang="${DEFAULT_LANGUAGE}" data-look="glass">
      <head>
        ${renderBasics(facts.name, isPublic)}
        <meta http-equiv="refresh" content="0; url=${target}" />
        <link rel="canonical" href="${siteAddress(facts, target)}" />
        <link rel="stylesheet" href="/site.css" />
      </head>
      <body>
        <main class="section">
          <h1>${facts.name}</h1>
          ${joinHtml(APP_LANGUAGES.map((language) => html`<p>${renderLanguageLink(language, homePath(language))}</p>`))}
        </main>
      </body>
    </html>`;
  return `${markup}\n`;
}
