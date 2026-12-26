// What pdf.js brings along beside its code. Without engine.pdf there is nothing of it, and nothing to test.
import { build } from "vite";
import { describe, expect, it } from "vitest";
import { addPdfHelpers, describePdfHelpers, hasPdfHelpers } from "../build/pdf-helpers.ts";

/** Builds an app of one empty file, and returns the names of all its files. */
async function buildNames(): Promise<readonly string[]> {
  const built = await build({
    configFile: false,
    logLevel: "silent",
    plugins: [
      {
        name: "empty-app",
        resolveId: (id) => (id === "empty" ? id : undefined),
        load: (id) => (id === "empty" ? "export {};" : undefined),
      },
      addPdfHelpers(),
    ],
    build: { write: false, rolldownOptions: { input: "empty" } },
  });
  return "output" in built ? built.output.map(({ fileName }) => fileName) : [];
}

describe.runIf(describePdfHelpers().length > 0)("the files beside pdf.js", () => {
  it("are the worker, the decoders in plain JavaScript and the letters of Foxit", async () => {
    const names = await buildNames();
    expect(hasPdfHelpers(names)).toBe(true);
    const helpers = names.filter((name) => name.includes("format-pdf-helpers-"));
    expect(helpers.some((name) => name.endsWith("/pdf.worker.min.js"))).toBe(true);
    expect(helpers.filter((name) => name.endsWith("_nowasm_fallback.js"))).toHaveLength(2);
    expect(helpers.filter((name) => /\/Foxit\w+\.pfb$/.test(name))).toHaveLength(10);
    // A server may know no type for any other ending, and the letters of LiberationSans stand under the GPL.
    expect(helpers).toHaveLength(13);
  });

  it("have their licences in the list, and none is the GPL", () => {
    const texts = describePdfHelpers().join("\n");
    expect(texts).toMatch(/folder wasm\n=+\n\n.*Copyright/s);
    expect(texts).toMatch(/folder standard_fonts\n=+\n\n.*Copyright/s);
    expect(texts).not.toMatch(/GNU GENERAL PUBLIC/i);
  });
});
