import { contrastOf, LEAST_CONTRAST, readHex } from "@app/core/library";
import { describe, expect, it } from "vitest";
import { workOut } from "./own-paint.ts";

describe("the colours worked out from a pair", () => {
  it.each([
    ["dark on light", "#3b2f2f", "#f3e9dc"],
    ["light on dark", "#cfe0ff", "#101820"],
    ["black on white", "#000000", "#ffffff"],
    ["a pair that can hardly be read", "#888888", "#999999"],
  ])("can be read on the paper: %s", (_what, text, paper) => {
    const { soft, link } = workOut({ text, paper });
    for (const colour of [soft, link]) {
      expect(contrastOf(readHex(colour), readHex(paper))).toBeGreaterThanOrEqual(LEAST_CONTRAST);
    }
    expect(link).not.toBe(text);
  });
});
