// The text of a new book (KF8, the AZW3 of Amazon): the files of an EPUB, taken apart. Each has a skeleton, and parts that belong into
// it. A link names a part and a byte of it, and pictures, styles and drawings stand behind addresses that begin with "kindle:".
import type { Bytes, Result } from "@app/core/contracts";
import {
  attributeOf,
  decodeText,
  elementsIn,
  failDamaged,
  freeOfAddresses,
  makeElement,
  type MarkupElement,
  readHtml,
  textOf,
  walk,
} from "@app/engines/books";
import { listContents } from "./list-contents.ts";
import { joinBytes, NONE, numberAt } from "./numbers.ts";
import { changeElements, type OpenText } from "./open-text.ts";
import { type MobiHeader, textAt } from "./read-header.ts";
import { type Index, readIndex } from "./read-index.ts";
import type { Records } from "./records.ts";

/** A part of a file, and where in that file it belongs. */
interface Fragment {
  /** The number of its file. */
  readonly file: number;
  readonly insertAt: number;
  readonly bytes: Bytes;
}

/** A file of the book. */
interface BookPage {
  readonly skeleton: Bytes;
  /** Where the skeleton stands in the text. The parts count from there. */
  readonly from: number;
  readonly fragments: readonly Fragment[];
}

/** The numbers of the values in the two lists. */
const TAG = { fragmentCount: 1, place: 6 } as const;

/** Opens the text of a new book, with the two lists that say where its parts belong. */
export async function openNewText(
  text: Bytes,
  { records, header, index }: { records: Records; header: MobiHeader; index: Index | undefined },
): Promise<Result<OpenText>> {
  const skeletons = await readIndex(records, header.skeletons, header.encoding);
  if (!skeletons.ok) return skeletons;
  const places = await readIndex(records, header.fragments, header.encoding);
  if (!places.ok) return places;
  const flows = await readFlows(text, records, header.flows);
  if (!flows.ok) return flows;
  const pages = listPages(text, skeletons.value, places.value);
  if (pages.length === 0) return failDamaged("It has no chapter.");
  return { ok: true, value: makeText(pages, flows.value, header.encoding, index) };
}

/** Cuts off what stands behind the text: the style sheets and the drawings. The first of the flows is the text itself. */
async function readFlows(
  text: Bytes,
  records: Records,
  at: number,
): Promise<Result<readonly Bytes[]>> {
  if (at === NONE) return { ok: true, value: [text] };
  const list = await records.read(at);
  if (!list.ok) return list;
  if (textAt(list.value, 0, 4) !== "FDST") return { ok: true, value: [text] };
  const count = Math.min(numberAt(list.value, 8), list.value.length / 8);
  const flows = Array.from({ length: count }, (_, index) =>
    text.subarray(numberAt(list.value, 12 + index * 8), numberAt(list.value, 16 + index * 8)),
  );
  return { ok: true, value: flows };
}

function listPages(text: Bytes, skeletons: Index, places: Index): readonly BookPage[] {
  let next = 0;
  return skeletons.lines.map(({ valueOf }, file) => {
    const from = valueOf(TAG.place) ?? 0;
    let at = from + (valueOf(TAG.place, 1) ?? 0);
    const skeleton = text.subarray(from, at);
    const lines = places.lines.slice(next, next + (valueOf(TAG.fragmentCount) ?? 0));
    next += lines.length;
    const fragments = lines.map((line) => {
      const begin = at;
      at += line.valueOf(TAG.place, 1) ?? 0;
      const insertAt = Number.parseInt(line.name, 10) || 0;
      return { file, insertAt, bytes: text.subarray(begin, at) };
    });
    return { skeleton, from, fragments };
  });
}

