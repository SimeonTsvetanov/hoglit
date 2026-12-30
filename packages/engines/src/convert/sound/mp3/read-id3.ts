// What an MP3 says about itself and we do not write anew, such as who reads it. Only short texts are taken along.
import type { BookFile, Bytes } from "@app/core/contracts";
import { readPart } from "../pieces.ts";
import type { SoundPart } from "../track.ts";
import { readSevenBits } from "./read-mp3.ts";

/** Who composed or reads it, the year in both versions, the kind, the publisher, the language and the rights. */
const KEPT = new Set(["TCOM", "TYER", "TDRC", "TCON", "TPUB", "TLAN", "TCOP"]);
const HEAD = 10;
const LONGEST = 4096;
/** A tag has about twenty parts. */
const MOST_PARTS = 500;
/** By the first byte of a text. */
const LETTERS = ["windows-1252", "utf-16", "utf-16be", "utf-8"];

/** Reads them from the first tag of the file. One in an old or rare form gives nothing: then the new file only says less. */
export async function readKeptTexts(
  file: BookFile,
  { from, to }: SoundPart,
): Promise<ReadonlyMap<string, string>> {
  const texts = new Map<string, string>();
  if (to - from < HEAD) return texts;
  const head = await readPart(file, from, from + HEAD);
  const [version = 0, , flags = 0] = head.subarray(3);
  if (head[0] !== 0x49 || head[1] !== 0x44 || (version !== 3 && version !== 4) || flags !== 0) {
    return texts;
  }
  const end = Math.min(to, from + HEAD + readSevenBits(head.subarray(6)));
  let at = from + HEAD;
  for (let part = 0; part < MOST_PARTS && at + HEAD < end; part += 1) {
    const bytes = await readPart(file, at, at + HEAD);
    const id = new TextDecoder("latin1").decode(bytes.subarray(0, 4));
    if (!/^[A-Z\d]{4}$/.test(id)) break;
    const size = version === 4 ? readSevenBits(bytes.subarray(4, 8)) : readNumber(bytes);
    if (KEPT.has(id) && size > 1 && size <= LONGEST && bytes[9] === 0) {
      const text = readText(await readPart(file, at + HEAD, at + HEAD + size));
      if (text !== "") {
        texts.set(id === "TDRC" ? "TYER" : id, id === "TDRC" ? text.slice(0, 4) : text);
      }
    }
    at += HEAD + size;
  }
  return texts;
}

const readNumber = (bytes: Bytes): number =>
  new DataView(bytes.buffer, bytes.byteOffset).getUint32(4);

function readText(bytes: Bytes): string {
  const letters = LETTERS[bytes[0] ?? 0];
  if (letters === undefined) return "";
  // Several values stand behind each other with a zero between them.
  return new TextDecoder(letters)
    .decode(bytes.subarray(1))
    .split("\0")
    .filter((value) => value !== "")
    .join(", ");
}
