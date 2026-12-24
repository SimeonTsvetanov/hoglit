// Puts app/src/load-again.ts into the page, before everything that can fail to come.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type Plugin, transformWithOxc } from "vite";
import { APP_PAGE } from "./addresses.ts";

const SCRIPT = join(import.meta.dirname, "../src/load-again.ts");
const FILE = "load-again.js";

/**
 * Adds the script to the page of the app. Vite would make one file of all scripts of a page, and this one has to run when
 * that file is missing. So it is translated by itself, and its name has no hash: every version finds it.
 */
export function addLoadAgain(): Plugin {
  return {
    name: "load-again",
    apply: "build", // while developing there is no service worker, so no page can be of an older version
    transformIndexHtml: (_page, { path }) =>
      path === APP_PAGE
        ? [{ tag: "script", attrs: { src: `/${FILE}` }, injectTo: "head-prepend" }]
        : [],
    async generateBundle() {
      const { code } = await transformWithOxc(readFileSync(SCRIPT, "utf8"), SCRIPT, {
        sourceType: "script",
      });
      this.emitFile({ type: "asset", fileName: FILE, source: code });
    },
  };
}
