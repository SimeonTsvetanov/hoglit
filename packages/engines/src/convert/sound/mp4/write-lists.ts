// Writes the box with all lists of an M4B: the sound, the chapters and what the file says about itself. After ISO/IEC 14496-12.
import type { Bytes, RecordingChapter } from "@app/core/contracts";
import { asciiOf, uint16, uint32, uint32List, uint64 } from "../numbers.ts";
import { box, fullBox } from "./boxes.ts";
import {
  CHAPTER_RATE,
  lengthsOf,
  pointToChapters,
  TEXT_KIND,
  textEntry,
  textHeader,
  writeChapterList,
} from "./chapter-track.ts";
import type { Group, Run } from "./sample-table.ts";

/** The sound as it stands in the new file. */
export interface NewSound {
  readonly entry: Bytes;
  /** Units in a second. */
  readonly rate: number;
  readonly sizes: Uint32Array;
  readonly runs: readonly Run[];
  readonly groups: readonly Group[];
  /** So many units at the beginning are not heard. */
  readonly silence: number;
}

/** Everything that the lists are made of. */
export interface NewFile {
  readonly sound: NewSound;
  readonly chapters: readonly RecordingChapter[];
  /** The bytes of the title of each chapter. */
  readonly titleSizes: readonly number[];
  readonly items: Bytes;
}

/** Units in a second for the file as a whole. */
const FILE_RATE = 1000;
const [SOUND, CHAPTERS] = [1, 2];
const LARGEST = 2 ** 32 - 1;
/** Neither turned nor made larger: the usual words for a picture, which every track has to say. */
const MATRIX = [0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].map((value) => uint32(value));
/** "No language", as three letters of five bits. */
const NO_LANGUAGE = 0x55c4;

/**
 * Writes the box.
 *
 * @param soundAt - Where the sound begins in the new file. The box is equally long wherever that is.
 */
export function writeLists(
  { sound, chapters, titleSizes, items }: NewFile,
  soundAt: number,
): Bytes {
  const units = sound.runs.reduce((sum, { count, length }) => sum + count * length, 0);
  const seconds = (units - sound.silence) / sound.rate;
  const length = Math.round(seconds * FILE_RATE);
  const soundBytes = sound.groups.reduce((sum, { from, to }) => sum + to - from, 0);
  const hasChapters = chapters.length > 1;
  const about = box("udta", ...writeChapterList(chapters), items);
  return box(
    "moov",
    writeFileHeader(length, hasChapters ? 3 : 2),
    box(
      "trak",
      writeTrackHeader(SOUND, length),
      writeEdit(length, sound.silence),
      ...(hasChapters ? [pointToChapters(CHAPTERS)] : []),
      writeSoundMedia(sound, units, soundAt),
    ),
    ...(hasChapters
      ? [
          box(
            "trak",
            writeTrackHeader(CHAPTERS, length),
            writeTextMedia(
              { lengths: lengthsOf(chapters, seconds), titleSizes },
              soundAt + soundBytes,
            ),
          ),
        ]
      : []),
    about,
  );
}

function writeFileHeader(length: number, nextTrack: number): Bytes {
  const speed = [uint32(0x10000), uint16(0x100), new Uint8Array(10)];
  const times = [uint32(0), uint32(0), uint32(FILE_RATE), uint32(length)];
  return fullBox("mvhd", {}, ...times, ...speed, ...MATRIX, new Uint8Array(24), uint32(nextTrack));
}

/** The chapters are there but not "on": a player shows them by itself. */
function writeTrackHeader(track: number, length: number): Bytes {
  const isSound = track === SOUND;
  const times = [uint32(0), uint32(0), uint32(track), uint32(0), uint32(length)];
  const loudness = [uint16(0), uint16(isSound ? 1 : 0), uint16(isSound ? 0x100 : 0), uint16(0)];
  return fullBox(
    "tkhd",
    { flags: isSound ? 3 : 2 },
    ...times,
    new Uint8Array(8),
    ...loudness,
    ...MATRIX,
    new Uint8Array(8),
  );
}

const writeEdit = (length: number, silence: number): Bytes =>
  box("edts", fullBox("elst", {}, ...[1, length, silence, 0x10000].map((value) => uint32(value))));

interface Media {
  readonly rate: number;
  readonly units: number;
  readonly handler: Bytes;
  readonly header: Bytes;
  readonly lists: readonly Bytes[];
}

function writeMedia({ rate, units, handler, header, lists }: Media): Bytes {
  // From 27 hours on, the number of units needs eight bytes.
  const isLong = units > LARGEST;
  const write = isLong ? uint64 : uint32;
  const times = [write(0), write(0), uint32(rate), write(units)];
  const language = [uint16(NO_LANGUAGE), uint16(0)];
  // One place for all sound: this file.
  const here = fullBox("dref", {}, uint32(1), fullBox("url ", { flags: 1 }));
  return box(
    "mdia",
    fullBox("mdhd", { version: isLong ? 1 : 0 }, ...times, ...language),
    fullBox("hdlr", {}, uint32(0), handler, new Uint8Array(13)),
    box("minf", header, box("dinf", here), box("stbl", ...lists)),
  );
}

function writeSoundMedia(sound: NewSound, units: number, soundAt: number): Bytes {
  const { entry, rate, sizes, runs, groups } = sound;
  let at = soundAt;
  const places = groups.map(({ from, to }) => {
    const place = at;
    at += to - from;
    return place;
  });
  return writeMedia({
    ...{ rate, units },
    handler: asciiOf("soun"),
    header: fullBox("smhd", {}, uint32(0)),
    lists: [
      fullBox("stsd", {}, uint32(1), entry),
      listBox(
        "stts",
        runs.map(({ count, length }) => [count, length]),
      ),
      listBox("stsc", countInGroups(groups)),
      fullBox("stsz", {}, uint32(0), uint32(sizes.length), uint32List(sizes)),
      listBox(
        "stco",
        places.map((place) => [place]),
      ),
    ],
  });
}

function writeTextMedia(
  {
    lengths,
    titleSizes,
  }: { readonly lengths: readonly number[]; readonly titleSizes: readonly number[] },
  textAt: number,
): Bytes {
  return writeMedia({
    rate: CHAPTER_RATE,
    units: lengths.reduce((sum, length) => sum + length, 0),
    handler: TEXT_KIND,
    header: textHeader(),
    lists: [
      fullBox("stsd", {}, uint32(1), textEntry()),
      listBox(
        "stts",
        lengths.map((length) => [1, length]),
      ),
      listBox("stsc", [[1, lengths.length, 1]]),
      fullBox("stsz", {}, uint32(0), uint32(titleSizes.length), uint32List(titleSizes)),
      listBox("stco", [[textAt]]),
    ],
  });
}

/** A list: how many entries, and then the numbers of each. */
const listBox = (name: string, entries: readonly (readonly number[])[]): Bytes =>
  fullBox(name, {}, uint32(entries.length), uint32List(entries.flat()));

/** Says from which group on each has how many packets. Only a change is written down. */
function countInGroups(groups: readonly Group[]): readonly (readonly number[])[] {
  const entries: (readonly number[])[] = [];
  let before = 0;
  for (const [at, { packets }] of groups.entries()) {
    if (packets === before) continue;
    entries.push([at + 1, packets, 1]);
    before = packets;
  }
  return entries;
}
