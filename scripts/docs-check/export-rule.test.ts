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
});
