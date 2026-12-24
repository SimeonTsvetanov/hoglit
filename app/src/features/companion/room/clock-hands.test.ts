// The hands of the clock.
import { expect, it } from "vitest";
import { handsAt } from "./clock-hands.ts";

it.each([
  [
    { hours: 0, minutes: 0 },
    { hour: 0, minute: 0 },
  ],
  [
    { hours: 10, minutes: 15 },
    { hour: 307.5, minute: 90 },
  ],
  [
    { hours: 22, minutes: 30 },
    { hour: 315, minute: 180 },
  ],
])("stand right at %o", (time, hands) => {
  expect(handsAt(time)).toEqual(hands);
});
