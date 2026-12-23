// The documents are tested beside the functions that write them. Here: that each one gets its own sources.
import { coreContracts, defineFact } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { MIND_MAP, renderDocuments } from "./documents.ts";
import { planLending } from "./test/made-up-modules.ts";

const FOLDER = "packages/core/src/contracts";
const KIND = {
  exportName: "BACK",
  kind: defineFact({ name: "back", version: 1, fields: {} }),
};

describe("renderDocuments", () => {
  const documents = renderDocuments({
    modules: [planLending({ what: "</script><b>" })],
    built: [{ folder: FOLDER, manifest: coreContracts, kinds: [KIND] }],
    layers: [{ id: "feature", name: "Features", path: "app/src/features", rule: "Seen." }],
    waves: [{ n: 3, name: "Friends", goal: "Lend a book." }],
    texts: new Map([
      [
        "docs/ARCHITECTURE.md",
        "<!-- gen:mind --><!-- /gen:mind --><!-- gen:waves --><!-- /gen:waves -->",
      ],
      [MIND_MAP, "<script>/*gen:data*//*gen-end:data*/</script>"],
      [`${FOLDER}/words/en.json`, '{"error.RECORD_NEWER.sentence":"It is newer."}'],
    ]),
  });

  it.each([
    { path: "docs/MODULES.md", part: "## Features — `app/src/features`" },
    { path: "docs/MODULES.md", part: "| `feature.lending` |" },
    {
      path: "docs/EVENTS.md",
      part: "| `book.removed` | A book left the library | `feature.lending` |",
    },
    { path: "docs/DATA.md", part: "## `back`" },
    { path: "docs/ERRORS.md", part: "| en | It is newer. |" },
    { path: MIND_MAP, part: '"LAYERS":[{"id":"feature"' },
    { path: MIND_MAP, part: '"WAVES":[{"n":3' },
    { path: MIND_MAP, part: '"MODULES":[{"id":"feature.lending"' },
  ])("gives $path what it is made from: $part", ({ path, part }) => {
    expect(documents.get(path)).toContain(part);
  });

  it("puts the picture and the waves between their marks in docs/ARCHITECTURE.md", () => {
    expect(documents.get("docs/ARCHITECTURE.md")).toMatch(
      /^<!-- gen:mind -->\n```mermaid[^<]+Features\n +lending\n```\n<!-- \/gen:mind --><!-- gen:waves -->\n[^<]+\*\*3 · Friends\*\*[^<]+\n<!-- \/gen:waves -->$/,
    );
  });

  it("keeps a text of the module list from ending the script of the mind map", () => {
    expect(documents.get(MIND_MAP)).toContain('"what":"\\u003c/script>\\u003cb>"');
    expect(documents.get(MIND_MAP)?.match(/<\/script>/g)).toHaveLength(1);
  });
});
