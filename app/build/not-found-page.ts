// The page for an address that we do not have: a link with a slip in it, or one from an old version. It speaks every language,
// because a file cannot know which one the reader wants, and leads to the app.
import type { AppLanguage } from "@app/core/contracts";
import type { Plugin } from "vite";
import { APP } from "../../app.config.ts";
import { html, joinHtml } from "../../scripts/public/html.ts";
import { NOT_FOUND_PAGE } from "./addresses.ts";
import { addPagesBeside } from "./pages-beside.ts";

const TEXTS: Readonly<Record<AppLanguage, Readonly<Record<"title" | "text" | "open", string>>>> = {
  en: {
    title: "This page is not here",
    text: "The address may have a slip in it, or the page has moved. Your books are safe on your device.",
    open: `Open ${APP.name}`,
  },
  bg: {
    title: "Тази страница я няма",
    text: "Може би в адреса има грешка или страницата е преместена. Книгите ти са си на устройството.",
    open: `Отвори ${APP.name}`,
  },
};

/** Adds the page. The server sends it with the status 404: `not_found_handling` in scripts/publish/cloudflare.ts. */
export function addNotFoundPage(): Plugin {
  return addPagesBeside("not-found-page", new Map([[NOT_FOUND_PAGE, renderPage]]));
}

function renderPage(): string {
  const { en, bg } = TEXTS;
  const { markup } = html`<!doctype html>
    <html lang="en" data-look="glass">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#fcbbb7" />
        <meta name="robots" content="noindex" />
        <title>${APP.name}</title>
        <link rel="icon" type="image/svg+xml" href="/icon.svg" />
        <link rel="stylesheet" href="/build/privacy-page.css" />
      </head>
      <body>
        <main class="one-thing">
          <img src="/icon.svg" alt="" />
          ${joinHtml([
            html`<section lang="en">
              <h1>${en.title}</h1>
              <p>${en.text}</p>
              <a class="open-app" href="/">${en.open}</a>
            </section>`,
            html`<section lang="bg">
              <h2>${bg.title}</h2>
              <p>${bg.text}</p>
              <a class="back" href="/">${bg.open}</a>
            </section>`,
          ])}
        </main>
      </body>
    </html>`;
  return `${markup}\n`;
}
