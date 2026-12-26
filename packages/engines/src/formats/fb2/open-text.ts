// From the file to its text: out of its ZIP, in an encoding whose tags can be read byte by byte, and without the pictures, which
// stand behind it and are most of the file.
import type { BookFile, Bytes, Result } from "@app/core/contracts";
import {
  decodeText,
  failDamaged,
  failTooLarge,
  findEncoding,
  openArchive,
} from "@app/engines/books";
import { FB2_LIMITS } from "./limits.ts";

/** Reads as much at once while it looks for the end of the text. */
const BLOCK = 512 * 1024;
/** What the first picture begins with. */
const PICTURE_START = /<(?:[\w-]+:)?binary[\s>]/;
/** A tag that begins at the end of one block and ends in the next one is found in this many characters more. */
const OVERLAP = 100;

/** The text of a book, with everything in front of it. */
export interface BookText {
  /** The file without its ZIP. */
  readonly file: BookFile;
  /** All bytes before the pictures. */
  readonly bytes: Bytes;
  /**
   * The same, each byte as one character, so that a place in it is a place in the file. Tags are written in ASCII, which the encodings of
   * these books have in common.
   */
  readonly characters: string;
  /** The encoding of the letters. */
  readonly encoding: string;
}

/** Opens a file and reads its text. */
export async function openText(given: BookFile): Promise<Result<BookText>> {
  if (given.size > FB2_LIMITS.fileBytes) {
    return failTooLarge(`The file has ${String(given.size)} bytes.`);
  }
  const mark = await given.read(0, 4);
  if (!mark.ok) return mark;
  const [first, second] = mark.value;
  const isZip = first === 0x50 && second === 0x4b;
  const unpacked = isZip ? await unpackFirst(given) : ({ ok: true, value: given } as const);
  if (!unpacked.ok) return unpacked;
  const start = await unpacked.value.read(0, 4);
  if (!start.ok) return start;
  const file = isUtf16(start.value) ? await writeAsUtf8(unpacked.value) : unpacked;
  return file.ok ? readBeforePictures(file.value) : file;
}

/** Takes the book out of its ZIP. The browser keeps the bytes of a `Blob` where it likes, also outside of the memory of the page. */
async function unpackFirst(zip: BookFile): Promise<Result<BookFile>> {
  const archive = await openArchive(zip);
  if (!archive.ok) return archive;
  const path = archive.value.paths.find((one) => /\.fb2$/i.test(one));
  if (path === undefined) return failDamaged("The archive holds no FB2.");
  const bytes = await archive.value.read(path);
  return bytes.ok ? { ok: true, value: fileIn(new Blob([bytes.value])) } : bytes;
}

function fileIn(blob: Blob): BookFile {
  return {
    size: blob.size,
    read: async (from, to) => ({
      ok: true,
      value: new Uint8Array(await blob.slice(from, to).arrayBuffer()),
    }),
  };
}

/** By its mark, or by the "<" with which every XML file begins. */
function isUtf16([first, second]: Bytes): boolean {
  return (
    (first === 0xff && second === 0xfe) ||
    (first === 0xfe && second === 0xff) ||
    (first === 0x3c && second === 0) ||
    (first === 0 && second === 0x3c)
  );
}

/** A few old programs write UTF-16, where no tag can be found byte by byte. */
async function writeAsUtf8(file: BookFile): Promise<Result<BookFile>> {
  if (file.size > FB2_LIMITS.textBytes) return failTooLarge("It is long, and in UTF-16.");
  const bytes = await file.read(0, file.size);
  if (!bytes.ok) return bytes;
  const [first] = bytes.value;
  const text = decodeText(bytes.value, first === 0xfe || first === 0 ? "utf-16be" : "utf-16le");
  // Else its first line would still say that it is in UTF-16.
  return { ok: true, value: fileIn(new Blob([text.replace(/^<\?xml[^>]*>/, "")])) };
}

async function readBeforePictures(file: BookFile): Promise<Result<BookText>> {
  const blocks: Bytes[] = [];
  let characters = "";
  let end = file.size;
  for (let from = 0; from < file.size; from += BLOCK) {
    if (from >= FB2_LIMITS.textBytes) return failTooLarge("Its text is too long.");
    const block = await file.read(from, Math.min(from + BLOCK, file.size));
    if (!block.ok) return block;
    blocks.push(block.value);
    const searched = Math.max(0, characters.length - OVERLAP);
    // Each byte becomes one character, also those that Windows-1252 does not know.
    characters += new TextDecoder("windows-1252").decode(block.value);
    const found = characters.slice(searched).search(PICTURE_START);
    if (found === -1) continue;
    end = searched + found;
    break;
  }
  const bytes = new Uint8Array(await new Blob(blocks).arrayBuffer()).subarray(0, end);
  const encoding = findEncoding(bytes);
  return { ok: true, value: { file, bytes, characters: characters.slice(0, end), encoding } };
}
