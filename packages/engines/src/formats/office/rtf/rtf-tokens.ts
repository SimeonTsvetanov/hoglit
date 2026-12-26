// The signs of an RTF, one after another: groups in braces, words that begin with a "\", and letters.
import type { Bytes } from "@app/core/contracts";

/** One sign of the file. */
export type RtfToken =
  | { readonly kind: "open" }
  | { readonly kind: "close" }
  /** `\fs24` is the word "fs" with the number 24. A sign that is no letter, as in `\~`, is a word of its own. */
  | { readonly kind: "word"; readonly name: string; readonly number: number | undefined }
  /** `\'e0`: one letter by its number in the old encodings. */
  | { readonly kind: "code"; readonly byte: number }
  /** Letters from one place in the file to another. */
  | { readonly kind: "letters"; readonly from: number; readonly to: number }
  /** Bytes of a picture that are written as they are. */
  | { readonly kind: "binary"; readonly from: number; readonly to: number };

const [OPEN, CLOSE, BACKSLASH, QUOTE, SPACE, MINUS] = [0x7b, 0x7d, 0x5c, 0x27, 0x20, 0x2d];
const [LINE_FEED, CARRIAGE_RETURN] = [0x0a, 0x0d];

/** Reads the signs from the beginning to the end. The bytes of a picture are not looked into. */
export function* readTokens(bytes: Bytes): Generator<RtfToken, void> {
  let at = 0;
  while (at < bytes.length) {
    const byte = bytes[at];
    if (byte === OPEN || byte === CLOSE) {
      yield { kind: byte === OPEN ? "open" : "close" };
      at += 1;
    } else if (byte === BACKSLASH) {
      const { token, end } = readWord(bytes, at + 1);
      yield token;
      at = end;
      if (token.kind !== "word" || token.name !== "bin") continue;
      const to = Math.min(bytes.length, at + Math.max(0, token.number ?? 0));
      yield { kind: "binary", from: at, to };
      at = to;
    } else if (byte === LINE_FEED || byte === CARRIAGE_RETURN) at += 1;
    else {
      const from = at;
      while (at < bytes.length && !isSign(bytes[at])) at += 1;
      yield { kind: "letters", from, to: at };
    }
  }
}

const isSign = (byte: number | undefined): boolean =>
  byte === OPEN ||
  byte === CLOSE ||
  byte === BACKSLASH ||
  byte === LINE_FEED ||
  byte === CARRIAGE_RETURN;
const isLetter = (byte = 0): boolean =>
  (byte >= 0x61 && byte <= 0x7a) || (byte >= 0x41 && byte <= 0x5a);
const isDigit = (byte = 0): boolean => byte >= 0x30 && byte <= 0x39;

function readWord(bytes: Bytes, start: number): { readonly token: RtfToken; readonly end: number } {
  const first = bytes[start];
  if (first === QUOTE) {
    const code = Number.parseInt(
      String.fromCharCode(bytes[start + 1] ?? 0, bytes[start + 2] ?? 0),
      16,
    );
    return { token: { kind: "code", byte: Number.isNaN(code) ? 0x3f : code }, end: start + 3 };
  }
  if (!isLetter(first)) {
    const name = String.fromCharCode(first ?? SPACE);
    return { token: { kind: "word", name, number: undefined }, end: start + 1 };
  }
  let at = start;
  while (isLetter(bytes[at])) at += 1;
  const name = String.fromCharCode(...bytes.subarray(start, Math.min(at, start + LONGEST_WORD)));
  const numberAt = at;
  if (bytes[at] === MINUS && isDigit(bytes[at + 1])) at += 1;
  while (isDigit(bytes[at])) at += 1;
  const digits = String.fromCharCode(
    ...bytes.subarray(numberAt, Math.min(at, numberAt + LONGEST_WORD)),
  );
  // One space behind a word only ends it.
  const end = bytes[at] === SPACE ? at + 1 : at;
  return { token: { kind: "word", name, number: digits === "" ? undefined : Number(digits) }, end };
}

/** The standard allows 32 letters. In a wrong file a word can be as long as the file. */
const LONGEST_WORD = 40;
