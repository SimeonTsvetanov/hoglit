// What one sound file says about itself. This is the only file that knows the package `music-metadata`.
import {
  type BookFile,
  FIRST_BYTES,
  type Picture,
  type RecordingChapter,
  type Result,
} from "@app/core/contracts";
import { type IAudioMetadata, type IOptions, parseBlob, selectCover } from "music-metadata";
import { failDamaged, failLocked, failWith } from "./failures.ts";
import { readAsBlob } from "./file-as-blob.ts";
import { SOUND_LIMITS } from "./limits.ts";
import { type SoundType, soundTypeOf } from "./sound-types.ts";

/** One sound file. */
export interface SoundTags {
  readonly type: SoundType;
  /** Above 0. */
  readonly seconds: number;
  readonly title: string | undefined;
  /** The name of what it is a part of: of an audiobook, the title of the book. */
  readonly album: string | undefined;
  readonly authors: readonly string[];
  readonly language: string | undefined;
  readonly disc: number | undefined;
  readonly track: number | undefined;
  /** In the order of the file, with the seconds of this file before each. */
  readonly chapters: readonly RecordingChapter[];
  readonly cover: Picture | undefined;
}

const OPTIONS: IOptions = {
  includeChapters: true,
  maxChapterCount: SOUND_LIMITS.chapterCount,
  maxMemoryAllocation: SOUND_LIMITS.tagBytes,
  // Old tags at the end of a file. A file out of a ZIP would have to be unpacked to its end for them.
  skipPostHeaders: true,
};

/** Reads the tags. Only the parts of the file that hold them are read, and the sound itself only when nothing says its length. */
export async function readTags(file: BookFile): Promise<Result<SoundTags>> {
  const beginning = await file.read(0, FIRST_BYTES);
  if (!beginning.ok) return beginning;
  const type = soundTypeOf(beginning.value);
  if (type === undefined) return failDamaged("It does not begin like a sound file.");
  try {
    let said = await parseBlob(readAsBlob(file), OPTIONS);
    if (!isLength(said.format.duration)) {
      said = await parseBlob(readAsBlob(file), { ...OPTIONS, duration: true });
    }
    if (/^(?:drms|enca)/i.test(said.format.codec ?? "")) return failLocked(said.format.codec);
    const seconds = said.format.duration;
    if (!isLength(seconds)) return failDamaged("Nothing in it says how long it is.");
    return {
      ok: true,
      value: { type, seconds, ...describe(said), chapters: chaptersOf(said, seconds) },
    };
  } catch (cause) {
    return failWith(cause);
  }
}

function isLength(seconds: number | undefined): seconds is number {
  return seconds !== undefined && Number.isFinite(seconds) && seconds > 0;
}

function describe({ common }: IAudioMetadata): Omit<SoundTags, "type" | "seconds" | "chapters"> {
  const picture = selectCover(common.picture);
  return {
    title: common.title,
    album: common.album,
    // In an audiobook the artist of the album is the author, and the artist of a part is often who reads it.
    authors: common.albumArtist ? [common.albumArtist] : (common.artists ?? listOf(common.artist)),
    language: common.language,
    disc: common.discNumber,
    track: common.trackNumber,
    cover:
      picture === null
        ? undefined
        : { bytes: new Uint8Array(picture.data), mediaType: mediaTypeOf(picture.format) },
  };
}

const listOf = (name: string | undefined): readonly string[] => (name ? [name] : []);

/** Old tags say "image/jpg", and some only "JPG". */
function mediaTypeOf(said: string): string {
  const name = said.toLowerCase().replace(/^image\//, "");
  return `image/${name === "jpg" ? "jpeg" : name}`;
}

/** Puts the chapters in order, and leaves out those that begin behind the end or where another one begins. */
function chaptersOf({ common }: IAudioMetadata, seconds: number): readonly RecordingChapter[] {
  const chapters = (common.chapters ?? [])
    .map(({ title, start, timeScale = 1 }) => ({ title, startsAt: start / timeScale }))
    .filter(({ startsAt }) => Number.isFinite(startsAt) && startsAt >= 0 && startsAt < seconds)
    .toSorted((a, b) => a.startsAt - b.startsAt);
  return chapters.filter(({ startsAt }, at) => startsAt !== chapters[at - 1]?.startsAt);
}
