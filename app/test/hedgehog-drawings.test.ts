// The drawings of the hedgehog: whoever redraws one has to redraw its other faces, or it would change its coat with its mood.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const linesOf = (file: string): readonly string[] =>
  readFileSync(new URL(`../src/features/companion/${file}.svg`, import.meta.url), "utf8")
    .split("\n")
    .filter((line) => line !== "");

/** The brows, the eyes and the mouth stand on a line each, and one line at the end belongs to the mood. */
const LINES_OF_A_FACE = 3;

describe.each(["young", "grown", "old"])("the %s hedgehog", (age) => {
  it.each(["proud", "hungry", "asleep"])("is the same when it is %s, but for its face", (mood) => {
    const lively = linesOf(`pictures/hedgehog-${age}`);
    const other = new Set(linesOf(`pictures/hedgehog-${age}-${mood}`));
    expect(other.size).toBeGreaterThan(LINES_OF_A_FACE);
    expect(lively.filter((line) => !other.has(line)).length).toBeLessThanOrEqual(LINES_OF_A_FACE);
  });

  it("is the same in the parts of which it consists while it brings a book", () => {
    const whole = new Set(linesOf(`pictures/hedgehog-${age}`));
    const parts = [`bodli-${age}-body`, `bodli-${age}-head`, "bodli-face", "bodli-eyes"].flatMap(
      (part) => linesOf(`bringing/pictures/${part}`),
    );
    // The first line is that of the sheet, which has another size there.
    expect(parts.filter((line) => !line.startsWith("<svg") && !whole.has(line))).toEqual([]);
  });
});
