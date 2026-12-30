// The chapters of an M4B, in the two ways that players know. Apple reads a track of texts, one for each chapter, to which the sound points;
// many others read a list by Nero. The stub of the track is that of ffmpeg.
import type { Bytes, RecordingChapter } from "@app/core/contracts";
import { joinBytes } from "@app/engines/books";
import { asciiOf, uint16, uint32, uint64 } from "../numbers.ts";
import { box, fullBox } from "./boxes.ts";

/** The number of entries has one byte in the list of Nero. With more, only the track is written: half a list is worse than none. */
const MOST_IN_LIST = 255;
const LONGEST_TITLE = 255;
/** Units in a second: a chapter needs no finer time. */
export const CHAPTER_RATE = 1000;

/** Writes the list of Nero, or nothing. */
export function writeChapterList(chapters: readonly RecordingChapter[]): readonly Bytes[] {
  if (chapters.length < 2 || chapters.length > MOST_IN_LIST) return [];
  const entries = chapters.flatMap(({ title, startsAt }) => {
    const name = cutTitle(title);
    // Counted in steps of 100 nanoseconds.
    return [uint64(startsAt * 10_000_000), Uint8Array.of(name.length), name];
  });
  const count = Uint8Array.of(chapters.length);
  return [fullBox("chpl", { version: 1 }, uint32(0), count, ...entries)];
}

/** Cuts a title at the end of a letter: one of Cyrillic has two bytes. */
function cutTitle(title: string): Bytes {
  const encoder = new TextEncoder();
  let letters = Array.from(title);
  while (encoder.encode(letters.join("")).length > LONGEST_TITLE) letters = letters.slice(0, -1);
  return encoder.encode(letters.join(""));
}

/** Writes the texts of the track. They stand behind the sound. */
export function writeTitles(chapters: readonly RecordingChapter[]): readonly Bytes[] {
  return chapters.map(({ title }) => {
    const name = new TextEncoder().encode(title);
    const isUtf8 = box("encd", uint32(0x0100));
    return joinBytes([uint16(name.length), name, isUtf8]);
  });
}

/** How long each chapter is, in {@link CHAPTER_RATE}. */
export function lengthsOf(
  chapters: readonly RecordingChapter[],
  seconds: number,
): readonly number[] {
  const starts = [...chapters.map(({ startsAt }) => startsAt), seconds];
  const units = starts.map((start) => Math.round(start * CHAPTER_RATE));
  return units.slice(1).map((end, at) => Math.max(0, end - (units[at] ?? 0)));
}

/** An entry that says "text", with a window, a colour and a font that nobody uses. */
export const textEntry = (): Bytes => {
  const look = new Uint8Array(30);
  look[3] = 1;
  look[23] = 1;
  const fonts = box("ftab", uint16(1), uint16(1), Uint8Array.of(0));
  return box("text", new Uint8Array(6), uint16(1), look, fonts);
};

/** The header of a track of texts. */
export const textHeader = (): Bytes => {
  const colours = [0x40, 0x8000, 0x8000, 0x8000, 0, 0].map((value) => uint16(value));
  const matrix = [0, 0, 0, 1, 0, 0, 0, 0x4000].map((value) => uint32(value));
  return box("gmhd", fullBox("gmin", {}, ...colours), box("text", uint16(1), ...matrix, uint16(0)));
};

/** Says of a track of sound where its chapters are. */
export const pointToChapters = (track: number): Bytes => box("tref", box("chap", uint32(track)));

/** How an MP4 calls a track of text. */
export const TEXT_KIND = asciiOf("text");
