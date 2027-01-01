import { expect, it } from "vitest";
import { joinPieces, type TextPiece } from "./page-text.ts";

/** A piece of a line, with letters of 10 points. */
const piece = (str: string, hasEOL: boolean, height = 10): TextPiece => ({
  ...{ str, hasEOL, height },
  transform: [height, 0, 0, height, 50, 700],
  width: str.length * 5,
});

it("puts the pieces of a line together, and finds nothing on a page without letters", () => {
  const end = piece("", true, 0);
  const pieces = ["The ", " ", "sea"].map((str) => piece(str, false));
  const line = { text: "The sea", left: 50, bottom: 700, height: 10 };
  expect(joinPieces([...pieces, end])).toEqual([line]);
  expect(joinPieces([end, piece("  ", true)])).toEqual([]);
  expect(joinPieces([])).toEqual([]);
});
