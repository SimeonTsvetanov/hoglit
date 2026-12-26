import { expect, it } from "vitest";
import { sparkWays } from "./spark-ways.ts";

const sparks = sparkWays(15);

it("throws as many to the left as to the right, and most of them upwards", () => {
  expect(sparks).toHaveLength(15);
  expect(sparks.filter(({ x }) => x < -0.01)).toHaveLength(7);
  expect(sparks.filter(({ x }) => x > 0.01)).toHaveLength(7);
  expect(sparks.filter(({ up }) => up > 0).length).toBeGreaterThan(10);
});

it("throws none farther than its width, and has every shape", () => {
  for (const { x, up } of sparks) expect(Math.hypot(x, up)).toBeLessThanOrEqual(1);
  expect(new Set(sparks.map(({ shape }) => shape))).toEqual(new Set(["heart", "star", "paper"]));
});
