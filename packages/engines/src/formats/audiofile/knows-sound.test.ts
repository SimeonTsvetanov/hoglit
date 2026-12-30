// Which files are recordings, by their first bytes alone. What is in them is tried in opener.test.ts.
import type { Bytes } from "@app/core/contracts";
import { makeWav, packZip, readBook } from "@app/samples";
import { describe, expect, it } from "vitest";
import { knowsSound } from "./knows-sound.ts";
import { soundTypeOf } from "./sound-types.ts";

/** Each character is one byte. */
const bytesOf = (text: string): Bytes => Uint8Array.from(text, (letter) => letter.charCodeAt(0));

describe("a sound", () => {
  it.each([
    ["mp3", "ID3\x04\x00"],
    ["mp3", "\xff\xfb\x90"],
    ["m4b", "\0\0\0\x1cftypM4B "],
    ["m4a", "\0\0\0\x1cftypisom"],
    ["m4a", "\0\0\0\x18ftypM4A\0\0\0\0\0"], // as the recordings of LibriVox begin
    ["opus", "OggS\0\x02......................OpusHead"],
    ["ogg", "OggS\0\x02......................\x01vorbis"],
    ["flac", "fLaC\0"],
    ["wav", "RIFF\x24\0\0\0WAVEfmt "],
  ])("is %s when it begins with %j", (format, beginning) => {
    expect(soundTypeOf(bytesOf(beginning))?.format).toBe(format);
  });
});

describe("no recording", () => {
  it.each([
    ["a picture in the same wrapping as an M4B", bytesOf("\0\0\0\x1cftypavif")],
    ["a locked Audible file", bytesOf("\0\0\0\x1cftypaax ")],
    ["a text", bytesOf("Dear reader")],
    ["an EPUB", readBook("alice")],
    ["a ZIP of pictures", packZip(new Map([["001.jpg", Uint8Array.of(1)]]))],
  ])("is %s", (_, bytes) => {
    expect(knowsSound(bytes)).toBe(false);
  });
});

it("a ZIP is one when its first file is a sound, also in a folder", () => {
  expect(knowsSound(packZip(new Map([["Alice/01.WAV", makeWav(1)]])))).toBe(true);
});
