import { describe, expect, it } from "vitest";
import { lookAgain } from "./look-again.ts";

/** Looks at an address that stays wrong, and returns how many milliseconds went by. */
async function timeOf(oneLook: number): Promise<number> {
  let clock = 0;
  const found = await lookAgain(
    () => {
      clock += oneLook;
      return Promise.resolve([{ address: "/", problem: "is old" }]);
    },
    {
      now: () => clock,
      wait: (milliseconds) => {
        clock += milliseconds;
        return Promise.resolve();
      },
    },
  );
  expect(found).toHaveLength(1);
  return clock;
}

describe("lookAgain", () => {
  it("gives up after four minutes", async () => {
    expect(await timeOf(0)).toBe(240_000);
  });

  it("counts the looks too: with an address that hangs only the last one may end later", async () => {
    expect(await timeOf(10_000)).toBe(250_000);
  });
});
