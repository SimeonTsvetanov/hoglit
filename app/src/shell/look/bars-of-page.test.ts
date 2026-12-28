import { expect, it } from "vitest";
import { lit } from "./bars-of-page.ts";

it("a light changes nothing at 0, leaves its own colour on white at 1, and black stays black", () => {
  expect(lit([255, 250, 243], [255, 173, 89], 0)).toEqual([255, 250, 243]);
  expect(lit([255, 255, 255], [255, 173, 89], 1)).toEqual([255, 173, 89]);
  expect(lit([255, 255, 255], [255, 173, 89], 0.5)).toEqual([255, 214, 172]);
  expect(lit([0, 0, 0], [255, 173, 89], 1)).toEqual([0, 0, 0]);
});
