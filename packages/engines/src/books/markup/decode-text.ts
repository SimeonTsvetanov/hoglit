// From the bytes of a file in a book to its text.
import type { Bytes } from "@app/core/contracts";

/**
 * The first line of an XML file, when it names an encoding. It can be read before the encoding is known, because it is
 * written in ASCII, which UTF-8 and the old encodings of one byte, such as Windows-1251, have in common.
 */
const NAMED_ENCODING = /^<\?xml[^>]{1,200}?encoding\s*=\s*["']([\w.:-]{1,40})["']/;
/** How far to look for that line. */
const FIRST_LINE_LENGTH = 300;

/**
 * Reads bytes as text. The EPUB standard knows UTF-8 and UTF-16 only, but old Bulgarian files are often in Windows-1251,
 * and say so in their first line.
 *
 * @returns The text. It never throws: what is no character in the encoding becomes "�". A line ends with one "\n", as every
 * reader of XML and of HTML has it, so that the lines of a file from Windows count no more than others.
 *
 * @param encoding - For a part out of the middle of a file: what {@link findEncoding} found at its beginning.
 */
export function decodeText(bytes: Bytes, encoding: string = findEncoding(bytes)): string {
  const text = createDecoder(encoding).decode(bytes);
  return text.replace(/\r\n?/g, "\n").replaceAll("\0", "\ufffd");
}

/** Finds the name of the encoding of an XML file by its beginning. "utf-8" when it says nothing. */
export function findEncoding(bytes: Bytes): string {
  const [first, second] = bytes;
  if (first === 0xff && second === 0xfe) return "utf-16le";
  if (first === 0xfe && second === 0xff) return "utf-16be";
  const start = String.fromCharCode(...bytes.subarray(0, FIRST_LINE_LENGTH));
  const name = NAMED_ENCODING.exec(start)?.[1] ?? "utf-8";
  // Without a mark in front, a first line that can be read here is not in UTF-16, whatever it says.
  return /^utf-?16/i.test(name) ? "utf-8" : name;
}

function createDecoder(encoding: string): TextDecoder {
  try {
    return new TextDecoder(encoding);
  } catch {
    return new TextDecoder(); // because it throws for a name that it does not know, and UTF-8 is the likeliest
  }
}
