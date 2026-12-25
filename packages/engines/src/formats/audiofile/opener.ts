// Opens a recording: reads all that the records of its book will hold.
import {
  type BookFile,
  FIRST_BYTES,
  type Picture,
  type Recording,
  type RecordingChapter,
  type RecordingPart,
  type Result,
  type SoundBook,
  type SoundOpener,
} from "@app/core/contracts";
import { isBundle, openBundle } from "./bundle.ts";
import { failDamaged, failTooLarge } from "./failures.ts";
import { gatherSounds } from "./gather.ts";
import { isZip, SOUND_ENDING } from "./knows-sound.ts";
import { SOUND_LIMITS } from "./limits.ts";
import { readTags, type SoundTags } from "./read-tags.ts";
import { openZip } from "./zip-of-sounds.ts";

/** Opens MP3, M4B, M4A, Opus, Vorbis, FLAC and WAV, one file or several as one book. */
export const soundOpener: SoundOpener = { medium: "audio", open: openSound, gather: gatherSounds };

/** One sound of a book, with its place in the file. */
interface PlacedSound {
  readonly part: RecordingPart;
  readonly name: string;
  readonly tags: SoundTags;
}

async function openSound(file: BookFile): Promise<Result<SoundBook>> {
  if (file.size > SOUND_LIMITS.fileBytes) return failTooLarge(`It has ${String(file.size)} bytes.`);
  const beginning = await file.read(0, FIRST_BYTES);
  if (!beginning.ok) return beginning;
  if (isBundle(beginning.value)) return openGathered(file);
  if (isZip(beginning.value)) return explainZip(file);
  const tags = await readTags(file);
  if (!tags.ok) return tags;
  const { type, seconds, title, album, authors, language, chapters, cover } = tags.value;
  const part = { from: 0, to: file.size, mediaType: type.mediaType, seconds };
  return {
    ok: true,
    value: {
      format: type.format,
      title: title ?? album ?? "",
      authors,
      language,
      cover,
      recording: { seconds, chapters, parts: [part] },
    },
  };
}

async function openGathered(file: BookFile): Promise<Result<SoundBook>> {
  const files = await openBundle(file);
  if (!files.ok) return files;
  const sounds: PlacedSound[] = [];
  let picture: Picture | undefined;
  for (const inside of files.value) {
    const { name, from, size } = inside;
    const pictureType = pictureTypeOf(name);
    if (pictureType !== undefined) {
      // Without its picture a book is still whole: the shelf draws a cover from the title.
      if (size > SOUND_LIMITS.tagBytes) continue;
      const bytes = await inside.read(0, size);
      if (bytes.ok) picture = { bytes: bytes.value, mediaType: pictureType };
      continue;
    }
    const tags = await readTags(inside);
    if (!tags.ok) return tags;
    const { type, seconds } = tags.value;
    const part = { from, to: from + size, mediaType: type.mediaType, seconds };
    sounds.push({ part, name, tags: tags.value });
  }
  return describeSounds(sounds, picture);
}

function pictureTypeOf(name: string): string | undefined {
  const ending = /\.(jpe?g|png|webp)$/i.exec(name)?.[1]?.toLowerCase();
  return ending && `image/${ending === "jpg" ? "jpeg" : ending}`;
}

/** Says why a ZIP is still a ZIP: `gather` makes a bundle of every one that it can open. */
async function explainZip(file: BookFile): Promise<Result<never>> {
  const zip = await openZip(file);
  if (!zip.ok) return zip;
  for (const sound of zip.value.sounds) {
    const tags = await readTags(sound);
    if (!tags.ok) return tags;
  }
  return failDamaged("There is no sound in it, or nobody has gathered it.");
}

function describeSounds(
  sounds: readonly PlacedSound[],
  picture: Picture | undefined,
): Result<SoundBook> {
  const [first] = sounds;
  if (first === undefined) return failDamaged("There is no sound in it.");
  // Often only one of the files says all of it.
  const said = sounds.map(({ tags }) => tags);
  return {
    ok: true,
    value: {
      format: first.tags.type.format,
      title: said.find(({ album }) => album)?.album ?? "",
      authors: said.find(({ authors }) => authors.length > 0)?.authors ?? [],
      language: said.find(({ language }) => language)?.language,
      cover: picture ?? said.find(({ cover }) => cover !== undefined)?.cover,
      recording: joinSounds(sounds),
    },
  };
}

/** Puts the sounds one behind the other. With more marks than a book may have, each file is one chapter. */
function joinSounds(sounds: readonly PlacedSound[]): Recording {
  const titles = titlesOf(sounds);
  const chapters: RecordingChapter[] = [];
  const marks = sounds.reduce((count, { tags }) => count + tags.chapters.length, 0);
  const hasOwnChapters = marks <= SOUND_LIMITS.chapterCount;
  let seconds = 0;
  for (const [at, { tags }] of sounds.entries()) {
    const startsAt = seconds;
    chapters.push(
      ...(hasOwnChapters && tags.chapters.length > 1
        ? tags.chapters.map(({ title, startsAt: own }) => ({ title, startsAt: startsAt + own }))
        : [{ title: titles[at] ?? "", startsAt }]),
    );
    seconds += tags.seconds;
  }
  return { seconds, chapters, parts: sounds.map(({ part }) => part) };
}

/** Each file is a chapter. Its title is that of its tags when they tell the files apart, else its name. */
function titlesOf(sounds: readonly PlacedSound[]): readonly string[] {
  const said = sounds.map(({ tags }) => tags.title?.trim() ?? "");
  if (new Set(said).size === sounds.length && !said.includes("")) return said;
  return sounds.map(({ name }) => name.slice(name.lastIndexOf("/") + 1).replace(SOUND_ENDING, ""));
}
