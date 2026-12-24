// Pages without the script of the app beside the page of the app. Vite treats each like that one: styles, fonts, security policy and
// service worker need nothing of their own here. None of them exists on the disk: a plugin gives Vite their text.
import { join } from "node:path";
import type { Plugin } from "vite";

const APP_ROOT = join(import.meta.dirname, "..");

/**
 * Adds pages, to the build and to the server that is used while developing.
 *
 * @param name - The name of the plugin.
 * @param pages - Address, such as `/privacy/` with its last slash, or that of a file, "/404.html" → what writes the page. It is called again each time, so
 * that a changed text is seen while developing.
 */
export function addPagesBeside(name: string, pages: ReadonlyMap<string, () => string>): Plugin {
  const writers = new Map(
    [...pages].map(([address, write]) => [
      join(APP_ROOT, address.endsWith("/") ? `${address}index.html` : address),
      write,
    ]),
  );
  return {
    name,
    config: () => ({
      // Vite joins the lists of all plugins, and a page that is named twice is built once.
      build: { rolldownOptions: { input: [join(APP_ROOT, "index.html"), ...writers.keys()] } },
    }),
    resolveId: (id) => (writers.has(id) ? id : undefined),
    load: (id) => writers.get(id)?.(),
    configureServer: (server) => {
      // Without it the server would answer with the page of the app, as it does for every address it does not know.
      server.middlewares.use((request, response, next) => {
        const { url = "" } = request;
        const write = pages.get(url);
        if (write === undefined) {
          next();
          return;
        }
        server.transformIndexHtml(url, write()).then((page) => {
          response.setHeader("Content-Type", "text/html").end(page);
        }, next);
      });
    },
  };
}
