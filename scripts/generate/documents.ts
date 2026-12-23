// The list of generated documents. A new one is a line in DOCUMENTS and the function that writes it; a file that main.ts
// does not read yet, because it is neither source nor JSON nor Markdown, is also added to the texts there.
import type { BuiltModule } from "./built-modules.ts";
import { renderData } from "./data-document.ts";
import { renderErrors } from "./errors-document.ts";
import { renderEvents, renderModules, renderPicture, renderWaves } from "./module-documents.ts";
import type { LayerRow, ListedModule, WaveRow } from "./module-row.ts";
import { markdownBlock, putBlock } from "./parts.ts";

/** Everything the documents are made from. */
export interface Sources {
  /** The whole list, planned and built. */
  readonly modules: readonly ListedModule[];
  readonly built: readonly BuiltModule[];
  readonly layers: readonly LayerRow[];
  readonly waves: readonly WaveRow[];
  /** The files of the repository, path → text. */
  readonly texts: ReadonlyMap<string, string>;
}

const ARCHITECTURE = "docs/ARCHITECTURE.md";
/** The map to click through. Its page is written by hand; the script in it reads the data. */
export const MIND_MAP = "docs/architecture/mind-map.html";

/** Each generated file, and how its text is made. */
const DOCUMENTS: Readonly<Record<string, (sources: Sources) => string>> = {
  "docs/MODULES.md": ({ modules, layers }) => renderModules(modules, layers),
  "docs/EVENTS.md": ({ modules }) => renderEvents(modules),
  "docs/DATA.md": ({ built }) => renderData(built),
  "docs/ERRORS.md": ({ built, texts }) => renderErrors(built, texts),
  [ARCHITECTURE]: ({ modules, layers, waves, texts }) =>
    [
      markdownBlock("mind", renderPicture(modules, layers)),
      markdownBlock("waves", renderWaves(modules, waves)),
    ].reduce((text, block) => putBlock(ARCHITECTURE, text, block), texts.get(ARCHITECTURE) ?? ""),
  [MIND_MAP]: ({ modules, layers, waves, texts }) =>
    putBlock(MIND_MAP, texts.get(MIND_MAP) ?? "", {
      open: "/*gen:data*/",
      close: "/*gen-end:data*/",
      body: `const DATA=${asScript({ LAYERS: layers, WAVES: waves, MODULES: modules })};`,
    }),
};

/** Returns the text that every generated file should have, by its path from the root. */
export function renderDocuments(sources: Sources): ReadonlyMap<string, string> {
  return new Map(Object.entries(DOCUMENTS).map(([path, render]) => [path, render(sources)]));
}

/** A `<` could end the script early: `</script>` in a text counts, whatever quotes stand around it. */
function asScript(value: unknown): string {
  return JSON.stringify(value).replaceAll("<", "\\u003c");
}
