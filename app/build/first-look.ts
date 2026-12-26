// The small script that chooses the look before the first paint: `src/shell/look/first-look.ts` with all that it needs, in
// one file. The app's own script comes too late, because a module waits for the whole page, and the security policy allows
// no script inside the page. So this one is a file of its own, and a script of the old kind, for which the browser waits.
import { join } from "node:path";
import type { Plugin } from "vite";
import { bundleSmallScript } from "./small-script.ts";

const SOURCE = join(import.meta.dirname, "../src/shell/look/first-look.ts");
/** Where the development server hands it out. The built one has a hash in its name. */
const ADDRESS_WHILE_DEVELOPING = "/first-look.js";

/** Puts the script into every page, behind the style files: it reads a colour from them. */
export function addFirstLook(): Plugin {
  let address = ADDRESS_WHILE_DEVELOPING;
  let reference: string | undefined;
  return {
    name: "first-look",
    async buildStart() {
      // The development server builds it when the page asks for it. "Watch mode" would also be `vite build --watch`.
      if (this.environment.mode === "dev") return;
      const source = await bundleSmallScript(SOURCE);
      reference = this.emitFile({ type: "asset", name: "first-look.js", source });
    },
    generateBundle: {
      order: "pre", // before Vite finishes the pages
      handler() {
        if (reference !== undefined) address = `/${this.getFileName(reference)}`;
      },
    },
    configureServer: (server) => {
      server.middlewares.use(ADDRESS_WHILE_DEVELOPING, (_request, response, next) => {
        bundleSmallScript(SOURCE).then((source) => {
          response.setHeader("Content-Type", "text/javascript").end(source);
        }, next);
      });
    },
    transformIndexHtml: {
      order: "post",
      handler: () => [{ tag: "script", attrs: { src: address }, injectTo: "head" }],
    },
  };
}
