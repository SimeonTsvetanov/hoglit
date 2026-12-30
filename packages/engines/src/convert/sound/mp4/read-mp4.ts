// Reads the lists of an M4B or M4A. The sound itself stays unread: the lists say where every packet lies.
import type { BookFile, Bytes } from "@app/core/contracts";
import { readPart, UnreadableSound } from "../pieces.ts";
import type { SoundPart, Track } from "../track.ts";
import { type Box, findBox, listBoxes, readHead, viewOf } from "./boxes.ts";
import { packetAtUnit, readSampleTable, type SampleTable, unitsBetween } from "./sample-table.ts";
import { firstEntry, readSoundKind, type SoundKind } from "./sound-kind.ts";
import { keptItems } from "./tag-items.ts";

/** The sound of one MP4. */
export interface Mp4Track extends Track {
  /** Units in a second. */
  readonly rate: number;
  readonly table: SampleTable;
  readonly kind: SoundKind;
  /** What a decoder has to know, as it stands in the file. */
  readonly entry: Bytes;
  /** So many units at the beginning are silence of the encoder and are not heard. */
  readonly silence: number;
  /** Where the MP4 begins in the file. */
  readonly base: number;
  /** What it says about itself and we do not write anew. */
  readonly kept: readonly Bytes[];
}

/** The lists of a book of 60 hours have about 40 MB. */
const LARGEST_LISTS = 96 * 1024 * 1024;
const HEAD = 16;

/** Reads the lists of the sound, or says that it is none that we can cut. */
export async function findTrack(file: BookFile, part: SoundPart): Promise<Mp4Track | undefined> {
  const bytes = await readLists(file, part);
  if (bytes === undefined) return undefined;
  const all = { from: 0, to: bytes.length };
  for (const track of listBoxes(bytes, all).filter(({ name }) => name === "trak")) {
    const handler = findBox(bytes, track, "mdia", "hdlr");
    if (handler === undefined || nameAt(bytes, handler.from + 8) !== "soun") continue;
    return readTrack(bytes, track, part.from);
  }
  return undefined;
}

/** Reads the lists of a sound that is known to have some. */
export async function readMp4(
  file: BookFile,
  part: SoundPart,
  onRead: (bytes: number) => void,
): Promise<Mp4Track> {
  const track = await findTrack(file, part);
  if (track === undefined) {
    throw new UnreadableSound({ code: "READER_FILE_DAMAGED", cause: "Its lists cannot be read." });
  }
  onRead(part.to - part.from);
  return track;
}

/** The box with all lists. It stands before the sound or behind it. */
async function readLists(file: BookFile, { from, to }: SoundPart): Promise<Bytes | undefined> {
  let at = from;
  while (at + 8 <= to) {
    const { name, size, length } = readHead(await readPart(file, at, Math.min(at + HEAD, to)));
    if (name === "moov") {
      return size > LARGEST_LISTS ? undefined : readPart(file, at + length, at + size);
    }
    if (size < length) return undefined;
    at += size;
  }
  return undefined;
}

const nameAt = (bytes: Bytes, at: number): string =>
  String.fromCharCode(...bytes.subarray(at, at + 4));

function readTrack(bytes: Bytes, track: Box, base: number): Mp4Track | undefined {
  const lists = findBox(bytes, track, "mdia", "minf", "stbl");
  const header = findBox(bytes, track, "mdia", "mdhd");
  const kinds = lists && findBox(bytes, lists, "stsd");
  if (lists === undefined || header === undefined || kinds === undefined) return undefined;
  // The newer form has longer dates before it.
  const rate = viewOf(bytes).getUint32(header.from + (bytes[header.from] === 1 ? 20 : 12));
  const entry = firstEntry(bytes.subarray(kinds.from, kinds.to));
  const kind = entry && readSoundKind(entry, rate);
  const table = readSampleTable(bytes, lists);
  if (rate === 0 || entry === undefined || kind === undefined || table === undefined) {
    return undefined;
  }
  const silence = silenceOf(bytes, track);
  const { runs, sizes } = table;
  return {
    ...{ rate, table, kind, entry, silence, base },
    kept: keptItems(bytes),
    count: sizes.length,
    packetAt: (seconds) =>
      seconds <= 0 ? 0 : Math.min(sizes.length, packetAtUnit(runs, seconds * rate + silence)),
    secondsOf: (from, to) => unitsBetween(runs, from, to) / rate,
  };
}

/** The "edit list" says from which unit on the sound is heard. An entry for a pause before it has -1 there. */
function silenceOf(bytes: Bytes, track: Box): number {
  const list = findBox(bytes, track, "edts", "elst");
  if (list === undefined || list.to - list.from < 20) return 0;
  const view = viewOf(bytes.subarray(list.from, list.to));
  const isLong = view.getUint8(0) === 1;
  if (isLong && view.byteLength < 28) return 0;
  const start = isLong ? Number(view.getBigInt64(16)) : view.getInt32(12);
  return Math.max(0, start);
}
