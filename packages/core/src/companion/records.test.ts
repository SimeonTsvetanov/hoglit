// What the records of the earlier growth and of the name may hold. app/test/stored-records-page.test.ts compares it with the page that describes
// it, and app/test/stored-kinds.test.ts opens the saved copy of its storage step.
import {
  COMPANION_NAME,
  DAILY_GOAL,
  EARLIER_GROWTH,
  EARLIER_GROWTH_ID,
  type Growth,
  NO_GROWTH,
  OPENED_FINDS,
  OUTFIT,
  ROOM_THING,
} from "@app/core/companion";
import { assertRefused, listWrongValues, putInto } from "@app/core/contracts/kit";
import { describe, expect, it } from "vitest";

const GOOD = { id: EARLIER_GROWTH_ID, version: EARLIER_GROWTH.version, tenths: 1_385, days: 9 };

// `satisfies` makes the table complete: a new field without a wrong value does not compile.
const WRONG_VALUES = listWrongValues({
  tenths: [undefined, -1, 138.5, "1385"],
  days: [undefined, -1, 0.5, null],
} satisfies Record<keyof Growth, readonly unknown[]>);

describe("the record of the earlier growth", () => {
  it("holds two sums and the random ids of what is in them, and neither a book nor a date", () => {
    expect(EARLIER_GROWTH.check(GOOD)).toMatchObject({ ok: true, value: GOOD });
    expect(Object.keys(EARLIER_GROWTH.fields)).toEqual(["tenths", "days", "counted"]);
  });

  it("may hold nothing earned", () => {
    expect(EARLIER_GROWTH.check({ ...GOOD, ...NO_GROWTH }).ok).toBe(true);
  });

  it.each(WRONG_VALUES)("is refused when its %s is %j", (path, value) => {
    assertRefused(EARLIER_GROWTH, putInto(GOOD, path, value), path);
  });
});

describe("the record of the name", () => {
  const named = { id: "app", version: COMPANION_NAME.version, name: "Бодли" };

  it("holds the name and nothing else", () => {
    expect(COMPANION_NAME.check(named)).toMatchObject({ ok: true, value: named });
    expect(Object.keys(COMPANION_NAME.fields)).toEqual(["name"]);
  });

  it.each([undefined, "", 7])("is refused when the name is %j", (name) => {
    assertRefused(COMPANION_NAME, { ...named, name }, "name");
  });
});

describe("the kind dailyGoal", () => {
  const chosen = { id: "app", version: DAILY_GOAL.version, minutes: 45 };

  it("takes whole minutes, at least one", () => {
    expect(DAILY_GOAL.check(chosen)).toMatchObject({ ok: true, value: chosen });
  });

  it.each([0, -5, 7.5, "45"])("refuses %j", (minutes) => {
    assertRefused(DAILY_GOAL, { ...chosen, minutes }, "minutes");
  });
});

describe("the kind roomThing", () => {
  const mug = { id: "mug", version: ROOM_THING.version, place: "shelf-1" };

  it("holds a place, or none for a thing in the chest", () => {
    expect(ROOM_THING.check(mug)).toMatchObject({ ok: true, value: mug });
    expect(ROOM_THING.check({ id: "mug", version: ROOM_THING.version }).ok).toBe(true);
  });

  it("takes a place that only a newer version knows", () => {
    expect(ROOM_THING.check({ ...mug, place: "attic-3" }).ok).toBe(true);
  });

  it.each(["", 7, null])("refuses the place %j", (place) => {
    assertRefused(ROOM_THING, { ...mug, place }, "place");
  });
});

describe("the kind openedFinds", () => {
  const opened = { id: "app", version: OPENED_FINDS.version, count: 12 };

  it("takes a whole number of finds", () => {
    expect(OPENED_FINDS.check(opened)).toMatchObject({ ok: true, value: opened });
  });

  it.each([-1, 2.5, "12"])("refuses %j", (count) => {
    assertRefused(OPENED_FINDS, { ...opened, count }, "count");
  });
});

describe("the kind outfit", () => {
  const dressed = { id: "app", version: OUTFIT.version, head: "beret", eyes: "none", seen: 3 };

  it("holds what was chosen, also a piece that only a newer version knows", () => {
    expect(OUTFIT.check(dressed)).toMatchObject({ ok: true, value: dressed });
    expect(OUTFIT.check({ ...dressed, neck: "space-collar" }).ok).toBe(true);
    expect(OUTFIT.check({ id: "app", version: OUTFIT.version, seen: 0 }).ok).toBe(true);
  });

  it("refuses an empty code and a broken number", () => {
    assertRefused(OUTFIT, { ...dressed, head: "" }, "head");
    assertRefused(OUTFIT, { ...dressed, seen: -1 }, "seen");
  });
});
