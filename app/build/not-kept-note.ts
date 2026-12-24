// The not-kept note: the page that stands in for another one which is kept only when it is first used (later-parts.ts). A
// reader without a connection asks for that one, and it is not on the device yet. The service worker then gives the note, at
// the address of the other page, so its link asks for that one again.
import type { Plugin } from "vite";
import { APP } from "../../app.config.ts";
import { html } from "../../scripts/public/html.ts";
import { NOT_KEPT_NOTE } from "./addresses.ts";
import { writeFailure } from "./failure-words.ts";
import { addPagesBeside } from "./pages-beside.ts";

/** Adds the note. It has the look of the privacy page, the only page so far that it stands in for. */
export function addNotKeptNote(): Plugin {
  return addPagesBeside("not-kept-note", new Map([[NOT_KEPT_NOTE, renderNote]]));
}

function renderNote(): string {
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
        <header class="ways"><a href="/">${APP.name}</a></header>
        <main>${writeFailure("PAGE_NOT_KEPT")}</main>
      </body>
    </html>`;
  return `${markup}\n`;
}
