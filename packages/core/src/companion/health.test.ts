import { describe, expect, it } from "vitest";
import { FULL_HEALTH, healthOf, LOWEST_HEALTH, minutesToFullHealth } from "./health.ts";

describe("healthOf", () => {
  it.each([
    { what: "nobody has read yet", days: [], health: 100 },
    { what: "today is still empty", days: [30, 0], health: 100 },
    { what: "one day without a book is over", days: [30, 0, 0], health: 85 },
    { what: "ten minutes come after three such days", days: [30, 0, 0, 0, 10], health: 95 },
    { what: "much is read in one day", days: [300], health: 100 },
  ])("is $health when $what", ({ days, health }) => {
    expect(healthOf(days)).toBe(health);
  });

  it("never falls below sleep, and twenty minutes make a sleeping one quite well", () => {
    const longAway = [30, ...new Array<number>(400).fill(0)];
    expect(healthOf(longAway)).toBe(LOWEST_HEALTH);
    const minutes = minutesToFullHealth(LOWEST_HEALTH);
    expect(minutes).toBe(20);
    expect(healthOf([...longAway, minutes])).toBe(FULL_HEALTH);
  });
});
