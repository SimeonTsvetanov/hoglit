// Who has come to see the hedgehog.
import { VISITORS } from "@app/core/companion";
import { describe, expect, it } from "vitest";
import { recordsOf } from "../test/made-up-reading.ts";
import { guestListOf } from "./guest-list.ts";
import { GUEST_TEXTS } from "./guest-names.ts";

const afterDays = (days: number) =>
  guestListOf(recordsOf(Array.from({ length: days }, (_, daysAgo) => ({ minutes: 25, daysAgo }))));

describe("the guests", () => {
  it("are none at the beginning, and the list says when the first one comes", () => {
    const { here, met, until, all } = afterDays(2);
    expect(here).toBeUndefined();
    expect(met).toBe(0);
    expect(until).toBe(3);
    expect(all.map(({ code }) => code)).toEqual(VISITORS);
  });

  it("stay on the list when they have left", () => {
    expect(afterDays(5)).toMatchObject({ here: "white-rabbit", met: 1, until: 5 });
    const { here, met, all } = afterDays(6);
    expect(here).toBeUndefined();
    expect(met).toBe(1);
    expect(all[0]).toEqual({ code: "white-rabbit", times: 1 });
  });

  it("have a name and a story each", () => {
    expect(Object.keys(GUEST_TEXTS).toSorted()).toEqual(VISITORS.toSorted());
  });
});
