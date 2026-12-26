// The page that Google sends the reader back to. The proof stands in its address, so it loads one small script, which takes the
// proof out and opens the app. Nobody reads this page; without scripts there is a way on, and the app needs them anyway.
import { join } from "node:path";
import type { Plugin } from "vite";
import { APP } from "../../app.config.ts";
import { html } from "../../scripts/public/html.ts";
import { SIGNED_IN_PAGE, SIGNED_IN_SCRIPT } from "./addresses.ts";
import { addPagesBeside } from "./pages-beside.ts";
import { bundleSmallScript } from "./small-script.ts";

const SCRIPT = join(import.meta.dirname, "../src/signed-in.ts");

/** Adds the page and its script. No device keeps them: whoever comes from Google has a connection. */
export function addSignedInPage(): Plugin {
  return {
    ...addPagesBeside("signed-in-page", new Map([[SIGNED_IN_PAGE, renderPage]])),
    transformIndexHtml: (_page, { path }) =>
      path === SIGNED_IN_PAGE
        ? [{ tag: "script", attrs: { src: SIGNED_IN_SCRIPT }, injectTo: "head" }]
        : [],
    async generateBundle() {
      const source = await bundleSmallScript(SCRIPT);
      this.emitFile({ type: "asset", fileName: SIGNED_IN_SCRIPT.slice(1), source });
    },
  };
}

function renderPage(): string {
  const { markup } = html`<!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#fcbbb7" />
        <meta name="robots" content="noindex" />
        <title>${APP.name}</title>
        <link rel="icon" type="image/svg+xml" href="/icon.svg" />
      </head>
      <body>
        <noscript><a href="/">${APP.name}</a></noscript>
      </body>
    </html>`;
  return `${markup}\n`;
}
