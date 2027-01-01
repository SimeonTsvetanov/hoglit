import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { LetterWriter, type Rows } from "../test/letter-writer.ts";
import { type Letter, readLetters } from "./read-letters.ts";
import { MOST } from "./read-number.ts";
import type { Shape } from "./shape.ts";

const BLOCK: Rows = ["####", "####", "####"];
const BOW: Rows = ["#..#", ".##.", "#..#"];

const rowsOf = ({ width, height, points, begin, step }: Shape): Rows =>
  Array.from({ length: height }, (_, row) => {
    const from = begin + (height - 1 - row) * step;
    return Array.from(points.subarray(from, from + width), (point) => (point ? "#" : ".")).join("");
  });

const placesOf = (letters: readonly Letter[]): readonly (readonly number[])[] =>
  letters.map(({ left, bottom }) => [left, bottom]);

/** A shape that fills its size: each row and each column at an edge has ink. */
const filledRows = fc
  .tuple(fc.integer({ min: 1, max: 9 }), fc.integer({ min: 1, max: 9 }))
  .chain(([width, height]) =>
    fc.array(fc.array(fc.boolean(), { minLength: width, maxLength: width }), {
      minLength: height,
      maxLength: height,
    }),
  )
  .map((rows) =>
    rows.map((row, y) =>
      row
        .map((point, x) => {
          const isCorner = (x === 0 && y === 0) || (x === row.length - 1 && y === rows.length - 1);
          return point || isCorner ? "#" : ".";
        })
        .join(""),
    ),
  );

describe("readLetters", () => {
  it("reads shapes of every size, and each as the difference from the one before it", async () => {
    await fc.assert(
      fc.property(fc.array(filledRows, { minLength: 1, maxLength: 6 }), (shapes) => {
        const writer = new LetterWriter().start(0, 0);
        for (const [index, rows] of shapes.entries()) {
          const earlier = shapes[index - 1];
          if (earlier === undefined) writer.kind(2).shape(rows);
          else {
            writer
              .kind(5)
              .number("earlier", index - 1, 0, index - 1)
              .refine(rows, earlier);
          }
        }
        expect(readLetters(writer.finish())?.shapes.map(rowsOf)).toEqual(shapes);
      }),
    );
  });

  it("reads numbers of every size, also behind a reset", async () => {
    const distance = fc.integer({ min: -MOST - 1, max: MOST });
    await fc.assert(
      fc.property(fc.array(distance, { maxLength: 20 }), fc.nat({ max: 20 }), (numbers, reset) => {
        const writer = new LetterWriter().start(50, 50).kind(2).shape(BOW);
        for (const [index, number] of numbers.entries()) {
          if (index === reset) writer.reset();
          writer.kind(7).number("earlier", 0, 0, 0).flag(1, true);
          writer.number("line across", number).number("line up", 0);
        }
        const lefts = readLetters(writer.finish())?.letters.map(({ left }) => left + 1);
        let left = 0;
        expect(lefts).toEqual(numbers.map((number) => (left += number)));
      }),
      { examples: [[[0, -1, 1, 2, 3], 2]] },
    );
  });

  it("measures a letter from the one before it, and a line from the one above it", () => {
    const again = (writer: LetterWriter, isLine: boolean, across: number, up: number): void => {
      const [first, second] = isLine
        ? (["line across", "line up"] as const)
        : (["across", "up"] as const);
      writer.kind(7).number("earlier", 0, 0, 0).flag(1, isLine);
      writer.number(first, across).number(second, up);
    };
    const writer = new LetterWriter().start(50, 50).kind(2).shape(BLOCK);
    again(writer, true, 5, -10);
    again(writer, false, 2, 1);
    again(writer, false, 2, -4);
    again(writer, false, 2, 0); // from the lower edge in the middle of the last three
    again(writer, true, -1, -7);
    const { letters = [] } = readLetters(writer.finish()) ?? {};
    expect(placesOf(letters)).toEqual([
      [4, 37],
      [9, 38],
      [14, 33],
      [19, 37],
      [3, 28],
    ]);
  });

  it("cuts the empty edge off a shape, and leaves the letter where it was", () => {
    const writer = new LetterWriter().start(50, 50).kind(1).shape(["....", ".##.", "....", "...."]);
    writer.flag(1, true).number("line across", 11).number("line up", -20);
    writer.kind(8).shape(["..", ".#"]).number("column", 30, 1, 50).number("row", 9, 1, 50);
    const { letters = [], shapes = [] } = readLetters(writer.finish()) ?? {};
    expect(shapes.map(rowsOf)).toEqual([["##"]]);
    expect(placesOf(letters)).toEqual([
      [11, 28],
      [30, 7],
    ]);
  });

  it("goes on from the shapes that pages have in common, and passes over a comment", () => {
    const shared = readLetters(
      new LetterWriter().start(0, 0).kind(2).shape(BLOCK).kind(2).shape(BOW).finish(),
    );
    const writer = new LetterWriter().start(50, 50, 2).kind(10).number("comment", 2, 0);
    writer.number("letter", 72, 0, 255).number("letter", 105, 0, 255);
    writer.kind(7).number("earlier", 1, 0, 1).flag(1, true);
    const page = writer.number("line across", 1).number("line up", 0).finish();
    expect(readLetters(page, shared?.shapes)?.letters.map(({ shape }) => rowsOf(shape))).toEqual([
      BOW,
    ]);
    expect(readLetters(page)).toBeUndefined();
  });

  it("refuses what is broken or too large, and is soon done with it", async () => {
    const huge = new LetterWriter().start(0, 0).kind(2).number("width", MOST, 0);
    expect(readLetters(huge.number("height", MOST, 0).finish())).toBeUndefined();
    expect(readLetters(new LetterWriter().start(MOST, MOST).finish())).toBeUndefined();
    expect(readLetters(new LetterWriter().start(9, 9).kind(0).finish())).toBeUndefined();
    expect(readLetters(new LetterWriter().start(9, 9).kind(7).finish())).toBeUndefined();
    await fc.assert(
      fc.property(fc.uint8Array({ maxLength: 300 }), (noise) => {
        readLetters(Uint8Array.from(noise));
      }),
    );
  });
});
