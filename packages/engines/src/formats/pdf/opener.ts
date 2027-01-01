// Opens a PDF with pdf.js, which reads it in a worker of its own. From here the way of a PDF can be read from top to bottom: its file, what
// it says of itself, its pages with their text, the publication. A page is a chapter.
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
  failDamaged,
  failTooLarge,
  failWithPassword,
  findParagraphs,
  makeChapter,
  makeElement,
  type ReadChapter,
} from "@app/engines/books";
import {
  getDocument,
  GlobalWorkerOptions,
  type PDFDocumentProxy,
  PDFWorker,
} from "pdfjs-dist/legacy/build/pdf.mjs";
import { listContents, type PdfInfo, readInfo } from "./describe-pdf.ts";
import { drawPage } from "./draw-page.ts";
import { FilePieces } from "./file-pieces.ts";
import { HELPERS } from "./helpers.ts";
import { MOST_PAGES, MOST_POINTS_OF_PICTURE } from "./limits.ts";
import { joinPieces, type TextPiece } from "./page-text.ts";

/** Opens PDF files. */
export const pdfOpener: BookOpener = { open: openPdf };

/** The only picture with a name: the first page. */
const COVER = "cover";
/** So large it is drawn, for the shelf. */
const COVER_ROOM: PageRoom = { width: 800, height: 1200 };

/** An open PDF, and the way to ask it for something. */
interface OpenPdf {
  readonly pdf: PDFDocumentProxy;
  readonly pieces: FilePieces;
}

async function openPdf(file: BookFile): Promise<Result<Publication>> {
  const pieces = new FilePieces(file);
  const { document, stop } = startReading(pieces);
  const opened = await answer(pieces, async () => {
    const pdf = await document;
    return { pdf, info: await readInfo(pdf) };
  });
  const problem = opened.ok ? findProblem(opened.value.pdf) : opened;
  if (!opened.ok || problem !== undefined) {
    stop();
    return problem ?? failDamaged("The PDF was not opened.");
  }
  const { pdf, info } = opened.value;
  return { ok: true, value: publish({ pdf, pieces }, info, stop) };
}

/** A file that is being opened, and the way to let go of it at any time. */
interface Reading {
  readonly document: Promise<PDFDocumentProxy>;
  readonly stop: () => void;
}

function startReading(range: FilePieces): Reading {
  GlobalWorkerOptions.workerSrc = `${HELPERS}pdf.worker.min.js`;
  const worker = new PDFWorker();
  const task = getDocument({
    ...{ range, worker },
    // Only what a page needs: the whole file would fill the memory of a phone.
    ...{ disableAutoFetch: true, disableStream: true },
    // The security policy of the app allows no WebAssembly. The same decoders lie there in plain JavaScript, a little slower.
    useWasm: false,
    ...{ wasmUrl: HELPERS, standardFontDataUrl: HELPERS, useWorkerFetch: true },
    maxImageSize: MOST_POINTS_OF_PICTURE,
    verbosity: 0, // it writes each small mistake of a file to the console
  });
  const stop = (): void => {
    // The worker first: one that is told to end in the middle of its work writes that to the console as an error.
    worker.destroy();
    void task.destroy();
  };
  return { document: task.promise, stop };
}

const findProblem = ({ numPages }: PDFDocumentProxy): Result<never> | undefined => {
  if (numPages < 1) return failDamaged("The PDF has no page.");
  return numPages > MOST_PAGES ? failTooLarge(`The PDF has ${String(numPages)} pages.`) : undefined;
};

/** Turns what pdf.js throws into the failure that the reader hears. */
async function answer<Answer>(
  pieces: FilePieces,
  question: () => Promise<Answer>,
): Promise<Result<Answer>> {
  try {
    return await pieces.ask(question);
  } catch (cause) {
    const hasPassword = cause instanceof Error && cause.name === "PasswordException";
    return hasPassword ? failWithPassword(cause) : failDamaged(cause);
  }
}

function publish(open: OpenPdf, info: PdfInfo, letGo: () => void): Publication {
  const { pdf, pieces } = open;
  const { title, authors, language, direction } = info;
  const draw = async (page: number, room: PageRoom): Promise<Result<Picture>> => {
    const bytes = await answer(pieces, async () => drawPage(await pdf.getPage(page + 1), room));
    return bytes.ok ? { ok: true, value: { bytes: bytes.value, mediaType: "image/png" } } : bytes;
  };
  const description = { format: "pdf", title, authors, language, cover: COVER };
  const publication = createPublication<number>(description, {
    chapterCount: pdf.numPages,
    readChapter: (page) => answer(pieces, () => readPage(pdf, page, language)),
    readLists: () =>
      answer(pieces, async () => ({ contents: await listContents(pdf), printedPages: [] })),
    goalAt: (page) => ({ chapter: page, id: "" }),
    loadPicture: (name) => {
      if (name !== COVER) throw new Error(`The PDF gave no picture the name "${name}".`);
      return draw(0, COVER_ROOM);
    },
  });
  let isClosed = false;
  return {
    ...publication,
    fixedPages: {
      direction,
      draw: async (page, room) => {
        if (isClosed) throw new Error("The book is closed. Open its file again.");
        if (!Number.isInteger(page) || page < 0 || page >= pdf.numPages) {
          throw new Error(`The PDF has ${String(pdf.numPages)} pages and no ${String(page)}.`);
        }
        return draw(page, room);
      },
    },
    close: () => {
      if (isClosed) return;
      isClosed = true;
      publication.close();
      letGo();
    },
  };
}

async function readPage(
  pdf: PDFDocumentProxy,
  number: number,
  language = "",
): Promise<ReadChapter> {
  const page = await pdf.getPage(number + 1);
  const { items } = await page.getTextContent();
  page.cleanup();
  const pieces = items.filter((item): item is TextPiece & typeof item => "str" in item);
  const paragraphs = findParagraphs(joinPieces(pieces));
  const body = makeElement(
    "body",
    {},
    paragraphs.map((text) => makeElement("p", {}, [text])),
  );
  return makeChapter(makeElement("html", {}, [body]), {
    language,
    pictureAt: () => undefined,
    goalAt: () => undefined,
  });
}
