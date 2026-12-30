// The page of the tests of engine.fixed: a window that is nothing but the host of the pages. The comics and PDFs come from the spec, as
// text in Base64, and are opened by the engines that open them in the app.
import type { BookFile, OpenPages, PageDress, TurnWay } from "@app/core/contracts";
import { beginningOf, loadTextOpener, PLAIN_DRESS, valueOf } from "@app/core/contracts/kit";
import { engineComic } from "@app/engines/comic";
import { fixedRenderer } from "@app/engines/fixed";
import { enginePdf } from "@app/engines/pdf";

/** A comic to open. */
interface Opening {
  readonly comic: string;
  /** The file is a PDF, whose pages can be drawn in any size. */
  readonly isPdf?: boolean;
  readonly columns?: 1 | 2;
  readonly fit?: PageDress["fit"];
  /** Without it the book is laid out in pages. */
  readonly flow?: PageDress["flow"];
  readonly page?: number;
  /** How long a turn moves. Without it nothing moves. */
  readonly slideMs?: number;
}

/** One page as it is seen, in CSS pixels of the window. */
export interface SeenPage {
  /** "3 / 9". */
  readonly name: string;
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

const host = document.querySelector("main") ?? document.body;
let pages: OpenPages | undefined;
/** Whether the file cannot be reached, as when its folder has moved. */
let isFileGone = false;
/** What arrived: taps and swipes, in the order in which they did. */
const heard: string[] = [];
/** The addresses of pictures in memory that nobody has given back. */
const addresses = new Set<string>();
const makeAddress = URL.createObjectURL.bind(URL);
const giveBack = URL.revokeObjectURL.bind(URL);
URL.createObjectURL = (blob) => {
  const address = makeAddress(blob);
  addresses.add(address);
  return address;
};
URL.revokeObjectURL = (address) => {
  addresses.delete(address);
  giveBack(address);
};

const dressOf = ({
  columns = 1,
  fit,
  flow,
}: Pick<Opening, "columns" | "fit" | "flow">): PageDress => ({
  ...PLAIN_DRESS,
  columns: { count: columns, gap: 0 },
  fit,
  flow,
});

/** Reads a comic as the app does: from a `Blob`. */
function fileOf(comic: string): BookFile {
  const blob = new Blob([Uint8Array.from(atob(comic), (sign) => sign.charCodeAt(0))]);
  return {
    size: blob.size,
    read: async (from, to) =>
      isFileGone
        ? { ok: false, error: { code: "STORAGE_BLOCKED" } }
        : { ok: true, value: new Uint8Array(await blob.slice(from, to).arrayBuffer()) },
  };
}

/** Opens a comic and shows it. Returns the code of the failure, if there was one. */
async function open(opening: Opening): Promise<string | undefined> {
  const { opens } = opening.isPdf === true ? enginePdf : engineComic;
  if (opens === undefined) throw new Error("The manifest names no opener.");
  const opener = await loadTextOpener(opens);
  const publication = valueOf(await opener.open(fileOf(opening.comic)), "the comic");
  const { page = 0, slideMs = 0 } = opening;
  const opened = await fixedRenderer.open({
    host,
    publication,
    place: beginningOf(page),
    dress: dressOf(opening),
    slideMs: () => slideMs,
    isMiddle: (across) => across > 0.3 && across < 0.7,
    onTap: (across) => heard.push(`tap ${across.toFixed(1)}`),
    onScroll: ({ page: shown, isEnd }) =>
      heard.push(`scrolled to ${String(shown?.number)}${isEnd ? ", the end" : ""}`),
    onSwipe: (way) => {
      heard.push(`swipe ${way}`);
      void turn(way);
    },
  });
  if (!opened.ok) return opened.error.code;
  pages = opened.value;
  return undefined;
}

function openedPages(): OpenPages {
  if (pages === undefined) throw new Error("No book is open.");
  return pages;
}

/** Returns how many points the first page that is seen has for each pixel of the screen, across. */
function sharpness(): number {
  const [image] = host.querySelectorAll("img");
  const [page] = seen();
  if (image === undefined || page === undefined) return 0;
  return image.naturalWidth / (page.width * devicePixelRatio);
}

/** Turns once. Returns the number of the page and whether the end is seen, or the code of the failure. */
async function turn(way: TurnWay): Promise<string> {
  const turned = await openedPages().turn(way);
  if (!turned.ok) return turned.error.code;
  const { page, isEnd } = turned.value;
  return `${String(page?.number)} of ${String(page?.count)}${isEnd ? ", the end" : ""}`;
}

/** Returns the pages that can be seen, from the left to the right, and on a roll from above. */
function seen(): readonly SeenPage[] {
  const window = host.getBoundingClientRect();
  return [...host.querySelectorAll("img")]
    .map((image) => ({ name: image.alt, ...drawnIn(image, image.getBoundingClientRect()) }))
    .filter(({ left, width }) => left + width > window.left + 1 && left < window.right - 1)
    .filter(({ top, height }) => top + height > window.top + 1 && top < window.bottom - 1)
    .toSorted((one, other) => one.left - other.left || one.top - other.top);
}

/** Returns where the picture lies in its box, as `object-fit: contain` draws it. */
function drawnIn(image: HTMLImageElement, box: DOMRect): Omit<SeenPage, "name"> {
  const by = Math.min(box.width / image.naturalWidth, box.height / image.naturalHeight);
  const [width, height] = [image.naturalWidth * by, image.naturalHeight * by];
  const [placed = "50%"] = getComputedStyle(image).objectPosition.split(" ");
  const share = Number.parseFloat(placed) / 100;
  return {
    left: Math.round(box.left + (box.width - width) * share),
    top: Math.round(box.top + (box.height - height) / 2),
    width: Math.round(width),
    height: Math.round(height),
  };
}

const fixedPages = {
  open,
  turn,
  seen,
  sharpness,
  heard,
  addresses,
  goTo: async (page: number) => valueOf(await openedPages().goTo(beginningOf(page)), "the page"),
  /** Returns the code of the failure. */
  tryToGo: async (page: number) => {
    const gone = await openedPages().goTo(beginningOf(page));
    return gone.ok ? undefined : gone.error.code;
  },
  wear: (dress: Pick<Opening, "columns" | "fit" | "flow">) => openedPages().wear(dressOf(dress)),
  openedPages,
  setFileGone: (isGone: boolean) => {
    isFileGone = isGone;
  },
  close: () => {
    openedPages().close();
  },
  /** What stands in the window as text: the number of a damaged page. */
  text: () => host.innerText,
  isEmpty: () => host.firstChild === null,
};

declare global {
  interface Window {
    /** What a spec may call inside the browser. */
    fixedPages: typeof fixedPages;
  }
}
window.fixedPages = fixedPages;