function makeText(
  pages: readonly BookPage[],
  flows: readonly Bytes[],
  encoding: string,
  index: Index | undefined,
): OpenText {
  const fragments = pages.flatMap((page) => page.fragments);
  const flowAt = (address: string, kind: RegExp): string | undefined => {
    const [, number, mediaType = ""] = FLOW.exec(address) ?? [];
    const flow = kind.test(mediaType) ? flows[Number.parseInt(number ?? "0", 32)] : undefined;
    return flow && decodeText(flow, encoding);
  };
  return {
    chapterCount: pages.length,
    readTree: (chapter) => {
      const page = pages[chapter];
      const html = page === undefined ? "" : decodeText(joinPage(page), encoding);
      return changeElements(readHtml(html), (element) =>
        bringDrawing(nameElement(element), (address) => flowAt(address, /svg/)),
      );
    },
    goalAt: (address) => {
      const [, part = "", offset = ""] = POSITION.exec(address) ?? [];
      const fragment = fragments[Number.parseInt(part, 32)];
      if (fragment === undefined) return undefined;
      const id = findId(fragment.bytes.subarray(Number.parseInt(offset, 32)), encoding);
      return { chapter: fragment.file, id };
    },
    pictureAt: (address) => {
      const [, number] = /^kindle:embed:([\da-v]{1,6})/i.exec(address) ?? [];
      return number === undefined ? undefined : Number.parseInt(number, 32) - 1;
    },
    contents: index === undefined ? [] : listContents(index, namePosition),
    stylesOf: (chapter) =>
      [...walk(chapter)].flatMap((node) => {
        if (typeof node === "string") return [];
        if (node.name === "style") return [freeOfAddresses(textOf(node)).css];
        const sheet = node.name === "link" && flowAt(attributeOf(node, "href") ?? "", /css/);
        return typeof sheet === "string" ? [freeOfAddresses(sheet).css] : [];
      }),
  };
}

const FLOW = /^kindle:flow:([\da-v]{1,6})\?mime=([\w/+.-]+)/i;
const POSITION = /^kindle:pos:fid:([\da-v]{1,6}):off:([\da-v]{1,10})/i;

/** Returns the address of a line of the contents, in the form of the links. */
function namePosition({
  part,
  offset = 0,
}: {
  readonly part: number | undefined;
  readonly offset: number | undefined;
}): string | undefined {
  if (part === undefined) return undefined;
  return `kindle:pos:fid:${part.toString(32)}:off:${offset.toString(32)}`;
}

/** Puts the parts of a file into its skeleton, each where the list says. */
function joinPage({ skeleton, from, fragments }: BookPage): Bytes {
  return fragments.reduce((page, { insertAt, bytes }) => {
    const at = Math.min(Math.max(insertAt - from, 0), page.length);
    return joinBytes([page.subarray(0, at), bytes, page.subarray(at)]);
  }, skeleton);
}

/** Elements without an id have a number of Amazon, and links lead to them all the same. */
function nameElement(element: MarkupElement): MarkupElement {
  const id = nameOf(element);
  if (id === "" || attributeOf(element, "id") !== undefined) return element;
  const { attributes } = makeElement("", { id });
  return { ...element, attributes: ` ${attributes} ${element.attributes}` };
}

function nameOf(element: MarkupElement): string {
  const number = attributeOf(element, "aid");
  return attributeOf(element, "id") ?? (number === undefined ? "" : `aid-${number}`);
}

/** How far behind the place of a link its element is looked for, in bytes. */
const NEAR = 4000;

/** Returns the name of the first element from here on that has one. Empty when none is near. */
function findId(bytes: Bytes, encoding: string): string {
  const near = readHtml(decodeText(bytes.subarray(0, NEAR), encoding));
  for (const node of walk(near)) {
    const id = typeof node === "string" ? "" : nameOf(node);
    if (id !== "") return id;
  }
  return "";
}

/** Puts a drawing into the page in the place of the picture that names it: only so can it show pictures of the book itself. */
function bringDrawing(
  element: MarkupElement,
  drawingAt: (address: string) => string | undefined,
): MarkupElement {
  if (element.name !== "img") return element;
  const drawing = drawingAt(attributeOf(element, "src") ?? "");
  const [svg] = drawing === undefined ? [] : elementsIn(readHtml(drawing), "svg");
  return svg ?? element;
}
