// The files that are no mystery although no engine opens them: those of a later wave, and those that the app will never
// open. Which are which: docs/DECISIONS.md, P10. Asked only after every engine has said no, so the row of a format does no harm
// on the day its engine is there.
import { type BookFile, FIRST_BYTES, type Failure, type Result } from "@app/core/contracts";

/** A format that can be told by the beginning of a file. */
interface KnownFormat {
  /** What the reader is told. */
  readonly name: string;
  /** Tells whether a file is one. It gets the first {@link FIRST_BYTES}, each byte as the character with its number. */
  readonly fits: (beginning: string) => boolean;
}

/** What a comic begins with: a page, which is a picture, or the file that many programs put before the pages. */
const COMIC_NAME = /\.(?:avif|gif|jpe?g|png|webp)$|(?:^|\/)ComicInfo\.xml$/i;

/** The mark of UTF-8 and a line of XML can stand before it. */
const HTML_START = /^(?:\xef\xbb\xbf)?\s*(?:<\?xml[^>]*>\s*)?<(?:!doctype\s+)?html\b/i;

/** Stands before every file in a ZIP. */
const ZIP_MARK = "PK\x03\x04";

/**
 * The bytes from the mark to the name of the file. In those from 26 to 30 stand the lengths of the name and of what follows
 * it.
 */
const ZIP_HEADER = 30;

const beginsWith =
  (mark: string, at = 0) =>
  (beginning: string): boolean =>
    beginning.startsWith(mark, at);

const beginsWithOneOf =
  (...marks: readonly string[]) =>
  (beginning: string): boolean =>
    marks.some((mark) => beginning.startsWith(mark));

/** The name of the first file in a ZIP that is not a folder; empty for what is no ZIP. */
function firstNameInZip(beginning: string): string {
  let at = 0;
  while (beginning.startsWith(ZIP_MARK, at)) {
    const lengthAt = (place: number): number =>
      beginning.charCodeAt(at + place) + 256 * beginning.charCodeAt(at + place + 1);
    const from = at + ZIP_HEADER;
    const name = beginning.slice(from, from + lengthAt(26));
    if (!name.endsWith("/")) return name;
    // A folder has no bytes of its own, so the next file begins right behind its name.
    at = from + lengthAt(26) + lengthAt(28);
  }
  return "";
}

/** Whether a ZIP has a file near its beginning whose name, or name and content, begins with this. */
const isZipWith =
  (start: string) =>
  (beginning: string): boolean =>
    beginning.startsWith(ZIP_MARK) &&
    beginning
      .split(ZIP_MARK)
      .some((entry) => entry.startsWith(start, ZIP_HEADER - ZIP_MARK.length));

/**
 * What an engine of a later wave will open (docs/architecture/modules.mjs). Plain text, Markdown and SFB are missing:
 * nothing at their beginning tells them from any other text.
 */
const LATER: readonly KnownFormat[] = [
  // Some programs write a line of their own before the mark, and every PDF reader looks for it in the first kilobyte.
  { name: "PDF", fits: (beginning) => beginning.slice(0, 1024).includes("%PDF-") },
  { name: "MOBI/AZW3", fits: beginsWith("BOOKMOBI", 60) },
  { name: "FB2", fits: (beginning) => beginning.includes("<FictionBook") },
  { name: "FB2", fits: (beginning) => /\.fb2$/i.test(firstNameInZip(beginning)) },
  { name: "DOCX", fits: isZipWith("word/") },
  { name: "ODT", fits: isZipWith("mimetypeapplication/vnd.oasis.opendocument.text") },
  { name: "RTF", fits: beginsWith("{\\rtf") },
  { name: "HTML", fits: (beginning) => HTML_START.test(beginning) },
  { name: "CBZ", fits: (beginning) => COMIC_NAME.test(firstNameInZip(beginning)) },
  { name: "CBR (RAR)", fits: beginsWith("Rar!\x1a\x07") },
  { name: "CB7 (7z)", fits: beginsWith("7z\xbc\xaf\x27\x1c") },
  {
    name: "CBT",
    // A tar begins with the name of its first file, filled up with zeros.
    fits: (beginning) =>
      beginning.startsWith("ustar", 257) && COMIC_NAME.test(beginning.split("\0", 1)[0] ?? ""),
  },
  // With tags in one of their three versions, or at once with the sound.
  { name: "MP3", fits: beginsWithOneOf("ID3\x02", "ID3\x03", "ID3\x04") },
  { name: "MP3", fits: beginsWithOneOf("\xff\xf2", "\xff\xf3", "\xff\xfa", "\xff\xfb") },
  { name: "M4A/M4B", fits: (beginning) => /^.{4}ftypM4[AB] /s.test(beginning) },
  { name: "Ogg", fits: beginsWith("OggS") },
  { name: "FLAC", fits: beginsWith("fLaC") },
  { name: "WAV", fits: (beginning) => /^RIFF.{4}WAVE/s.test(beginning) },
];

/** What the app will not open (docs/DECISIONS.md, P10). */
const NEVER: readonly KnownFormat[] = [
  { name: "DjVu", fits: beginsWith("AT&TFORM") },
  { name: "KFX", fits: beginsWithOneOf("CONT\x01\0", "CONT\x02\0", "\xeaDRMION\xee") },
  { name: "LIT", fits: beginsWith("ITOLITLS") },
  { name: "CHM", fits: beginsWith("ITSF") },
  { name: "PDB", fits: (beginning) => /^.{60}(?:TEXtREAd|PNRdPPrs|zTXTGPlm)/s.test(beginning) },
  { name: "Audible", fits: (beginning) => /^.{4}(?:ftypaax|\x57\x90\x75\x36)/s.test(beginning) },
  { name: "WMA", fits: beginsWith("\x30\x26\xb2\x75\x8e\x66\xcf\x11") },
  { name: "AMR", fits: beginsWith("#!AMR") },
];

/**
 * Says why a file that no engine knows is refused: `FORMAT_LATER` or `FORMAT_NOT_TAKEN` with the name of its format, else
 * `FORMAT_UNKNOWN`. When the file cannot be read, it says that.
 */
export async function refuseUnknown(file: BookFile): Promise<Result<never>> {
  const firstBytes = await file.read(0, FIRST_BYTES);
  if (!firstBytes.ok) return firstBytes;
  return { ok: false, error: nameRefusal(String.fromCharCode(...firstBytes.value)) };
}

function nameRefusal(beginning: string): Failure {
  const nameIn = (formats: readonly KnownFormat[]): string | undefined =>
    formats.find(({ fits }) => fits(beginning))?.name;
  const later = nameIn(LATER);
  if (later !== undefined) return { code: "FORMAT_LATER", values: { format: later } };
  const never = nameIn(NEVER);
  if (never !== undefined) return { code: "FORMAT_NOT_TAKEN", values: { format: never } };
  return { code: "FORMAT_UNKNOWN" };
}
