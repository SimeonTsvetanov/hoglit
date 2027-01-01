// The encoding of a text or a page that does not say it, as most old files do not.
import type { Bytes } from "@app/core/contracts";
import { findEncoding } from "./decode-text.ts";

/** A page can name its encoding near its beginning. */
const NAMED_IN_PAGE = /<meta\b[^>]{0,200}?\bcharset\s*=\s*["']?\s*([\w-]{1,40})/i;
/** So far a browser looks for it too. */
const NAMED_WITHIN = 1024;

/**
 * Finds the encoding of a text that may say nothing of it: what the file says, else UTF-8 when it is that, else an old one.
 *
 * @param old - The old encoding of the whole book, when the book says it. Without it the letters tell Cyrillic from Latin.
 */
export function guessEncoding(bytes: Bytes, old?: string): string {
  const byMark = findEncoding(bytes);
  if (byMark !== "utf-8") return byMark;
  if (isUtf8(bytes)) return "utf-8";
  const named = NAMED_IN_PAGE.exec(String.fromCharCode(...bytes.subarray(0, NAMED_WITHIN)))?.[1];
  if (named !== undefined && !/^utf/i.test(named)) return named;
  if (old !== undefined) return old;
  return isCyrillic(bytes) ? "windows-1251" : "windows-1252";
}

/**
 * Cyrillic letters stand side by side, and a Latin one with an accent mostly stands alone. So the marks of a page, which are Latin,
 * do not count, however many there are.
 */
function isCyrillic(bytes: Bytes): boolean {
  let others = 0;
  let joined = 0;
  let before = 0;
  for (const byte of bytes) {
    if (byte >= 0xc0) {
      others += 1;
      if (before >= 0xc0) joined += 1;
    }
    before = byte;
  }
  return joined * 3 > others;
}

/** Says whether bytes are UTF-8. The last letter may be cut. */
function isUtf8(bytes: Bytes): boolean {
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(bytes, { stream: true });
    return true;
  } catch {
    return false; // because it throws at the first byte that is none
  }
}
