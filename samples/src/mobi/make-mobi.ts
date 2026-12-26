// Makes a MOBI for a test: an old one from a page of HTML, a new one (AZW3) from files with their parts, or both in one file.
import { fillHeader, join, writeNumber } from "./big-numbers.ts";
import { type Packing, packText } from "./pack-text.ts";
import { collectTexts, type MadeLine, writeIndex } from "./write-index.ts";

/** A file of a new book. */
export interface MobiFile {
  /** The file without its parts. */
  readonly skeleton: string;
  /** Each with its place in the skeleton, in bytes. The places count the parts before it. */
  readonly parts: readonly { readonly at: number; readonly html: string }[];
}

/** A line of the contents. */
export interface MobiLine {
  readonly title: string;
  readonly depth?: number;
  /** The number of the line above it. */
  readonly above?: number;
  /** In an old book: the byte to which it leads. */
  readonly place?: number;
  /** In a new book: the number of a part, and a byte of it. */
  readonly position?: readonly [number, number];
}

/** What a made MOBI holds. What is left out is right. */
export interface MobiParts {
  readonly title?: string;
  readonly authors?: readonly string[];
  readonly language?: string;
  /** The language as Windows counts it. */
  readonly locale?: number;
  /** The whole text of an old book. */
  readonly text?: string;
  /** The files of a new book. With them it is one. */
  readonly files?: readonly MobiFile[];
  /** What stands behind the text of a new book: styles and drawings, from number 1 on. */
  readonly flows?: readonly string[];
  readonly contents?: readonly MobiLine[];
  readonly pictures?: readonly Uint8Array[];
  /** The number of the picture on the cover, from 0. */
  readonly cover?: number;
  readonly packing?: Packing;
  readonly isLocked?: boolean;
  /** Whether each record of text has bytes behind it that are none, as most programs write them. */
  readonly hasTrailing?: boolean;
}

const NONE = 0xffffffff;
const MOBI_HEADER = 264;

/** Writes a small book. With `newer` the file holds a second one for new devices. */
export function makeMobi(parts: MobiParts = {}, newer?: MobiParts): Uint8Array {
  const pictures = parts.pictures ?? [];
  if (newer === undefined) return packRecords(writeBook(parts, { pictures, second: undefined }));
  const count = writeBook(parts, { pictures, second: 0 }).length;
  const first = writeBook(parts, { pictures, second: count + 1 });
  return packRecords([
    ...first,
    join("BOUNDARY"),
    ...writeBook(newer, { pictures: [], second: undefined }),
  ]);
}

function writeBook(
  parts: MobiParts,
  { pictures, second }: { pictures: readonly Uint8Array[]; second: number | undefined },
): Uint8Array[] {
  const { files, flows = [], packing = "palm", hasTrailing = false } = parts;
  const { text = "<html><body><p>Once there was a sea.</p></body></html>" } = parts;
  const main = join(files === undefined ? text : files.map(writeFile).join(""));
  const packed = packText(join(main, ...flows), packing);
  const pieces = packed.pieces.map((piece) =>
    // Two bytes that say how long they are, and one letter more that the next piece has too.
    hasTrailing ? join(piece, Uint8Array.of(0, 0x20, 0x82)) : piece,
  );
  const lists: Uint8Array[] = [];
  const place = (records: readonly Uint8Array[]): number => {
    if (records.length === 0) return NONE;
    lists.push(...records);
    return 1 + pieces.length + lists.length - records.length;
  };
  const tables = place(packed.tables);
  const contents = place(parts.contents === undefined ? [] : writeContents(parts.contents));
  const [skeletons, fragments] = files === undefined ? [[], []] : listFiles(files);
  const fields = {
    112: tables,
    116: packed.tables.length,
    240: hasTrailing ? 3 : 0,
    244: contents,
    192: place(files === undefined ? [] : [writeFlows(main, flows)]),
    252: place(skeletons),
    248: place(fragments),
    108: 1 + pieces.length + lists.length,
  };
  const about = { packing: packed.number, pieces: pieces.length, size: main.length };
  return [writeHeader(parts, { fields, about, second }), ...pieces, ...lists, ...pictures];
}

