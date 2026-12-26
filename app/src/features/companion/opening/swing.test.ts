import { describe, expect, it } from "vitest";
import { setTable } from "./set-table.ts";
import { edgeAt, leapWith, OPEN } from "./swing.ts";

describe("the edge of a cover that opens", () => {
  it("goes from the right of the spine over it to the left", () => {
    expect(edgeAt(0)).toBeCloseTo(1);
    expect(edgeAt(90)).toBeCloseTo(0);
    expect(edgeAt(OPEN)).toBeCloseTo(-1);
  });
});

describe("the leap of the hedgehog", () => {
  const phone = setTable({ width: 412, height: 915 });
  const steps = leapWith(phone);

  it("begins where it stands, goes up on the way and ends on the ground", () => {
    expect(steps[0]).toMatchObject({ x: 0 });
    expect(steps[0]?.y).toBeCloseTo(0);
    expect(Math.min(...steps.map(({ y }) => y))).toBeLessThan(-40);
    expect(steps.at(-1)?.y).toBeCloseTo(0);
  });

  it("goes to the left all the time, and not out of the window of a phone", () => {
    const places = steps.map(({ x }) => x);
    expect(places).toEqual(places.toSorted((one, other) => other - one));
    const middle = phone.figure.left + phone.figure.width / 2 + (places.at(-1) ?? 0);
    expect(middle).toBeGreaterThan(50);
  });
});
