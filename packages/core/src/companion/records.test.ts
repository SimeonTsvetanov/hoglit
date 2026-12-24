// What the record of the earlier growth may hold. app/test/stored-records-page.test.ts compares it with the page that describes
// it, and app/test/stored-kinds.test.ts opens the saved copy of its storage step.
import { EARLIER_GROWTH, EARLIER_GROWTH_ID, type Growth, NO_GROWTH } from "@app/core/companion";
import { assertRefused, listWrongValues, putInto } from "@app/core/contracts/kit";
import { describe, expect, it } from "vitest";

const GOOD = { id: EARLIER_GROWTH_ID, version: EARLIER_GROWTH.version, tenths: 1_385, days: 9 };

// `satisfies` makes the table complete: a new field without a wrong value does not compile.
const WRONG_VALUES = listWrongValues({
  tenths: [undefined, -1, 138.5, "1385"],
  days: [undefined, -1, 0.5, null],
} satisfies Record<keyof Growth, readonly unknown[]>);

describe("the record of the earlier growth", () => {
  it("holds two sums, and neither a book nor a date", () => {
    expect(EARLIER_GROWTH.check(GOOD)).toMatchObject({ ok: true, value: GOOD });
    expect(Object.keys(EARLIER_GROWTH.fields)).toEqual(["tenths", "days"]);
  });

  it("may hold nothing earned", () => {
    expect(EARLIER_GROWTH.check({ ...GOOD, ...NO_GROWTH }).ok).toBe(true);
  });

  it.each(WRONG_VALUES)("is refused when its %s is %j", (path, value) => {
    assertRefused(EARLIER_GROWTH, putInto(GOOD, path, value), path);
  });
});
