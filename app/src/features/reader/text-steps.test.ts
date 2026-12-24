import { describe, expect, it } from "vitest";
import { SIZES, stepBeside, stepNear } from "./text-steps.ts";

describe("the steps of the sheet", () => {
  it("lead from a step, and from a value between two, to the next one", () => {
    expect(stepBeside(SIZES, 18, "more")?.value).toBe(21);
    expect(stepBeside(SIZES, 18, "less")?.value).toBe(16);
    expect(stepBeside(SIZES, 20.25, "less")?.value).toBe(18);
  });

  it("end at the smallest and at the largest", () => {
    expect(stepBeside(SIZES, 14, "less")).toBeUndefined();
    expect(stepBeside(SIZES, 36, "more")).toBeUndefined();
  });

  it("give a value between two the nearer name", () => {
    expect(stepNear(SIZES, 20.25)?.value).toBe(21);
    expect(stepNear(SIZES, 36)?.value).toBe(34);
  });
});
