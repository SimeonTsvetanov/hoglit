// Makes a CHM for a test: the list of its files, what the book says of itself, and its pages, as they are or packed.
import { type Bytes, fillPlaces, joinAll, little, padTo } from "../little-numbers.ts";
import { FRAME, packLzx } from "./pack-lzx.ts";

/** What a made CHM holds. */
export interface ChmParts {
  /** The files by their paths, such as "pages/a.htm". */
  readonly files?: Readonly<Record<string, string | Uint8Array>>;
  readonly title?: string | Uint8Array;
  /** The path of the list of contents. */
  readonly contents?: string;
  /** The path of the first page. */
  readonly first?: string;
  /** The number of its language: 0x409 is English, and 0x402 Bulgarian. */
  readonly locale?: number;
  /** Whether the files stand as they are. Else they are packed, as in nearly every CHM. */
  readonly isStored?: boolean;
  /** The version of the format. The second one does not say where the files begin. */
  readonly version?: 2 | 3;
}

const STORE = "::DataSpace/Storage/MSCompressed/";
const TABLE = `${STORE}Transform/{7FC28940-9D31-11D0-9B27-00A0C91E9C7C}/InstanceData/ResetTable`;
/** So many bytes stand for themselves in the packed part. */
const RUN = 3 * FRAME;
const PIECE = 512;

const SEA = {
  "toc.hhc":
    '<ul><li><object type="text/sitemap"><param name="Name" value="One"><param name="Local" value="a.htm"></object></ul>',
  "a.htm": "<html><body><h1>One</h1><p>There was a sea.</p></body></html>",
};

/** A file in the list: in which part it is, where, and how long. */
type Entry = readonly [name: string, part: number, from: number, length: number];

/** Makes a CHM. Without files it is a short book about the sea. */
export function makeChm({
  files = SEA,
  title = "The sea",
  contents = "toc.hhc",
  first = "a.htm",
  locale = 0x409,
  isStored = false,
  version = 3,
}: ChmParts = {}): Bytes {
  const system = joinAll(
    little(version),
    say(4, little(locale, 36)),
    say(0, encode(`${contents}\0`)),
    say(2, encode(`${first}\0`)),
    say(3, joinAll(typeof title === "string" ? encode(title) : title, encode("\0"))),
  );
  const book = layOut(Object.entries(files).map(([path, file]) => [`/${path}`, toBytes(file)]));
  const own = isStored ? [] : describePacking(book.bytes);
  const stored = layOut([
    ["/#SYSTEM", system],
    ...own,
    ...(isStored
      ? Object.entries(files).map(([path, file]) => [`/${path}`, toBytes(file)] as const)
      : []),
  ]);
  const packed = isStored
    ? []
    : book.entries.map(([name, , from, length]): Entry => [name, 1, from, length]);
  const list = writeList([...stored.entries, ...packed]);
  return joinAll(writeHeader(version, locale, list.length), list, stored.bytes);
}

const encode = (text: string): Bytes => new TextEncoder().encode(text);
const toBytes = (file: string | Uint8Array): Uint8Array =>
  typeof file === "string" ? encode(file) : file;
const say = (code: number, value: Uint8Array): Bytes =>
  joinAll(little(code, 2), little(value.length, 2), value);

/** Lays files one behind another. */
function layOut(files: readonly (readonly [string, Uint8Array])[]) {
  let from = 0;
  const entries = files.map(([name, bytes]): Entry => {
    const entry: Entry = [name, 0, from, bytes.length];
    from += bytes.length;
    return entry;
  });
  return { entries, bytes: joinAll(...files.map(([, bytes]) => bytes)) };
}

/** Packs the files, and writes the files of the format that say how. */
function describePacking(book: Uint8Array): readonly (readonly [string, Uint8Array])[] {
  const runs: Bytes[] = [];
  const frames: number[] = [];
  let at = 0;
  for (let from = 0; from < book.length; from += RUN) {
    const run = packLzx(book.subarray(from, from + RUN));
    frames.push(...run.frames.map((frame) => at + frame));
    runs.push(run.bytes);
    at += run.bytes.length;
  }
  const control = joinAll(
    little(6),
    encode("LZXC"),
    ...[2, RUN / FRAME, 2, 1, 0].map((number) => little(number)),
  );
  const table = joinAll(
    ...[2, frames.length, 8, 0x28].map((number) => little(number)),
    ...[book.length, at, FRAME, ...frames].map((number) => little(number, 8)),
  );
  return [
    [`${STORE}ControlData`, control],
    [TABLE, table],
    [`${STORE}Content`, joinAll(...runs)],
  ];
}

/** Writes the list in pieces, each with as many names as it can hold. */
function writeList(entries: readonly Entry[]): Bytes {
  const pieces: Bytes[] = [];
  let names: Bytes[] = [];
  const endPiece = (): void => {
    const inside = joinAll(...names);
    const head = joinAll(encode("PMGL"), little(PIECE - 20 - inside.length, 4), little(0, 12));
    pieces.push(padTo(joinAll(head, inside), PIECE));
    names = [];
  };
  for (const [name, part, from, length] of entries) {
    const bytes = encode(name);
    const line = joinAll(many(bytes.length), bytes, ...[part, from, length].map(many));
    if (names.reduce((sum, one) => sum + one.length, 20) + line.length > PIECE) endPiece();
    names.push(line);
  }
  endPiece();
  const index = padTo(encode("PMGI"), PIECE);
  const head = fillPlaces(0x54, { 0: encode("ITSP"), 0x10: PIECE, 0x2c: pieces.length + 1 });
  return joinAll(head, ...pieces, index);
}

/** Writes a number in bytes of seven bits, the highest first. */
function many(number: number): Bytes {
  const bytes = [number % 128];
  for (let rest = Math.floor(number / 128); rest > 0; rest = Math.floor(rest / 128)) {
    bytes.unshift((rest % 128) + 128);
  }
  return Uint8Array.from(bytes);
}

function writeHeader(version: number, locale: number, listLength: number): Bytes {
  const length = version === 3 ? 0x60 : 0x58;
  return fillPlaces(length, {
    0: encode("ITSF"),
    4: version,
    8: length,
    0x14: locale,
    0x48: length,
    0x50: listLength,
    ...(version === 3 ? { 0x58: length + listLength } : {}),
  });
}
