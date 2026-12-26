import { expect, it } from "vitest";
import { findPictureType } from "./picture-type.ts";

const bytesOf = (text: string): Uint8Array<ArrayBuffer> =>
  Uint8Array.from(text, (letter) => letter.charCodeAt(0));

it.each([
  ["\xff\xd8\xff\xe0", "image/jpeg"],
  ["\x89PNG\r\n\x1a\n", "image/png"],
  ["GIF89a", "image/gif"],
  ["RIFF\0\0\0\0WEBPVP8 ", "image/webp"],
  ["\0\0\0\x20ftypavif", "image/avif"],
  ["BM\x01\0\0\0\0\0\0\0", "image/bmp"],
  ['<?xml version="1.0"?>\n<!-- a pen -->\n<svg width="1">', "image/svg+xml"],
  ["<html><svg>", undefined],
  ["", undefined],
])("tells %j by its first bytes", (beginning, type) => {
  expect(findPictureType(bytesOf(beginning))).toBe(type);
});
