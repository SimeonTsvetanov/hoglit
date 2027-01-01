import { describe, expect, it } from "vitest";
import { findParagraphs, type PlacedLine } from "./find-paragraphs.ts";

/** A line that begins at a place, with letters of 10 points unless it says otherwise. */
const line = (
  text: string,
  { left = 50, bottom, height = 10 }: { left?: number; bottom: number; height?: number },
): PlacedLine => ({ text, left, bottom, height });

describe("findParagraphs", () => {
  it("joins the lines of a paragraph, and a word that was cut between two of them", () => {
    const lines = [
      line("The sea was calm, and the light-", { bottom: 700 }),
      line("house was dark. A half-", { bottom: 688 }),
      line("English captain came with the \u00ADShip", { bottom: 676 }),
    ];
    expect(findParagraphs(lines)).toEqual([
      "The sea was calm, and the lighthouse was dark. A half- English captain came with the \u00ADShip",
    ]);
  });

  it.each([
    ["after a gap", line("It was late.", { bottom: 650 })],
    ["at a line that stands in", line("It was late.", { left: 62, bottom: 664 })],
    ["at letters of another size", line("It was late.", { bottom: 664, height: 14 })],
  ])("begins a new one %s", (_, last) => {
    const first = [700, 688, 676].map((bottom) => line("The sea was calm.", { bottom }));
    expect(findParagraphs([...first, last]).at(-1)).toBe("It was late.");
  });

  it("finds the gaps on a page where they are more than the lines", () => {
    const bottoms = [700, 676, 664, 640, 616];
    expect(findParagraphs(bottoms.map((bottom) => line(String(bottom), { bottom })))).toEqual([
      "700",
      "676 664",
      "640",
      "616",
    ]);
  });

  it("goes on from the foot of a column to the head of the next one", () => {
    const lines = [
      line("The sea was", { bottom: 112 }),
      line("calm and", { bottom: 100 }),
      line("very wide.", { left: 300, bottom: 700 }),
    ];
    expect(findParagraphs(lines)).toEqual(["The sea was calm and very wide."]);
  });
});
