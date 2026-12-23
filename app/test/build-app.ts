// Builds a small made-up app in memory with the plugins of app/build, for the tests of these plugins.
import { build, type PluginOption } from "vite";
import { vi } from "vitest";
import { writeMadeUpFiles } from "./made-up-files.ts";

/** The smallest app our plugins accept: a page with a place to draw into, one script and one copied file. */
const SMALLEST_APP = {
  "index.html":
    '<!doctype html><html lang="en"><head><title>Made up</title>' +
    '<script type="module" src="/main.ts"></script></head><body><div id="app"></div></body></html>',
  "main.ts": "document.title = 'started';",
  "public/pictures/pen.svg": "<svg/>",
};

/** What to build. */
interface MadeUpApp {
  readonly plugins: readonly PluginOption[];
  /** Files beside the smallest app, or in the place of its own: path → text. */
  readonly files?: Readonly<Record<string, string>>;
}

/** Returns the built files, address in the output folder → text. Copied files are not among them: Vite copies them later. */
export async function buildMadeUpApp({
  plugins,
  files = {},
}: MadeUpApp): Promise<ReadonlyMap<string, string>> {
  // Vitest sets it to "test", and Vite would then build in the code that only a developer sees.
  vi.stubEnv("NODE_ENV", "production");
  const built = await build({
    root: writeMadeUpFiles({ ...SMALLEST_APP, ...files }),
    configFile: false,
    logLevel: "silent",
    build: { write: false, assetsInlineLimit: 0 }, // the same limit as the app's (app/vite.config.ts)
    plugins: [...plugins],
  });
  if (!("output" in built)) throw new Error("Expected one build. Give Vite one output, no list.");
  return new Map(
    built.output.map((file) => [
      file.fileName,
      file.type === "chunk" ? file.code : file.source.toString(),
    ]),
  );
}
