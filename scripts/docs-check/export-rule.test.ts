import { describe, expect, it } from "vitest";
import { findFailures, NOTES } from "./test/made-up-documentation.ts";

describe("TSDoc on every export", () => {
  it("refuses a function behind a door that nothing explains, at the place of its declaration", () => {
    const files = { [`${NOTES}/count.ts`]: "// Counts.\n\nexport function countNotes() {}" };

    expect(findFailures(files)).toEqual([
      `FAIL  TSDoc on every export — ${NOTES}/count.ts:3 exports countNotes without a sentence about it. Write ` +
        "/** What it is or does. */ above its declaration, or take the export away when no other file needs it.",
    ]);
  });

  it("leaves files alone that are broken on purpose", () => {
    expect(findFailures({ "tests/structure/a.fixture.ts": "export const broken = 1;" })).toEqual(
      [],
    );
  });

  it("leaves the files of a copied library alone, and no file of ours beside them", () => {
    const copy = "packages/engines/src/vendor/pen";
    const code = "// See gone/file.ts, docs/PLAN.md §99 and A99.\nexport const pen = 1;";

    expect(findFailures({ [`${copy}/pen.js`]: code, [`${copy}/original/pen.js`]: code })).toEqual(
      [],
    );
    const ours = [
      `${copy}/ours.ts`,
      "packages/engines/src/vendor/pen.js",
      "packages/engines/src/pen.js",
    ];
    // Each has four faults: the export, the file, the section and the decision.
    expect(findFailures(Object.fromEntries(ours.map((path) => [path, code])))).toHaveLength(12);
  });
});
