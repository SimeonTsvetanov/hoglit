// Every recorded event becomes a fact. What a fact holds is the payload of its event, and no released payload may change
// (released-payloads.test.ts of core.contracts). So whoever reads an old fact can rely on its fields.
import { assertRefused, listWrongValues, putInto, SAVED_PAYLOADS } from "@app/core/contracts/kit";
import { FACT, type Fact, factOf, RECORDED_EVENTS } from "@app/core/sessions";
import { describe, expect, it } from "vitest";
import { minutesLater } from "./test/made-up-sessions.ts";

const GOOD_FACT = {
  id: "f1",
  version: FACT.version,
  ...factOf("look.changed", { look: "dusk" }, minutesLater(2)),
};

const WRONG_FACTS = listWrongValues({
  what: [undefined, "", 7],
  at: [undefined, -1, 0.5],
  day: [undefined, "24.12.2026", "2026-02-29"],
  timeZone: [undefined, ""],
  utcOffsetMinutes: [undefined, 1_440],
  details: [undefined, null, "b1", ["b1"]],
} satisfies Record<keyof Fact, readonly unknown[]>);

describe("a fact", () => {
  it("holds the event, what it carried, and when that was for the reader", () => {
    expect(factOf("book.added", { bookId: "b1" }, minutesLater(2))).toEqual({
      what: "book.added",
      at: minutesLater(2).at,
      day: "2026-12-24",
      timeZone: "Europe/Sofia",
      utcOffsetMinutes: 120,
      details: { bookId: "b1" },
    });
  });

  it.each(RECORDED_EVENTS)("about %s can be stored", (what) => {
    for (const payload of SAVED_PAYLOADS[what]) {
      const fact = factOf(what, payload, minutesLater(2));
      expect(FACT.check({ ...fact, id: "f1", version: FACT.version })).toMatchObject({ ok: true });
    }
  });

  it("of a later wave is read too, whatever it is called and whatever it holds", () => {
    const details = { tags: ["a", null], near: { page: 1.5 }, isNew: true };
    expect(FACT.check({ ...GOOD_FACT, what: "tide.turned", details }).ok).toBe(true);
    expect(FACT.check({ ...GOOD_FACT, details: {} }).ok).toBe(true);
  });

  it.each(WRONG_FACTS)("is refused when its %s is %j", (path, value) => {
    assertRefused(FACT, putInto(GOOD_FACT, path, value), path);
  });
});
