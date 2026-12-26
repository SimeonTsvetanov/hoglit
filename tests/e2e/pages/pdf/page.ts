// The engine for PDF in a real browser: it draws on a canvas and reads in a worker, and Node has neither.
import type { BookFile, Outline, PageRoom, Publication } from "@app/core/contracts";
import { loadTextOpener, OPENER_KIT, valueOf } from "@app/core/contracts/kit";
import { enginePdf } from "@app/engines/pdf";

/** Files as text in Base64, because a test can hand only plain values to a page. */
export interface GivenPdfs {
  readonly sound: string;
  readonly large: string;
  readonly damaged: string;
  readonly foreign: readonly string[];
}

/** A page as it was drawn. */
export interface DrawnPage {
  readonly width: number;
  readonly height: number;
  /** How dark it is in ten places from the left to the right, half way down: 0 is white, and 1 is black. */
  readonly darkness: readonly number[];
}

declare global {
  interface Window {
    /** Runs a promise of the kit. Rejects when the engine breaks it. */
    runPdfPromise: (promise: string, files: GivenPdfs) => Promise<void>;
    readonly pdf: typeof pdf;
  }
}

if (enginePdf.opens === undefined) throw new Error("The manifest names no opener.");
const { opens } = enginePdf;

let book: Publication | undefined;
/** Whether the file cannot be reached, as when its folder has moved. */
let isFileGone = false;

function fileOf(text: string): BookFile {
  const blob = new Blob([Uint8Array.from(atob(text), (sign) => sign.charCodeAt(0))]);
  return {
    size: blob.size,
    read: async (from, to) =>
      isFileGone
        ? { ok: false, error: { code: "STORAGE_BLOCKED" } }
        : { ok: true, value: new Uint8Array(await blob.slice(from, to).arrayBuffer()) },
  };
}

window.runPdfPromise = async (promise, { sound, large, damaged, foreign }) => {
  const check = OPENER_KIT.find((one) => one.promise === promise);
  if (check === undefined) throw new Error(`The kit has no promise "${promise}".`);
  const files = { sound: fileOf(sound), large: fileOf(large), damaged: fileOf(damaged) };
  await check.run({ opens, ...files, foreign: foreign.map(fileOf) });
};

function openBook(): Publication {
  if (book === undefined) throw new Error("No PDF is open.");
  return book;
}

async function lookAt(bytes: Uint8Array<ArrayBuffer>): Promise<DrawnPage> {
  const picture = await createImageBitmap(new Blob([bytes]));
  const { width, height } = picture;
  const canvas = new OffscreenCanvas(width, height);
  const drawing = canvas.getContext("2d");
  if (drawing === null) throw new Error("This browser draws nothing.");
  drawing.drawImage(picture, 0, 0);
  const row = drawing.getImageData(0, Math.floor(height / 2), width, 1).data;
  const darkness = Array.from({ length: 10 }, (_, place) => {
    const at = Math.floor(((place + 0.5) / 10) * width) * 4;
    return Math.round((1 - (row[at] ?? 0) / 255) * 10) / 10;
  });
  return { width, height, darkness };
}

const pdf = {
  /** Opens a file. Returns what it says of itself, or the code of the failure. */
  open: async (text: string) => {
    const opened = await (await loadTextOpener(opens)).open(fileOf(text));
    if (!opened.ok) return opened.error.code;
    book = opened.value;
    const { title, authors, language, chapterCount, fixedPages } = book;
    return { title, authors, language, chapterCount, direction: fixedPages?.direction };
  },
  outline: async (): Promise<Outline> => valueOf(await openBook().countOutline(), "the outline"),
  /** Returns the paragraphs of a page. */
  textOf: async (page: number): Promise<readonly (string | null)[]> => {
    const { html } = valueOf(await openBook().loadChapter(page), "the page");
    const { body } = new DOMParser().parseFromString(html, "text/html");
    return [...body.children].map((paragraph) => paragraph.textContent);
  },
  draw: async (page: number, room: PageRoom): Promise<DrawnPage | string> => {
    const drawn = await openBook().fixedPages?.draw(page, room);
    if (drawn?.ok !== true) return drawn?.error.code ?? "The book has no pages.";
    return lookAt(drawn.value.bytes);
  },
  setFileGone: (isGone: boolean) => {
    isFileGone = isGone;
  },
};

Object.defineProperty(window, "pdf", { value: pdf });
