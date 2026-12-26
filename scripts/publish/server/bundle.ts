// The server as Cloudflare gets it: one file with everything it needs, so nothing is loaded from anywhere when it starts.
import { build } from "vite";

/**
 * Packs the server into one module.
 *
 * @param source - The file that Cloudflare starts, as a full path.
 */
export async function bundleServer(source: string): Promise<string> {
  const built = await build({
    configFile: false,
    publicDir: false,
    logLevel: "warn",
    // Only the parts for a server are taken from a library that has some for browsers too.
    ssr: { noExternal: true, target: "webworker" },
    build: {
      ssr: true,
      write: false,
      minify: false, // so that a fault at Cloudflare names a function that can be found here
      target: "es2024",
      rolldownOptions: { input: source, output: { format: "es", codeSplitting: false } },
    },
  });
  const [script, ...others] = "output" in built ? built.output : [];
  if (script?.type !== "chunk" || others.length > 0) {
    throw new Error(
      `Vite made no single script of ${source}. Look at the options in scripts/publish/server/bundle.ts.`,
    );
  }
  return script.code;
}
