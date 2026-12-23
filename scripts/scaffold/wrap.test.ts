import { describe, expect, it } from "vitest";
import { wrap } from "./wrap.ts";

describe("wrap", () => {
  const word = "a".repeat(39);

  it("breaks before a line gets longer than 120 characters, its prefix counted", () => {
    expect(wrap(`${word} ${word} ${word}`)).toBe(`${word} ${word} ${word}`);
    expect(wrap(`${word} ${word} ${word}`, "// ")).toBe(`// ${word} ${word}\n// ${word}`);
  });

  it("leaves a word alone that is longer than a line", () => {
    expect(wrap(`a ${"b".repeat(200)} c`)).toBe(`a\n${"b".repeat(200)}\nc`);
  });
});
