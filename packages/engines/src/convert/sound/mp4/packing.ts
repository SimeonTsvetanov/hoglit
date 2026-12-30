// Everything about M4B and M4A, as `make-sound.ts` asks for it.
import type { BookFile } from "@app/core/contracts";
import { asciiOf, uint32 } from "../numbers.ts";
import { type Piece, sizeOfAll } from "../pieces.ts";
import type { AboutSound, Packing, Span } from "../track.ts";
import { box } from "./boxes.ts";
import { writeTitles } from "./chapter-track.ts";
import { findTrack, type Mp4Track, readMp4 } from "./read-mp4.ts";
import { cutRuns, groupPackets, type Run, unitsBetween } from "./sample-table.ts";
import { writeItems } from "./tag-items.ts";
import { type NewFile, writeLists } from "./write-lists.ts";

/** Cuts and joins the packets of an MP4 as they are. */
export const mp4Packing: Packing<Mp4Track> = {
  name: "mp4",
  ending: ".m4a",
  findKind: async (file, part) => (await findTrack(file, part))?.kind.key,
  read: readMp4,
  write: (_file: BookFile, spans, about) => Promise.resolve(writeMp4(spans, about)),
};

function writeMp4(spans: readonly Span<Mp4Track>[], about: AboutSound): readonly Piece[] {
  const [first] = spans;
  if (first === undefined) return [];
  const { track } = first;
  // Behind a cut a few packets from before come along and are not heard, or the sound would begin with a click.
  const early = Math.min(first.from, track.kind.early);
  const heard = first.from === 0 ? track.silence : 0;
  const all = spans.map((span, at) => (at === 0 ? { ...span, from: span.from - early } : span));
  const groups = all.flatMap(({ track: { table, base }, from, to }) =>
    groupPackets(table, from, to).map((group) => ({
      ...group,
      from: base + group.from,
      to: base + group.to,
    })),
  );
  const { chapters } = about;
  const titles = chapters.length > 1 ? writeTitles(chapters) : [];
  const file: NewFile = {
    sound: {
      entry: track.entry,
      rate: track.rate,
      sizes: sizesIn(all),
      runs: joinRuns(
        all.flatMap(({ track: { table }, from, to }) => cutRuns(table.runs, from, to)),
      ),
      groups,
      silence: heard + unitsBetween(track.table.runs, first.from - early, first.from),
    },
    chapters,
    titleSizes: titles.map(({ length }) => length),
    items: writeItems(about, track.kept),
  };
  // One with chapters is a book, one chapter alone is a sound like any other.
  const brand = about.place ? "M4A " : "M4B ";
  const kind = box("ftyp", asciiOf(brand), uint32(0x200), asciiOf(`${brand}mp42isomiso2`));
  const sound: readonly Piece[] = [...groups, ...titles];
  const soundAt = kind.length + writeLists(file, 0).length + SOUND_HEAD;
  const head = [uint32(sizeOfAll(sound) + SOUND_HEAD), asciiOf("mdat")];
  return [kind, writeLists(file, soundAt), ...head, ...sound];
}

const SOUND_HEAD = 8;

function sizesIn(spans: readonly Span<Mp4Track>[]): Uint32Array {
  const sizes = new Uint32Array(spans.reduce((sum, { from, to }) => sum + to - from, 0));
  let at = 0;
  for (const { track, from, to } of spans) {
    sizes.set(track.table.sizes.subarray(from, to), at);
    at += to - from;
  }
  return sizes;
}

/** Puts runs of the same length together. */
function joinRuns(runs: readonly Run[]): readonly Run[] {
  const joined: Run[] = [];
  for (const run of runs) {
    const last = joined.at(-1);
    if (last?.length === run.length) {
      joined[joined.length - 1] = { length: run.length, count: last.count + run.count };
    } else joined.push(run);
  }
  return joined;
}
