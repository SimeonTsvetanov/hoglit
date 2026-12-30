// Writes a book as an EPUB that opens everywhere: EPUB 3 with the older list of contents, the cover named in every way in which a
// reader looks for it, and each chapter in a file of its own. The same with a few additions is a KEPUB.
import type { Failure } from "@app/core/contracts";
import { TARGET_FORMATS } from "@app/core/convert";
import type { ContentsLine } from "../content/book-content.ts";
import { collectFiles, type FileCollector } from "../pack-files.ts";
import { DRAWN_COVER } from "../pictures/picture-shelf.ts";
import { type BookElement, element, elementsOf } from "../tree/node.ts";
import type { AddressWriters } from "../tree/write-xhtml.ts";
import { namesIn, type PlacedPicture, type Writer, type Writing } from "../wishes.ts";
import { addressOf, type ContentsParts, writeNav, writeNcx } from "./contents-files.ts";
import { addKoboSpans, KOBO_HEAD } from "./kobo-spans.ts";
import {
  chapterFile,
  COVER_FILE,
  FOLDER,
  NAV_FILE,
  NCX_FILE,
  PACKAGE_FILE,
  pictureFile,
  styleFile,
} from "./names.ts";
import { type Item, languageOf, titleOf, writePackage } from "./package-file.ts";
import { writePage } from "./page-file.ts";
import { createStyleShelf } from "./style-shelf.ts";

const XHTML = "application/xhtml+xml";
const CONTAINER =
  `<?xml version="1.0" encoding="UTF-8"?>\n` +
  `<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles>` +
  `<rootfile full-path="${FOLDER}/${PACKAGE_FILE}" media-type="application/oebps-package+xml"/>` +
  `</rootfiles></container>`;

/** The book while it is written. */
interface OpenBook extends Writing {
  readonly files: FileCollector;
  readonly items: Item[];
  readonly spine: string[];
  readonly keepPicture: (picture: PlacedPicture) => void;
}

/** Writes an EPUB or a KEPUB. */
export const writeEpub: Writer = async (writing) => {
  const files = collectFiles();
  // It has to be the first file, and not packed: that is how a program knows an EPUB.
  files.add("mimetype", new TextEncoder().encode(TARGET_FORMATS.epub.mediaType));
  await files.addText("META-INF/container.xml", CONTAINER);
  const items: Item[] = [];
  const coverName = writing.content.cover ?? DRAWN_COVER;
  const book: OpenBook = {
    ...writing,
    files,
    items,
    spine: [],
    keepPicture: ({ file, mediaType, bytes }) => {
      files.add(`${FOLDER}/${pictureFile(file)}`, bytes);
      items.push({ id: idOf(file), href: pictureFile(file), mediaType });
    },
  };
  const failure = (await writeCover(book, coverName)) ?? (await writeChapters(book));
  if (failure !== undefined) return { ok: false, error: failure };
  await writeLists(book, coverName);
  return { ok: true, value: files.finish(TARGET_FORMATS[writing.wishes.target].mediaType) };
};

const idOf = (file: string): string => file.replace(/\..*$/, "");

/** The first page. A Kobo shows the first one without margins, and a book that begins with a picture has it already. */
async function writeCover(book: OpenBook, name: string): Promise<Failure | undefined> {
  const { content, pictures, files, items, spine, wishes } = book;
  const failure = await pictures.prepare([name], book.keepPicture);
  if (failure !== undefined || content.beginsWithPicture || pictures.find(name) === undefined) {
    return failure;
  }
  const picture = element(
    "img",
    [],
    new Map([
      ["data-picture", name],
      ["alt", wishes.labels.cover],
    ]),
  );
  const box = element("div", [picture], new Map([["style", "text-align:center"]]));
  const page = {
    title: wishes.labels.cover,
    language: languageOf(content.about),
    styles: [],
    body: element("body", [box], new Map([["style", "margin:0"]])),
  };
  await files.addText(`${FOLDER}/${COVER_FILE}`, writePage(page, addressesOf(book)));
  items.push({ id: "cover-page", href: COVER_FILE, mediaType: XHTML });
  spine.push("cover-page");
  return undefined;
}

