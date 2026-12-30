// The formats that a book can be converted into.

/** What a format is, for whoever writes the file or offers it. */
export interface TargetFormat {
  /** How the name of the file ends, with the dot. */
  readonly ending: string;
  readonly mediaType: string;
  /** Whether pictures and a cover go along. */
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
} as const satisfies Readonly<Record<string, TargetFormat>>;

/** A format that a book can be converted into. */
export type Target = keyof typeof TARGET_FORMATS;

/** What a book is made of: text that flows, or pages that are pictures. */
export type BookNature = "text" | "pictures";

const OF_PICTURES: readonly Target[] = ["epub", "kepub", "cbz"];

/** Lists what a book can become. A comic has no text for a text file, and a novel no pages for a comic. */
export function targetsFor(nature: BookNature): readonly Target[] {
  // because `Object.keys` forgets the names it gives
  const all = Object.keys(TARGET_FORMATS) as readonly Target[];
  return nature === "pictures" ? OF_PICTURES : all.filter((target) => target !== "cbz");
}
