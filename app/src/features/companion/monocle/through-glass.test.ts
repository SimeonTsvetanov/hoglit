import { expect, it } from "vitest";
import { movementsOf } from "./through-glass.ts";

const numbersOf = (transform: string): readonly number[] =>
  (transform.match(/-?[\d.]+/g) ?? []).map(Number);

it("ends with a glass that just holds the window", () => {
  const { world } = movementsOf({
    ...{ window: { width: 300, height: 400 }, eye: { x: 150, y: 200 }, radius: 25 },
  });
  expect(numbersOf(world[1])).toEqual([0, 0, 10]);
});

it("keeps what is seen on the glass at every moment of the way", () => {
  const eye = { x: 230, y: 340 };
  const { world, seen } = movementsOf({ window: { width: 390, height: 844 }, eye, radius: 33 });
  const between = (way: readonly [string, string], part: number): readonly number[] => {
    const [from, to] = way.map(numbersOf);
    return (from ?? []).map((one, index) => one + ((to?.[index] ?? 0) - one) * part);
  };
  const farthest = Math.hypot(390, 844) / 2;
  for (const part of [0, 0.2, 0.5, 0.9, 1]) {
    const [worldX = 0, worldY = 0, larger = 0] = between(world, part);
    const [seenX = 0, seenY = 0, smaller = 0] = between(seen, part);
    expect(195 + seenX).toBeCloseTo(eye.x + worldX, 1);
    expect(422 + seenY).toBeCloseTo(eye.y + worldY, 1);
    expect(smaller * farthest).toBeCloseTo(33 * larger, 1);
  }
});
