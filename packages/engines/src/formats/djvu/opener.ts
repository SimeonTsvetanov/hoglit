// Opens a DjVu. From here its way can be read from top to bottom: its parts, what it says of itself, its pages with their text, the
// publication. A page is a chapter, as in a PDF. Its picture is drawn in a worker.
import type {
  BookFile,
  BookOpener,
  PageRoom,
  Picture,
  Publication,
  Result,
} from "@app/core/contracts";
import {
  createPublication,
  makeChapter,
  makeElement,
  openLine,
  type ReadChapter,
  type WorkerLine,
} from "@app/engines/books";
import { type DjvuDocument, openDocument } from "./document/open-document.ts";
import { type DjvuInfo, readInfo } from "./text/read-info.ts";
import { readText } from "./text/read-text.ts";
import type { DrawAnswer, DrawOrder } from "./worker/messages.ts";

/** Opens DjVu files. */
export const djvuOpener: BookOpener = { open: openDjvu };

/** The only picture with a name: the first page. */
const COVER = "cover";
/** So large it is drawn, for the shelf. */
const COVER_ROOM: PageRoom = { width: 800, height: 1200 };

/** Written out in one piece, because Vite looks for these words to find the worker and build it. */
const startDrawWorker = (): Worker =>
  new Worker(new URL("./worker/draw-worker.ts", import.meta.url), { type: "module" });

async function openDjvu(file: BookFile): Promise<Result<Publication>> {
  const document = await openDocument(file);
  if (!document.ok) return document;
  const first = await document.value.readPage(0);
  if (!first.ok) return first;
  return { ok: true, value: publish(document.value, readInfo(first.value)) };
}

function publish(document: DjvuDocument, { title, authors }: DjvuInfo): Publication {
  const { pageCount, readPage, contents } = document;
  /** Started with the first page that is drawn: a book that only comes to the shelf needs none but for its cover. */
  let line: WorkerLine<DrawOrder, DrawAnswer> | undefined;
  const draw = async (page: number, room: PageRoom): Promise<Result<Picture>> => {
    const chunks = await readPage(page);
    if (!chunks.ok) return chunks;
    if (isClosed) throw new Error(CLOSED);
    line ??= openLine<DrawOrder, DrawAnswer>(startDrawWorker());
    const bytes = await line.ask({ chunks: chunks.value, room });
    return bytes.ok ? { ok: true, value: { bytes: bytes.value, mediaType: "image/png" } } : bytes;
  };
  const publication = createPublication<number>(
    { format: "djvu", title, authors, language: undefined, cover: COVER },
    {
      chapterCount: pageCount,
      readChapter: async (page) => {
        const chunks = await readPage(page);
        return chunks.ok ? { ok: true, value: writeChapter(readText(chunks.value)) } : chunks;
      },
      readLists: () => Promise.resolve({ ok: true, value: { contents, printedPages: [] } }),
      goalAt: (page) => ({ chapter: page, id: "" }),
      loadPicture: (name) => {
        if (name !== COVER) throw new Error(`The book gave no picture the name "${name}".`);
        return draw(0, COVER_ROOM);
      },
    },
  );
  let isClosed = false;
  return {
    ...publication,
    fixedPages: {
      direction: "ltr",
      draw: async (page, room) => {
        if (isClosed) throw new Error(CLOSED);
        if (!Number.isInteger(page) || page < 0 || page >= pageCount) {
          throw new Error(`The book has ${String(pageCount)} pages and no ${String(page)}.`);
        }
        return draw(page, room);
      },
    },
    close: () => {
      isClosed = true;
      publication.close();
      line?.close();
    },
  };
}

const CLOSED = "The book is closed. Open its file again.";

function writeChapter(paragraphs: readonly string[]): ReadChapter {
  const body = makeElement(
    "body",
    {},
    paragraphs.map((text) => makeElement("p", {}, [text])),
  );
  return makeChapter(makeElement("html", {}, [body]), {
    language: "",
    pictureAt: () => undefined,
    goalAt: () => undefined,
  });
}
