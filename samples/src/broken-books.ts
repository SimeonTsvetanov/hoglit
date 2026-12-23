// Books that must not open, each made from a sound one, so that the only thing wrong with it is the one it stands for.
import type { Files } from "./files.ts";
import { packBook } from "./pack-book.ts";

/** Returns the first half of a book, as a broken download leaves it. The list of its files stood at the end. */
export function cutInHalf(files: Files): Uint8Array<ArrayBuffer> {
  const book = packBook(files);
  return book.slice(0, Math.floor(book.length / 2));
}

/** Returns a sound archive in which the file that lists the parts of the book is missing. */
export function losePackage(files: Files): Uint8Array<ArrayBuffer> {
  return packBook(new Map([...files].filter(([path]) => !path.endsWith(".opf"))));
}

/**
 * Returns a book that looks locked: it says that its chapters are encrypted, and they are noise.
 *
 * @remarks
 * Nothing is protected here: there is no key, and no text behind the noise. The two marks are those of the EPUB standard:
 * `encryption.xml` names every locked file, and `rights.xml` says that somebody decides who may read. The noise is a count
 * of its own, because a random one would be another book at each run.
 */
export function lookLocked(files: Files): Uint8Array<ArrayBuffer> {
  const chapters = [...files.keys()].filter((path) => /\/chapter-\d+\.xhtml$/.test(path));
  const encode = (text: string): Uint8Array<ArrayBuffer> => new TextEncoder().encode(text);
  return packBook(
    new Map([
      ...files,
      ...chapters.map((path) => [path, Uint8Array.from({ length: 4096 }, makeNoise)] as const),
      ["META-INF/encryption.xml", encode(writeEncryption(chapters))],
      ["META-INF/rights.xml", encode("<rights>Nothing is protected here.</rights>\n")],
    ]),
  );
}

function makeNoise(_: unknown, index: number): number {
  return (index * index * 31 + index * 7) % 251;
}

function writeEncryption(paths: readonly string[]): string {
  const files = paths.map(
    (path) => `  <enc:EncryptedData>
    <enc:EncryptionMethod Algorithm="http://www.w3.org/2001/04/xmlenc#aes128-cbc"/>
    <enc:CipherData>
      <enc:CipherReference URI="${path}"/>
    </enc:CipherData>
  </enc:EncryptedData>
`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?>
<encryption xmlns="urn:oasis:names:tc:opendocument:xmlns:container" xmlns:enc="http://www.w3.org/2001/04/xmlenc#">
${files.join("")}</encryption>
`;
}