async function writeChapters(book: OpenBook): Promise<Failure | undefined> {
  const { content, files, items, spine, pictures, wishes, signal } = book;
  const addresses = addressesOf(book);
  const styles = createStyleShelf();
  const isKobo = wishes.target === "kepub";
  for (let chapter = 0; chapter < content.chapterCount && !signal.aborted; chapter += 1) {
    const read = await content.loadChapter(chapter);
    if (!read.ok) return read.error;
    const { body } = read.value;
    const failure = await pictures.prepare(namesIn(body), book.keepPicture);
    if (failure !== undefined) return failure;
    const sheets = await styles.place(read.value.styles, async (number, style) => {
      items.push({ id: `style-${String(number)}`, href: styleFile(number), mediaType: "text/css" });
      await files.addText(`${FOLDER}/${styleFile(number)}`, style);
    });
    const page = {
      title: titleOf(content.about),
      language: languageOf(content.about),
      styles: sheets.map(styleFile),
      body: isKobo ? addKoboSpans(body) : body,
      head: isKobo ? KOBO_HEAD : undefined,
    };
    const [href, id] = [chapterFile(chapter), `ch-${String(chapter + 1)}`];
    await files.addText(`${FOLDER}/${href}`, writePage(page, addresses));
    items.push({ id, href, mediaType: XHTML, properties: propertiesOf(body) });
    spine.push(id);
    book.onChapter(chapter + 1);
  }
  return undefined;
}

/** What a reader has to be told of a chapter before it opens it. */
function propertiesOf(body: BookElement): string | undefined {
  const names = new Set([...elementsOf(body)].map(({ name }) => name));
  const found = [...(names.has("math") ? ["mathml"] : []), ...(names.has("svg") ? ["svg"] : [])];
  return found.length === 0 ? undefined : found.join(" ");
}

function addressesOf({ content, pictures }: Writing): AddressWriters {
  return {
    picture: (name) => {
      const picture = pictures.find(name);
      return picture ? { src: pictureFile(picture.file) } : {};
    },
    link: (name) => {
      const goal = content.goalOf(name);
      return goal ? { href: addressOf(goal) } : {};
    },
  };
}

function coverPageOf({ content, spine }: OpenBook): string | undefined {
  if (content.beginsWithPicture) return chapterFile(0);
  return spine.includes("cover-page") ? COVER_FILE : undefined;
}

async function writeLists(book: OpenBook, coverName: string): Promise<void> {
  const { content, files, items, spine, pictures, wishes } = book;
  const cover = pictures.find(coverName);
  const coverPicture = cover && idOf(cover.file);
  const lines: readonly ContentsLine[] =
    content.contents.length > 0
      ? content.contents
      : [{ title: titleOf(content.about), depth: 0, chapter: 0, id: undefined }];
  const coverPage = coverPageOf(book);
  const parts: ContentsParts = {
    title: titleOf(content.about),
    language: languageOf(content.about),
    labels: wishes.labels,
    lines,
    coverPage,
    bookId: `urn:uuid:${wishes.made.id}`,
  };
  await files.addText(`${FOLDER}/${NAV_FILE}`, writeNav(parts));
  await files.addText(`${FOLDER}/${NCX_FILE}`, writeNcx(parts));
  const named = items.map((item) =>
    item.id === coverPicture ? { ...item, properties: "cover-image" } : item,
  );
  const packageFile = writePackage({
    about: content.about,
    wishes,
    items: named,
    spine,
    coverPicture,
    coverPage,
    direction: content.direction,
    textBegins: chapterFile(0),
  });
  await files.addText(`${FOLDER}/${PACKAGE_FILE}`, packageFile);
}
