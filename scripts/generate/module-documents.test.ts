import { describe, expect, it } from "vitest";
import { renderEvents, renderModules, renderPicture, renderWaves } from "./module-documents.ts";
import type { LayerRow } from "./module-row.ts";
import { planLending, planModule } from "./test/made-up-modules.ts";

const LAYERS: readonly LayerRow[] = [
  { id: "core", name: "Core", path: "packages/core", rule: "Only calculates." },
  { id: "feature", name: "Features", path: "app/src/features", rule: "What the reader sees." },
];
const TEXT = { ...planModule("core.text"), folder: "packages/core/src/text" };
const MODULES = [TEXT, planLending({ tier: "mixed" })];

describe("docs/MODULES.md", () => {
  const document = renderModules(MODULES, LAYERS);

  it("counts what is built and what is planned", () => {
    expect(document).toContain("**2 modules: 1 built, 1 planned.**");
  });

  it("shows a built module with a link to its folder, without the columns its layer has no use for", () => {
    expect(document).toContain(
      "| Module | State | What it does | Wave |\n|---|---|---|---|\n" +
        "| `core.text` | [built](../packages/core/src/text/) | Made up | 1 |",
    );
  });

  it("says what the rule of a layer is", () => {
    expect(document).toContain("## Core — `packages/core`\n\nOnly calculates.\n\n");
  });

  it("names what a built module does not have yet, in a column only its layer gets", () => {
    const slice = {
      ...planLending(),
      folder: "app/src/features/lending",
      toCome: ["core.library"],
    };
    const table = renderModules([TEXT, slice], LAYERS);

    expect(table).toContain("| Hears | Still to come | Tier |");
    expect(table).toContain("| `book.finished`, `book.added` | `core.library` | Free |");
    expect(table).toContain("| Module | State | What it does | Wave |");
  });

  it.each([
    { tier: "none", shown: "—" },
    { tier: "free", shown: "Free" },
    { tier: "pro", shown: "Pro" },
  ] as const)("shows the tier $tier of a feature as $shown", ({ tier, shown }) => {
    const others = planLending({ id: "feature.notes" }); // keeps the column when this one has nothing to say

    expect(renderModules([planLending({ tier }), others], LAYERS)).toContain(
      `\`book.added\` | ${shown} | shelf.menu, settings |`,
    );
  });

  it("shows everything there is to say about a feature", () => {
    expect(document).toContain(
      "| `feature.lending` | planned | Lends a book to a friend | `platform.storage`, `core.library` | `book.removed` | " +
        "`book.finished`, `book.added` | Free + Pro | shelf.menu, settings | No Lend button | 3 |",
    );
  });
});

describe("docs/EVENTS.md", () => {
  it("names who sends and who hears an event, and shows an event that nobody uses", () => {
    const document = renderEvents(MODULES);

    expect(document).toContain(
      "| `book.removed` | A book left the library | `feature.lending` | — |",
    );
    expect(document).toContain(
      "| `book.added` | A file was imported or downloaded | — | `feature.lending` |",
    );
    expect(document).toContain("| `pro.changed` | Pro was bought, restored or refunded | — | — |");
  });
});

describe("a listener that is marked with a later wave", () => {
  const modules = [planLending({ hears: ["note.changed from wave 5"] })];

  it("shows the mark in the list of modules, and only the module in the list of events", () => {
    expect(renderModules(modules, LAYERS)).toContain("| `note.changed from wave 5` |");
    expect(renderEvents(modules)).toMatch(/^\| `note\.changed` .*\| — \| `feature\.lending` \|$/m);
  });
});

describe("the overviews in docs/ARCHITECTURE.md", () => {
  it("draw every module under its layer", () => {
    expect(renderPicture(MODULES, LAYERS)).toContain(
      "    Core\n      text\n    Features\n      lending\n",
    );
  });

  it("list the modules of a wave", () => {
    expect(renderWaves(MODULES, [{ n: 3, name: "Friends", goal: "Lend a book." }])).toContain(
      "| **3 · Friends** | Lend a book. | `feature.lending` |",
    );
  });
});
