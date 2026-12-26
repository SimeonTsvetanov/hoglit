// Small scripts of the old kind, each with all that it needs in one file: Vite would make one file of all scripts of all pages.
import { build } from "vite";

/**
 * Builds one, for the same browsers as the app.
 *
 * @param source - Its file, as a full path.
 */
export async function bundleSmallScript(source: string): Promise<string> {
  const built = await build({
    configFile: false,
    publicDir: false,
    logLevel: "warn",
    build: {
      write: false,
      target: "es2024", // as in vite.config.ts
      rolldownOptions: {
        input: source,
        output: { format: "iife" },
        // The doors it goes through also give away what only the app needs, such as the manifests.
        treeshake: { moduleSideEffects: false },
      },
    },
  });
  const [script] = "output" in built ? built.output : [];
  if (script?.type !== "chunk") {
    throw new Error(
      `Vite made no script of ${source}. Look at the options in app/build/small-script.ts.`,
    );
  }
  return script.code;
}
