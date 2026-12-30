// Makes new files of a recording: one with all its chapters, or one for each of them. No sound is packed anew, so none of it is lost.
import type { BookFile, Recording, Result, SoundBook } from "@app/core/contracts";
import {
  nameChapter,
  type SoundNature,
  type SoundTarget,
  soundTargetsFor,
  TARGET_FORMATS,
} from "@app/core/convert";
import type { Followed } from "../wishes.ts";
import { mp3Packing } from "./mp3/packing.ts";
import { mp4Packing } from "./mp4/packing.ts";
import { fileOfPieces, type Piece, UnreadableSound } from "./pieces.ts";
import { cutTracks, joinCuts, planFiles, secondsIn, wholeChapters } from "./plan-chapters.ts";
import { type MadeCover, makeCover } from "./sound-cover.ts";
import type { Packing, Track } from "./track.ts";
import { zipSounds } from "./zip-sounds.ts";

/** What is in the new file. */
export interface SoundReport {
  /** How many chapters it has, or how many files are in the ZIP. */
  readonly pieces: number;
  readonly cover: MadeCover["how"];
}

/** The new file. It holds nothing of the sound, and reads it from the old one whenever somebody reads it. */
export interface MadeSound {
  readonly file: BookFile & { readonly type: string };
  readonly report: SoundReport;
}

/** Returns the way in which all files of a recording are packed, or nothing when we know none or there are several. */
function packingOf({ parts }: Recording): Packing<Track> | undefined {
  const [type, ...others] = new Set(parts.map(({ mediaType }) => mediaType));
  if (others.length > 0) return undefined;
  // because each packing gets back only the tracks that it has made
  if (type === "audio/mpeg") return mp3Packing as unknown as Packing<Track>;
  if (type === "audio/mp4") return mp4Packing as unknown as Packing<Track>;
  return undefined;
}

/**
 * Finds out what a recording can become. Of an MP3 only the beginning is read for it, and of an M4B its lists.
 *
 * @returns Nothing in the list when its sound is packed in a way that we cannot cut.
 */
export function findSoundTargets(
  file: BookFile,
  { recording, title }: SoundBook,
): Promise<Result<readonly SoundTarget[]>> {
  return answerWith(async () => {
    const nature = await findNature(file, recording, title);
    return nature === undefined ? [] : soundTargetsFor(nature);
  });
}

async function findNature(
  file: BookFile,
  recording: Recording,
  title: string,
): Promise<SoundNature | undefined> {
  const packing = packingOf(recording);
  if (packing === undefined) return undefined;
  const kinds = new Set<string>();
  for (const part of recording.parts) {
    const kind = await packing.findKind(file, part);
    if (kind === undefined) return undefined;
    kinds.add(kind);
  }
  const isOneKind = kinds.size === 1;
  const { length: pieces } = planFiles(recording, title, isOneKind);
  return { packing: packing.name, isOneKind, pieces };
}

/** Turns what cannot be read into an answer. */
async function answerWith<Value>(work: () => Promise<Value>): Promise<Result<Value>> {
  try {
    return { ok: true, value: await work() };
  } catch (cause) {
    if (cause instanceof UnreadableSound) return { ok: false, error: cause.failure };
    throw cause;
  }
}

/** One conversion of a recording. */
interface Work {
  readonly file: BookFile;
  readonly sound: SoundBook;
  readonly target: SoundTarget;
  readonly packing: Packing<Track>;
  /** One for each file of the recording. */
  readonly tracks: readonly Track[];
}

/**
 * Converts a recording.
 *
 * @param target - One of those that `findSoundTargets` has given for it.
 * @returns The new file, `undefined` after a stop, or why the recording cannot be read.
 */
export async function convertSound(
  file: BookFile,
  sound: SoundBook,
  target: SoundTarget,
  { onProgress, signal }: Followed,
): Promise<Result<MadeSound | undefined>> {
  const packing = packingOf(sound.recording);
  if (packing === undefined) throw new Error("There is no way to cut this recording.");
  const isMany = target === "mp3s" || target === "m4as";
  // For the checksums of a ZIP everything is read once more.
  const share = isMany ? 0.5 : 1;
  try {
    return await answerWith(async () => {
      const tracks = await readTracks({ file, sound, packing }, (part) => {
        signal.throwIfAborted();
        onProgress(part * share);
      });
      const work = { file, sound, target, packing, tracks };
      if (!isMany) return makeOne(work);
      return makeMany(work, (part) => {
        signal.throwIfAborted();
        onProgress(share + part * (1 - share));
      });
    });
  } catch (cause) {
    if (signal.aborted) return { ok: true, value: undefined };
    throw cause;
  }
}

async function readTracks(
  { file, sound: { recording }, packing }: Pick<Work, "file" | "sound" | "packing">,
  onProgress: (part: number) => void,
): Promise<readonly Track[]> {
  const all = recording.parts.reduce((sum, { from, to }) => sum + to - from, 0);
  const tracks: Track[] = [];
  let done = 0;
  for (const part of recording.parts) {
    const track = await packing.read(file, part, (bytes) => {
      done += bytes;
      onProgress(Math.min(1, done / all));
    });
    tracks.push(track);
  }
  return tracks;
}

async function makeOne({ file, sound, target, packing, tracks }: Work): Promise<MadeSound> {
  const { title, authors, recording } = sound;
  const cuts = cutTracks(recording, wholeChapters(recording, title), tracks);
  // Counted anew: the lengths in the tags are often a little wrong, and with fifty files that adds up.
  let startsAt = 0;
  const chapters = cuts.map((cut) => {
    const chapter = { title: cut.title, startsAt };
    startsAt += secondsIn(cut);
    return chapter;
  });
  const { picture: cover, how } = await makeCover(sound, "one");
  const about = { title, album: title, authors, cover, place: undefined, chapters };
  const pieces = await packing.write(file, joinCuts(cuts), about);
  return finish({ file, target }, pieces, { pieces: chapters.length, cover: how });
}

async function makeMany(
  { file, sound, target, packing, tracks }: Work,
  onProgress: (part: number) => void,
): Promise<MadeSound> {
  const { title: album, authors, recording } = sound;
  const isOneKind = (await findNature(file, recording, album))?.isOneKind ?? false;
  const cuts = cutTracks(recording, planFiles(recording, album, isOneKind), tracks);
  const { picture: cover, how } = await makeCover(sound, "many");
  const { length: count } = cuts;
  const files = [];
  for (const [at, { title, spans }] of cuts.entries()) {
    const place = { number: at + 1, count };
    const named = title === "" ? `${album} ${String(place.number)}` : title;
    const about = { title: named, album, authors, cover, place, chapters: [] };
    files.push({
      name: nameChapter(title, { ...place, ending: packing.ending }),
      pieces: await packing.write(file, spans, about),
    });
  }
  const pieces = await zipSounds(file, files, onProgress);
  return finish({ file, target }, pieces, { pieces: count, cover: how });
}

function finish(
  { file, target }: Pick<Work, "file" | "target">,
  pieces: readonly Piece[],
  report: SoundReport,
): MadeSound {
  return {
    file: { ...fileOfPieces(file, pieces), type: TARGET_FORMATS[target].mediaType },
    report,
  };
}
