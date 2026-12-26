// From the file to its text: out of its ZIP, and in the encoding that it seems to have, because a plain text cannot say it.
import type { BookFile, Bytes, Result } from "@app/core/contracts";
import {
  decodeText,
  failDamaged,
  failTooLarge,
  findEncoding,
  MOST_TEXT_BYTES,
  openArchive,
} from "@app/engines/books";
import { isUtf8 } from "./knows-plain.ts";

/** Reads the text of a file. It has to be read whole: nothing in it says where a chapter begins. */
export async function readFile(file: BookFile): Promise<Result<string>> {
  const mark = await file.read(0, 4);
  if (!mark.ok) return mark;
  const isZip = mark.value[0] === 0x50 && mark.value[1] === 0x4b && mark.value[2] === 3;
  const bytes = isZip ? await unpackText(file) : await readWhole(file);
  return bytes.ok
    ? { ok: true, value: decodeText(bytes.value, guessEncoding(bytes.value)) }
    : bytes;
}

async function readWhole(file: BookFile): Promise<Result<Bytes>> {
  if (file.size <= MOST_TEXT_BYTES) return file.read(0, file.size);
  return failTooLarge(`The text has ${String(file.size)} bytes.`);
}

async function unpackText(file: BookFile): Promise<Result<Bytes>> {
  const archive = await openArchive(file);
  if (!archive.ok) return archive;
  const path = archive.value.paths.find((one) => /\.(?:txt|sfb|md|markdown)$/i.test(one));
  if (path === undefined) return failDamaged("The archive holds no text.");
  return archive.value.read(path);
}

/** A page can name its encoding near its beginning. */
const NAMED_IN_PAGE = /<meta\b[^>]{0,200}?\bcharset\s*=\s*["']?\s*([\w-]{1,40})/i;
/** So far a browser looks for it too. */
const NAMED_WITHIN = 1024;

/** Finds the encoding: what the file says, else UTF-8 when it is that, else the old one of Cyrillic or of Latin letters. */
export function guessEncoding(bytes: Bytes): string {
  const byMark = findEncoding(bytes);
  if (byMark !== "utf-8") return byMark;
  if (isUtf8(bytes)) return "utf-8";
  const named = NAMED_IN_PAGE.exec(String.fromCharCode(...bytes.subarray(0, NAMED_WITHIN)))?.[1];
  if (named !== undefined && !/^utf/i.test(named)) return named;
  let latin = 0;
  let others = 0;
  for (const byte of bytes) {
    if (byte >= 0xc0) others += 1;
    else if ((byte | 0x20) >= 0x61 && (byte | 0x20) <= 0x7a) latin += 1;
  }
  // Among Latin letters those with an accent are few, and Cyrillic ones all stand where these are.
  return others * 2 > latin ? "windows-1251" : "windows-1252";
}
