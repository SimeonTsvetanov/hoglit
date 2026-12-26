import { describe, expect, it } from "vitest";
import { knowsPdf } from "./knows-pdf.ts";

const knows = (beginning: string): boolean => knowsPdf(new TextEncoder().encode(beginning));

describe("knowsPdf", () => {
  it.each([
    ["at once", "%PDF-1.7\n"],
    ["behind the mark of the letters", "\uFEFF%PDF-2.0\n"],
    ["behind the lines of a printer", "\x1B%-12345X@PJL ENTER LANGUAGE=PDF\r\n%PDF-1.4\r\n"],
  ])("finds the mark %s", (_, beginning) => {
    expect(knows(beginning)).toBe(true);
  });

  it.each([
    ["a text about it", "A PDF begins with %PDF-1.7."],
    ["a mark too far away", `${"x\n".repeat(600)}%PDF-1.7\n`],
    ["an empty file", ""],
  ])("says no to %s", (_, beginning) => {
    expect(knows(beginning)).toBe(false);
  });
});
