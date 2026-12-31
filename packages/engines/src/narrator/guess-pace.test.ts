import { expect, it } from "vitest";
import { guessPace } from "./guess-pace.ts";

it("guesses a speed that a device can have", () => {
  const pace = guessPace();
  expect(pace).toBeGreaterThan(0);
  expect(pace).toBeLessThan(200);
});
