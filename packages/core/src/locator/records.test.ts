// What the record of a place may hold. app/test/stored-records-page.test.ts compares it with the page that describes it, and
// app/test/stored-kinds.test.ts opens the saved copy of its storage step.
import { assertRefused, listWrongValues, putInto } from "@app/core/contracts/kit";
import { PLACE, type Place, writeLocator } from "@app/core/locator";
import { describe, expect, it } from "vitest";

const GOOD = {
  id: "e1",
  version: PLACE.version,
  locator: writeLocator("Ела да видиш!", { chapter: 0, offset: 4 }),
  movedAt: 1_798_053_360_000,
};

// `satisfies` makes the table complete: a new field without a wrong value does not compile.
const WRONG_VALUES = listWrongValues({
  locator: [undefined, null, 4],
  movedAt: [undefined, -1, 0.5, "2026-12-23"],
} satisfies Record<keyof Place, readonly unknown[]>);

describe("the record of a place", () => {
  it("holds a written place and when the reader came there", () => {
    expect(PLACE.check(GOOD)).toMatchObject({ ok: true, value: GOOD });
  });

  it.each(WRONG_VALUES)("is refused when its %s is %j", (path, value) => {
    assertRefused(PLACE, putInto(GOOD, path, value), path);
  });
});
