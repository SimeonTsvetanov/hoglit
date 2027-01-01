// The one script of the website as the browser gets it: one small file, without types and comments.
import { build } from "vite";

/** The script, and the file it is made from. */
export const SITE_SCRIPT = { path: "steps.js", source: "site/motion/steps.ts" } as const;

/**
 * Packs the script into one module.
 *
 * @param source - The file that the browser starts, as a full path.
 */
export async function bundleScript(source: string): Promise<string> {
  const built = await build({
    configFile: false,
    publicDir: false,
    logLevel: "warn",
    build: {
      write: false,
      modulePreload: false,
      target: "es2023",
      rolldownOptions: { input: source, output: { format: "es", codeSplitting: false } },
    },
  });
  const [script, ...others] = "output" in built ? built.output : [];
  if (script?.type !== "chunk" || others.length > 0) {
    throw new Error(
      `Vite made no single script of ${source}. Look at the options in scripts/public/bundle-script.ts.`,
    );
  }
  return script.code;
}
