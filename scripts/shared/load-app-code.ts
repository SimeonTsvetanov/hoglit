// Lets a script load the doors of the app. Node takes the types out of a file by itself, but it cannot read JSX.
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";
import ts from "typescript";

let isTaught = false;

/**
 * Teaches Node to load `.tsx`, until the program ends. Call it before the `import()` that needs it; again does nothing.
 *
 * A style file stays unreadable on purpose: a door never imports one, only the part that draws with it does, and no script
 * draws.
 */
export function loadTsxFiles(): void {
  if (isTaught) return;
  isTaught = true;
  registerHooks({
    load(url, context, nextLoad) {
      if (!url.endsWith(".tsx")) return nextLoad(url, context);
      const { outputText } = ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), {
        compilerOptions: {
          jsx: ts.JsxEmit.ReactJSX,
          module: ts.ModuleKind.ESNext,
          target: ts.ScriptTarget.ES2024,
        },
      });
      return { format: "module", source: outputText, shortCircuit: true };
    },
  });
}
