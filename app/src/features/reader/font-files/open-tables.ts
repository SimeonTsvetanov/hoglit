// Opens the container of a font: a TTF or OTF as it is, a WOFF with each table packed by itself, a WOFF2 with all of them in one
// piece. Gives back the tables that say what the font is.
import type { Bytes } from "@app/core/contracts";

/** The tables of a font by their names, such as "name", unpacked. */
export type FontTables = ReadonlyMap<string, DataView>;

/** What is found in the file of a font. */
export interface OpenedFont {
  /** The names of all tables. */
  readonly names: ReadonlySet<string>;
  /** Missing when this browser cannot unpack them: a WOFF2 is packed with Brotli, which not every browser gives away. */
  readonly tables: FontTables | undefined;
}

/** Only these are read. The others hold the drawings of the letters. */
const WANTED: ReadonlySet<string> = new Set(["name", "OS/2", "head", "cmap", "fvar"]);

const viewOf = (bytes: Bytes): DataView =>
  new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

/** Reads four letters, such as "wOFF" or "cmap". */
export const tagAt = (view: DataView, at: number): string =>
  String.fromCharCode(...[0, 1, 2, 3].map((next) => view.getUint8(at + next)));

/** Says by the first four bytes whether a file calls itself a font of a kind that is taken. */
export function isFontMark(first: Bytes): boolean {
  if (first.length < 4) return false;
  return ["\0\u0001\0\0", "OTTO", "true", "wOFF", "wOF2"].includes(tagAt(viewOf(first), 0));
}

/** Opens a font. It throws when the file ends too early or its tables lie outside it. */
export function openFont(bytes: Bytes): Promise<OpenedFont> {
  const mark = tagAt(viewOf(bytes), 0);
  if (mark === "wOFF") return openWoff(bytes);
  if (mark === "wOF2") return openWoff2(bytes);
  return Promise.resolve(openPlain(bytes));
}

function openPlain(bytes: Bytes): OpenedFont {
  const view = viewOf(bytes);
  const names = new Set<string>();
  const tables = new Map<string, DataView>();
  for (let index = 0; index < view.getUint16(4); index += 1) {
    const at = 12 + index * 16;
    const tag = tagAt(view, at);
    names.add(tag);
    if (WANTED.has(tag)) {
      tables.set(tag, viewOf(cut(bytes, view.getUint32(at + 8), view.getUint32(at + 12))));
    }
  }
  return { names, tables };
}

async function openWoff(bytes: Bytes): Promise<OpenedFont> {
  const view = viewOf(bytes);
  const names = new Set<string>();
  const tables = new Map<string, DataView>();
  for (let index = 0; index < view.getUint16(12); index += 1) {
    const at = 44 + index * 20;
    const tag = tagAt(view, at);
    names.add(tag);
    if (!WANTED.has(tag)) continue;
    const packed = cut(bytes, view.getUint32(at + 4), view.getUint32(at + 8));
    const isPacked = packed.length < view.getUint32(at + 12);
    tables.set(tag, viewOf(isPacked ? await unpack(packed, "deflate") : packed));
  }
  return { names, tables };
}

/** The names that a WOFF2 writes as a number, in the order of its standard. 63 says that the name itself follows. */
const KNOWN_TAGS = (
  "cmap head hhea hmtx maxp name OS/2 post cvt  fpgm glyf loca prep CFF  VORG EBDT EBLC gasp hdmx kern LTSH PCLT VDMX vhea " +
  "vmtx BASE GDEF GPOS GSUB EBSC JSTF MATH CBDT CBLC COLR CPAL SVG  sbix acnt avar bdat bloc bsln cvar fdsc feat fmtx fvar " +
  "gvar hsty just lcar mort morx opbd prop trak Zapf Silf Glat Gloc Feat Sill"
).match(/.{4}(?= |$)/g);
const NAME_FOLLOWS = 63;

interface PackedTable {
  readonly tag: string;
  /** How many bytes it has in the unpacked piece. */
  readonly length: number;
}

async function openWoff2(bytes: Bytes): Promise<OpenedFont> {
  const view = viewOf(bytes);
  const { list, end } = listPacked(view);
  const names = new Set(list.map(({ tag }) => tag));
  // Chromium 158 packs and unpacks no Brotli for a script (tried on 2026-12-24); others do.
  const whole = await unpack(cut(bytes, end, view.getUint32(20)), "brotli").catch(() => undefined);
  if (whole === undefined) return { names, tables: undefined };
  const tables = new Map<string, DataView>();
  let at = 0;
  for (const { tag, length } of list) {
    if (WANTED.has(tag)) tables.set(tag, viewOf(cut(whole, at, length)));
    at += length;
  }
  return { names, tables };
}

/** Reads the list of tables of a WOFF2, and says where it ends: there the packed piece begins. */
function listPacked(view: DataView): {
  readonly list: readonly PackedTable[];
  readonly end: number;
} {
  let at = 48;
  const readLength = (): number => {
    let value = 0;
    for (;;) {
      const byte = view.getUint8(at);
      at += 1;
      value = value * 128 + (byte & 127);
      if (byte < 128) return value;
    }
  };
  const list: PackedTable[] = [];
  for (let index = 0; index < view.getUint16(12); index += 1) {
    const flags = view.getUint8(at);
    at += 1;
    const known = flags & 63;
    const tag = known === NAME_FOLLOWS ? tagAt(view, at) : (KNOWN_TAGS?.[known] ?? "");
    if (known === NAME_FOLLOWS) at += 4;
    const plain = readLength();
    // `glyf` and `loca` are written in another way unless their version is 3, all others unless it is 0.
    const version = flags >> 6;
    const isRewritten = tag === "glyf" || tag === "loca" ? version !== 3 : version !== 0;
    list.push({ tag, length: isRewritten ? readLength() : plain });
  }
  return { list, end: at };
}

/** Cuts a piece out. One that reaches over the end is a mistake of the file. */
function cut(bytes: Bytes, from: number, length: number): Bytes {
  if (from + length > bytes.length) throw new RangeError("The file ends before its tables do.");
  return bytes.subarray(from, from + length);
}

async function unpack(packed: Bytes, format: "deflate" | "brotli"): Promise<Bytes> {
  // The types know no "brotli" yet; a browser without it throws here.
  const unpacking = new DecompressionStream(format as CompressionFormat);
  const unpacked = new Response(new Blob([packed]).stream().pipeThrough(unpacking));
  return new Uint8Array(await unpacked.arrayBuffer());
}