interface HeaderParts {
  readonly fields: Readonly<Record<number, number>>;
  readonly about: { readonly packing: number; readonly pieces: number; readonly size: number };
  readonly second: number | undefined;
}

function writeHeader(parts: MobiParts, { fields, about, second }: HeaderParts): Uint8Array {
  const title = join(parts.title ?? "The sea");
  const details = writeDetails(parts, second);
  const header = fillHeader(16 + MOBI_HEADER, {
    ...fields,
    4: about.size,
    8: about.pieces * 65536 + 4096,
    12: parts.isLocked === true ? 2 * 65536 : 0,
    20: MOBI_HEADER,
    24: 2,
    28: 65001,
    36: parts.files === undefined ? 6 : 8,
    84: 16 + MOBI_HEADER + details.length,
    88: title.length,
    92: parts.locale ?? 9,
    128: 0x40,
  });
  header.set(writeNumber(about.packing, 2));
  header.set(join("MOBI"), 16);
  return join(header, details, title);
}

function writeDetails(
  { authors = ["Mira Hill"], language, cover }: MobiParts,
  second: number | undefined,
): Uint8Array {
  const details = [
    ...authors.map((author) => [100, join(author)] as const),
    ...(language === undefined ? [] : [[524, join(language)] as const]),
    ...(cover === undefined ? [] : [[201, writeNumber(cover)] as const]),
    ...(second === undefined ? [] : [[121, writeNumber(second)] as const]),
  ].map(([number, bytes]) => join(writeNumber(number), writeNumber(8 + bytes.length), bytes));
  const list = join(...details);
  return join("EXTH", writeNumber(12 + list.length), writeNumber(details.length), list);
}

function writeContents(contents: readonly MobiLine[]): readonly Uint8Array[] {
  const texts = collectTexts();
  const lines = contents.map(({ title, depth = 0, above, place, position }, number): MadeLine => ({
    name: String(number).padStart(3, "0"),
    values: {
      3: [texts.add(title)],
      4: [depth],
      ...(place === undefined ? {} : { 1: [place] }),
      ...(position === undefined ? {} : { 6: position }),
      ...(above === undefined ? {} : { 21: [above] }),
    },
  }));
  return writeIndex(lines, texts.write());
}

const writeFile = ({ skeleton, parts }: MobiFile): string =>
  skeleton + parts.map(({ html }) => html).join("");

/** Writes the lists of the files and of their parts. */
function listFiles(files: readonly MobiFile[]): [readonly Uint8Array[], readonly Uint8Array[]] {
  const skeletons: MadeLine[] = [];
  const fragments: MadeLine[] = [];
  let begin = 0;
  for (const { skeleton, parts } of files) {
    const name = `SKEL${String(skeletons.length).padStart(10, "0")}`;
    const length = join(skeleton).length;
    skeletons.push({ name, values: { 1: [parts.length], 6: [begin, length] } });
    let inside = 0;
    for (const { at, html } of parts) {
      const size = join(html).length;
      fragments.push({
        name: String(begin + at).padStart(10, "0"),
        values: { 3: [skeletons.length - 1], 4: [fragments.length], 6: [inside, size] },
      });
      inside += size;
    }
    begin += length + inside;
  }
  return [writeIndex(skeletons), writeIndex(fragments)];
}

function writeFlows(main: Uint8Array, flows: readonly string[]): Uint8Array {
  let end = 0;
  const places = [main, ...flows.map((flow) => join(flow))].map((flow) => {
    const begin = end;
    end += flow.length;
    return join(writeNumber(begin), writeNumber(end));
  });
  return join("FDST", writeNumber(12), writeNumber(places.length), ...places);
}

/** Puts the records into a file, behind the list of their places. */
function packRecords(records: readonly Uint8Array[]): Uint8Array {
  const head = new Uint8Array(78);
  head.set(join("The_sea"));
  head.set(join("BOOKMOBI"), 60);
  head.set(writeNumber(records.length, 2), 76);
  let at = head.length + records.length * 8 + 2;
  const places = records.map((record, index) => {
    const place = join(writeNumber(at), writeNumber(index * 2));
    at += record.length;
    return place;
  });
  return join(head, ...places, new Uint8Array(2), ...records);
}
