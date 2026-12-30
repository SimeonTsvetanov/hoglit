// What the head of a JPEG says about how a reading device will show it.
import { expect, it } from "vitest";
import { readJpegForm } from "./jpeg-form.ts";

/** The head of a JPEG of 16 by 8 points: `frame` is the mark of its kind, 0xc0 the plain one and 0xc2 the one in steps. */
const head = (frame: number, components: number): Uint8Array<ArrayBuffer> => {
  const parts = Array.from({ length: components }, (_, index) => [index + 1, 0x11, 0]).flat();
  return new Uint8Array([
    ...[0xff, 0xd8],
    ...[0xff, frame, 0, 8 + parts.length, 8, 0, 8, 0, 16, components, ...parts],
    ...[0xff, 0xda, 0, 2],
  ]);
};

it("tells a plain picture from one that comes in steps, and one of four inks", () => {
  const [plain, inSteps, ofInks] = [head(0xc0, 3), head(0xc2, 3), head(0xc0, 4)].map(readJpegForm);
  expect(plain).toBeDefined();
  expect(inSteps).toBeDefined();
  expect(ofInks).toBeDefined();
  expect(plain).not.toEqual(inSteps);
  expect(plain).not.toEqual(ofInks);
});

it("does not take another file or half of one for a JPEG", () => {
  expect(readJpegForm(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBeUndefined();
  expect(readJpegForm(head(0xc0, 3).slice(0, 7))).toBeUndefined();
});
