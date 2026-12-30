// The formats that a book can be converted into.

/** What a format is, for whoever writes the file or offers it. */
export interface TargetFormat {
  /** How the name of the file ends, with the dot. */
  readonly ending: string;
  readonly mediaType: string;
  /** Whether pictures go along that can be repaired. A recording has only its cover, which is always made right. */
  readonly hasPictures: boolean;
}

/**
 * Every format, in the order in which they are offered: first those that a reading device opens.
 *
 * @remarks
 * Not here: MOBI, which Amazon has taken from nobody since 2023; KFX, which only Amazon can write; and AZW3 and PDF, which
 * come later (docs/adr/004-how-a-book-is-converted.md).
 */
export const TARGET_FORMATS = {
  epub: { ending: ".epub", mediaType: "application/epub+zip", hasPictures: true },
  // Only by this double ending does a Kobo use its own, quicker reader.
  kepub: { ending: ".kepub.epub", mediaType: "application/epub+zip", hasPictures: true },
  fb2: { ending: ".fb2", mediaType: "application/x-fictionbook+xml", hasPictures: true },
  docx: {
    ending: ".docx",
    mediaType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    hasPictures: true,
  },
  cbz: { ending: ".cbz", mediaType: "application/vnd.comicbook+zip", hasPictures: true },
  html: { ending: ".html", mediaType: "text/html", hasPictures: true },
  txt: { ending: ".txt", mediaType: "text/plain", hasPictures: false },
  md: { ending: ".md", mediaType: "text/markdown", hasPictures: false },
  // Recordings. The sound itself is never made anew, so nothing of it is lost: docs/adr/004-how-a-book-is-converted.md.
  m4b: { ending: ".m4b", mediaType: "audio/mp4", hasPictures: false },
  m4as: { ending: ".zip", mediaType: "application/zip", hasPictures: false },
  mp3: { ending: ".mp3", mediaType: "audio/mpeg", hasPictures: false },
  mp3s: { ending: ".zip", mediaType: "application/zip", hasPictures: false },
} as const satisfies Readonly<Record<string, TargetFormat>>;

/** A format that a book can be converted into. */
export type Target = keyof typeof TARGET_FORMATS;

/** A format for a recording: one file with chapters, or, with an "s", a ZIP with a file for each of them. */
export type SoundTarget = Extract<Target, "m4b" | "m4as" | "mp3" | "mp3s">;

/** A format for a book with pages. */
export type PageTarget = Exclude<Target, SoundTarget>;

/** What a book is made of: text that flows, or pages that are pictures. */
export type BookNature = "text" | "pictures";

const OF_SOUND: readonly Target[] = ["m4b", "m4as", "mp3", "mp3s"] satisfies readonly SoundTarget[];
const OF_PICTURES: readonly PageTarget[] = ["epub", "kepub", "cbz"];

/** Whether a format is one for recordings. */
export const isSoundTarget = (target: Target): target is SoundTarget => OF_SOUND.includes(target);

/** Lists what a book can become. A comic has no text for a text file, and a novel no pages for a comic. */
export function targetsFor(nature: BookNature): readonly PageTarget[] {
  // because `Object.keys` forgets the names it gives
  const all = Object.keys(TARGET_FORMATS) as readonly Target[];
  return nature === "pictures"
    ? OF_PICTURES
    : all.filter((target): target is PageTarget => !isSoundTarget(target) && target !== "cbz");
}

/** What a recording is, as far as its new form depends on it. */
export interface SoundNature {
  /** How its sound is packed: as in an MP3, or as in an M4B. */
  readonly packing: "mp3" | "mp4";
  /** Whether all its files are of one kind, or one player could not play them as one file. */
  readonly isOneKind: boolean;
  /** How many files it would be with one for each chapter. */
  readonly pieces: number;
}

/**
 * Lists what a recording can become without losing any of its sound: one file, and one for each chapter.
 *
 * @remarks
 * An MP3 never becomes an M4B, nor the other way round: the sound would have to be packed anew, and each time some of it is lost.
 */
export function soundTargetsFor({
  packing,
  isOneKind,
  pieces,
}: SoundNature): readonly SoundTarget[] {
  const [one, many] = packing === "mp3" ? (["mp3", "mp3s"] as const) : (["m4b", "m4as"] as const);
  return [...(isOneKind ? [one] : []), ...(pieces > 1 ? [many] : [])];
}
