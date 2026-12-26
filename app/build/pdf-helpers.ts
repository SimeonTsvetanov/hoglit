// Puts the files into the build that pdf.js loads by itself, at an address that it is told (helpers.ts of engine.pdf): its worker,
// the decoders for old scans, and letters for a PDF that brings none. A bundler cannot find them in the code.
//
// Left out: the four "LiberationSans" files, which stand under the GPL and are only for PDFs that name Arial and bring no letters.
// There the device draws with its own. Also the tables for old Chinese and Japanese texts (1.7 MB), and all WebAssembly, which the
// security policy refuses.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import type { Plugin } from "vite";
import { moduleFolder } from "../../scripts/shared/module-folders.ts";

/** Before the version in the name of their folder. helpers.ts of engine.pdf says the same. */
const FOLDER = "assets/format-pdf-helpers-";

const LINE = "=".repeat(72);

/** The folders of the package, and which of their files the app needs. */
const HELPERS = [
  { folder: "legacy/build", files: /^pdf\.worker\.min\.mjs$/, licences: undefined },
  {
    folder: "wasm",
    files: /_nowasm_fallback\.js$/,
    licences: /^LICENSE_(?:PDFJS_)?(?:JBIG2|OPENJPEG)$/,
  },
  { folder: "standard_fonts", files: /^Foxit.*\.pfb$/, licences: /^LICENSE_FOXIT$/ },
] as const;

/** The package as it lies on this computer. */
interface PdfPackage {
  readonly folder: string;
  readonly version: string;
}

/** Finds the package through the engine, which alone names it. A build without the engine has none. */
function findPackage(): PdfPackage | undefined {
  const engine = join(import.meta.dirname, "../..", moduleFolder("engine.pdf"), "module.ts");
  if (!existsSync(engine)) return undefined;
  const path = createRequire(engine).resolve("pdfjs-dist/package.json");
  const { version } = JSON.parse(readFileSync(path, "utf8")) as { readonly version: string };
  return { folder: dirname(path), version };
}

/** Adds the files to the build. A script is always named ".js": not every server knows ".mjs", and a browser runs nothing that comes under a wrong type. */
export function addPdfHelpers(): Plugin {
  return {
    name: "pdf-helpers",
    apply: "build",
    generateBundle() {
      const found = findPackage();
      if (found === undefined) return;
      for (const { folder, files } of HELPERS) {
        const names = readdirSync(join(found.folder, folder)).filter((name) => files.test(name));
        if (names.length === 0) {
          this.error(`pdfjs-dist has no file in "${folder}" that fits ${String(files)} any more.`);
        }
        for (const name of names) {
          this.emitFile({
            type: "asset",
            fileName: `${FOLDER}${found.version}/${name.replace(/\.mjs$/, ".js")}`,
            source: readFileSync(join(found.folder, folder, name)),
          });
        }
      }
    },
  };
}

/** Says whether they are among the files of a build. */
export const hasPdfHelpers = (files: readonly string[]): boolean =>
  files.some((file) => file.startsWith(FOLDER));

/** Writes the licences of what others have made of these files, for the list of all licences. That of pdf.js itself stands there as of any package. */
export function describePdfHelpers(): readonly string[] {
  const found = findPackage();
  if (found === undefined) return [];
  return HELPERS.flatMap(({ folder, licences }) => {
    if (licences === undefined) return [];
    const place = join(found.folder, folder);
    const names = readdirSync(place).filter((name) => licences.test(name));
    const texts = names.sort().map((name) => readFileSync(join(place, name), "utf8").trim());
    return [
      `${LINE}\npdfjs-dist ${found.version}, folder ${folder}\n${LINE}\n\n${texts.join("\n\n")}`,
    ];
  });
}
