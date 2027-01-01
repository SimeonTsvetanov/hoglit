// From the file to its text: out of its ZIP, and in the encoding that it seems to have, because a plain text cannot say it.
import type { BookFile, Bytes, Result } from "@app/core/contracts";
import {
  decodeText,
  failDamaged,
  failTooLarge,
  guessEncoding,
  MOST_TEXT_BYTES,
  openArchive,
} from "@app/engines/books";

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
