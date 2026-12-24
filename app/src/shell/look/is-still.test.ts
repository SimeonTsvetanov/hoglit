// The rule alone. That less motion really sets the value to 0 is shown in a browser: tests/e2e/shipped/look.spec.ts.
import { describe, expect, it, vi } from "vitest";
import { isStill, shortTime } from "./is-still.ts";

describe("isStill", () => {
  it.each([
    ["0ms", true],
    ["0s", true],
    [" 0ms", true], // a browser gives the value back as it was written, with its space
    ["260ms", false],
    ["0.26s", false],
    ["", false], // a page without a look: then nothing has asked for stillness
  ])("reads a time of %j as %s", (time, expected) => {
    vi.stubGlobal("document", { documentElement: {} });
    vi.stubGlobal("getComputedStyle", () => ({
      getPropertyValue: (name: string) => (name === "--look-time-short" ? time : "1ms"),
    }));
    expect(isStill()).toBe(expected);
    expect(shortTime()).toBe(expected ? 0 : 260);
  });
});
