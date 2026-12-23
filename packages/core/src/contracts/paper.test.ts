// Until the documents are generated from the manifests (T-13), docs/architecture/modules.mjs lists the same events and
// modules on paper. These tests keep the two equal; the whole file goes when the list does (docs/PLAN.md §3).
import { coreContracts, EVENTS } from "@app/core/contracts";
import { coreEntitlements, TIERS } from "@app/core/entitlements";
import { describe, expect, it } from "vitest";

interface ListOnPaper {
  readonly EVENTS: unknown;
  readonly MODULES: readonly { readonly id: string; readonly tier: string }[];
}

/** The path is a parameter, because the compiler would look for types behind a written one, and the list has none. */
async function readList(path: string): Promise<ListOnPaper> {
  // because the file is plain JavaScript; the comparisons below are what checks its content
  // eslint-disable-next-line no-restricted-syntax -- a test reads the list on paper; nothing of it reaches the app
  return (await import(path)) as ListOnPaper;
}

describe("docs/architecture/modules.mjs", async () => {
  const paper = await readList("../../../../docs/architecture/modules.mjs");

  it("has exactly the events of the event map, with the same meanings", () => {
    const meanings = Object.fromEntries(
      Object.entries(EVENTS).map(([name, { meaning }]) => [name, meaning]),
    );
    expect(meanings).toEqual(paper.EVENTS);
  });

  it.each([coreContracts, coreEntitlements])(
    "describes $id as its own manifest does",
    (manifest) => {
      expect(paper.MODULES).toContainEqual(expect.objectContaining(manifest));
    },
  );

  it("has exactly the modules of the Free/Pro table, with the same tiers", () => {
    // On paper every module has a tier, and "none" marks a module the reader never sees. In the code neither "none" nor
    // "free" has a row.
    const notFree = paper.MODULES.filter(({ tier }) => tier !== "free" && tier !== "none");
    expect(TIERS).toEqual(Object.fromEntries(notFree.map(({ id, tier }) => [id, tier])));
  });
});
