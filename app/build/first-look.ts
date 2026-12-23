// The small script that chooses the look before the first paint: `src/shell/look/first-look.ts` with all that it needs, in
// one file. The app's own script comes too late, because a module waits for the whole page, and the security policy allows
// no script inside the page. So this one is a file of its own, and a script of the old kind, for which the browser waits.
import { join } from "node:path";
import { build, type Plugin } from "vite";

const SOURCE = join(import.meta.dirname, "../src/shell/look/first-look.ts");
/** The page of the app. The pages beside it need no script. */
const APP_PAGE = "/index.html";
/** Where the development server hands it out. The built one has a hash in its name. */
const ADDRESS_WHILE_DEVELOPING = "/first-look.js";

/** Puts the script into the page of the app, behind the style files: it reads a colour from them. */
export function addFirstLook(): Plugin {
  let address = ADDRESS_WHILE_DEVELOPING;
  let reference: string | undefined;
  return {
    name: "first-look",
    async buildStart() {
      // The development server builds it when the page asks for it. "Watch mode" would also be `vite build --watch`.
      if (this.environment.mode === "dev") return;
      const source = await bundleFirstLook();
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
        bundleFirstLook().then((source) => {
          response.setHeader("Content-Type", "text/javascript").end(source);
        }, next);
      });
    },
    transformIndexHtml: {
      order: "post",
      handler: (_page, { path }) =>
        path === APP_PAGE ? [{ tag: "script", attrs: { src: address }, injectTo: "head" }] : [],
    },
  };
}

/** Builds the script, for the same browsers as the app. */
async function bundleFirstLook(): Promise<string> {
  const built = await build({
    configFile: false,
    publicDir: false,
    logLevel: "warn",
    build: {
      write: false,
      target: "es2024", // as in vite.config.ts
      rolldownOptions: {
        input: SOURCE,
        output: { format: "iife" },
        // The doors it goes through also give away what only the app needs, such as the manifests.
        treeshake: { moduleSideEffects: false },
      },
    },
  });
  const [script] = "output" in built ? built.output : [];
  if (script?.type !== "chunk") {
    throw new Error(
      `Vite made no script of ${SOURCE}. Look at the options in app/build/first-look.ts.`,
    );
  }
  return script.code;
}
