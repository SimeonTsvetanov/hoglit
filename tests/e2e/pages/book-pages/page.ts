// The page of the tests of engine.pages: a window that is nothing but the host of the pages. The specs beside it call the
// functions below inside the browser, through `window.bookPages`.
import type {
  Locator,
  OpenPages,
  PageDress,
  PagesShown,
  Publication,
  SelectedText,
  TappedLink,
  TappedPicture,
  TurnWay,
} from "@app/core/contracts";
import {
  beginningOf,
  ESCAPE_MESSAGE,
  findLostPlaces,
  PLAIN_DRESS,
  RENDERER_KIT,
  type RendererBench,
  valueOf,
} from "@app/core/contracts/kit";
import { pageRenderer } from "@app/engines/pages";
import { createWebFiles } from "@app/platform/files/web";
import { openPages, type Walls } from "../../../../packages/engines/src/pages/open-pages.ts";
import { prepareChapter } from "../../../../packages/engines/src/pages/prepare-chapter.ts";
import type { ChapterLoadEvent } from "../../../../packages/engines/src/vendor/foliate-js/paginator.js";
import { cut, cutIntoSentences, readText } from "./cut.ts";
import { countPagesMoved, hearsUs, makeDeaf, movePages, touchedAt } from "./frame-input.ts";
import { findHandles, readMarked, SELECTION_TOLD_MS, selectWords } from "./marked-words.ts";
import { countLayouts, timeToScreen, watchFrames } from "./frames.ts";
import { openSample } from "./open-sample.ts";
import { prepareRaw } from "./raw-chapter.ts";
import type { SampleFiles } from "./sample-files.ts";
import { clean, cleanAndSearch, findChangedTexts } from "./search-cleaned.ts";
import { listAllWords, listShownWords } from "./shown-words.ts";
import { createWalks } from "./walks.ts";

/** Which of the two walls of the module stand. The third, the policy, is put into the page by the spec. */
export interface StandingWalls {
  readonly isCleaned: boolean;
  readonly isFrameLocked: boolean;
}

/** A chapter to open, and the walls around it. */
interface Opening {
  readonly files: SampleFiles;
  readonly chapters: readonly string[];
  readonly chapter?: number;
  /** Where to begin, in the place of the beginning of `chapter`. */
  readonly place?: Locator;
  readonly walls?: StandingWalls;
  /** Whether its pictures never arrive. */
  readonly isWithoutPictures?: boolean;
  readonly columnCount?: PageDress["columns"]["count"];
  /** The size of the letters in pixels. Without it that of a browser, so that `1em` is 16 pixels in every spec. */
  readonly size?: number;
  /** Without it the book is laid out in pages. */
  readonly flow?: PageDress["flow"];
}

const host = document.querySelector("main") ?? document.body;
/** The page in the frame. The engine keeps it to itself; its event comes past here on its way down. */
let frame: Document | undefined;
let pages: OpenPages | undefined;
/** Whether the next frame hears nothing, as in Safari. */
let isDeaf = false;
/** What the reader has selected. */
let selected: SelectedText | undefined;
/** What arrived, in the order in which it did: taps, links, selections, keys, files, messages of scripts, refusals of the policy. */
const heard: string[] = [];
/** What the pages have asked the book for since it was opened: the numbers of chapters, and the names of pictures. */
const asked: { chapters: number[]; pictures: string[] } = { chapters: [], pictures: [] };
/** The addresses of pictures in memory that nobody has given back. */
const addresses = new Set<string>();

host.addEventListener(
  "load",
  (event) => {
    if (!(event instanceof CustomEvent)) return;
    const { doc } = (event as ChapterLoadEvent).detail; // because only the paginator sends such an event in the host
    frame = doc;
    if (isDeaf) makeDeaf(doc);
  },
  true,
);
// Not on the host: a key goes on from there as if it had been pressed on it, so it has to come by here.
window.addEventListener("keydown", (event) => {
  heard.push(`key ${event.ctrlKey ? "Control+" : ""}${event.code}`);
  event.preventDefault();
});
window.addEventListener("message", ({ data }) => {
  heard.push(String(data));
});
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

function wallsOf({ isCleaned, isFrameLocked }: StandingWalls): Walls {
  return {
    prepare: isCleaned ? prepareChapter : prepareRaw,
    createPaginator: () => {
      const paginator = document.createElement("foliate-paginator");
      if (!isFrameLocked) paginator.setAttribute("frame-scripts", "");
      return paginator;
    },
  };
}

/** Makes the frame of every book that is opened from now on deaf. */
function deafen(): void {
  isDeaf = true;
}

/** Whether a tap turns, as in the reading screen. */
let isTurnedByTap = false;

/** Lets every tap turn forward from now on. */
function turnOnTap(): void {
  isTurnedByTap = true;
}

/** Opens a sample that writes down what it is asked for. */
function openAsked({ files, chapters, isWithoutPictures = false }: Opening): Publication {
  const sample = openSample(files, chapters);
  asked.chapters = [];
  asked.pictures = [];
  return {
    ...sample,
    loadChapter: (chapter) => {
      asked.chapters.push(chapter);
      return sample.loadChapter(chapter);
    },
    loadPicture: (name) => {
      asked.pictures.push(name);
      return isWithoutPictures ? new Promise(() => undefined) : sample.loadPicture(name);
    },
  };
}

/** Closes what is open and shows a book from a chapter on. Without `walls` it goes through the door of the module, as the app does. */
async function open(opening: Opening): Promise<void> {
  const { chapter = 0, place = beginningOf(chapter), walls } = opening;
  const { columnCount = 1, size = 16, flow } = opening;
  close();
  const options = {
    host,
    publication: openAsked(opening),
    place,
    dress: { ...PLAIN_DRESS, size, flow, columns: { count: columnCount, gap: 0 } },
    onScroll: ({ place: { chapter }, isEnd }: PagesShown) =>
      heard.push(`scrolled to chapter ${String(chapter)}${isEnd ? ", the end" : ""}`),
    onTap: (across: number) => {
      heard.push(`tap ${across.toFixed(2)}`);
      if (isTurnedByTap) void turn("forward");
    },
    onSelect: (next: SelectedText | undefined) => {
      selected = next;
      heard.push(next === undefined ? "nothing is selected" : `selected ${next.words}`);
    },
    onMark: (id: string) => heard.push(`mark ${id}`),
    onLink: ({ name, isNoteMark }: TappedLink) =>
      heard.push(`link ${name}, ${isNoteMark ? "the mark of a note" : "a place"}`),
    isMiddle: (across: number) => across > 0.25 && across < 0.625,
    glass: {
      label: () => "Look closer",
      onOpen: ({ description }: TappedPicture) => heard.push(`picture ${description}`),
    },
  };
  const opened = await (walls === undefined
    ? pageRenderer.open(options)
    : openPages(options, wallsOf(walls)));
  pages = valueOf(opened, "the pages");
}

function close(): void {
  pages?.close();
  pages = undefined;
}

/** Lets files be dropped on the window, as `shell.import` does, and writes down what the app would hear. */
function receiveFiles(): void {
  createWebFiles().receiveWith({
    receive: ({ files }) => heard.push(...files.map(({ name }) => `dropped ${name}`)),
    hover: (isOver) => heard.push(isOver ? "something is held over it" : "nothing is held over it"),
  });
}

/** Returns the page inside the frame. */
function shownPage(): Document {
  if (frame === undefined || host.firstChild === null) throw new Error("No chapter is shown.");
  return frame;
}

/** Returns the words that can be read now. */
function shownWords(): readonly string[] {
  return frame === undefined || host.firstChild === null ? [] : listShownWords(frame);
}

/** Turns once, and tells whether the end of the book stands on the page. */
async function turn(way: TurnWay): Promise<boolean> {
  return valueOf(await openedPages().turn(way), "the turn").isEnd;
}

/** Returns the open pages, so that a spec can ask them for everything that the app can. */
function openedPages(): OpenPages {
  if (pages === undefined) throw new Error("No book is open.");
  return pages;
}

/** Gives the host a share of the window, and waits until the pages stand in it. */
async function resize(shareOf: { readonly width: number; readonly height: number }): Promise<void> {
  host.style.width = `${String(shareOf.width * 100)}vw`;
  host.style.height = `${String(shareOf.height * 100)}vh`;
  // The engine hears of it before the next frame, and what follows that is done in the one after it.
  for (let frames = 0; frames < 2; frames += 1) await new Promise(requestAnimationFrame);
}

/** Returns every word of a book as its files have it, in the way of {@link shownWords}. */
async function listWords({ files, chapters }: Opening): Promise<readonly string[]> {
  const publication = openSample(files, chapters);
  const words: string[] = [];
  for (const [index, path] of chapters.entries()) {
    const { html } = valueOf(await publication.loadChapter(index), path);
    words.push(...listAllWords(html));
  }
  return words;
}

/** Returns the middle of an element of the book, as a point of the window. */
function pointOn(selector: string): { readonly x: number; readonly y: number } {
  const page = shownPage();
  const element = page.querySelector(selector);
  const around = page.defaultView?.frameElement?.getBoundingClientRect();
  if (element === null || around === undefined) throw new Error(`The page has no ${selector}.`);
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: around.left + left + width / 2, y: around.top + top + height / 2 };
}

/** Taps on what a finger touches at a point of the window, at once: Playwright cannot promise a time between two fingers. */
function tapAt(x: number, y: number): void {
  const touched = touchedAt(shownPage(), x, y);
  const box = touched.ownerDocument === document ? null : shownPage().defaultView?.frameElement;
  const { left, top } = box?.getBoundingClientRect() ?? { left: 0, top: 0 }; // because a frame counts from its own corner
  const place = { clientX: x - left, clientY: y - top };
  touched.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true, ...place }));
}

/** Presses everything in the chapter that could answer. */
function pressAll(): void {
  const page = shownPage();
  for (const element of page.querySelectorAll<HTMLElement>("a, button, summary, [onclick]")) {
    element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  }
}

const createBench = (walls?: Walls): RendererBench => ({
  open: (options) =>
    walls === undefined
      ? pageRenderer.open({ ...options, host })
      : openPages({ ...options, host }, walls),
  read: () => shownWords().join(" "),
  readMarked: () => (frame === undefined ? "" : readMarked(frame)),
  select: async (words) => {
    selectWords(shownPage(), words);
    await new Promise((resolve) => setTimeout(resolve, SELECTION_TOLD_MS));
  },
  resize,
  isEmpty: () => host.firstChild === null,
  listEscapes: async () => {
    const requests = await window.listOutsideRequests();
    return [...heard.filter((message) => message.startsWith(ESCAPE_MESSAGE)), ...requests];
  },
});

/** Runs one promise of the renderer kit, and rejects when it is broken. */
async function runPromise(promise: string, renderer: "real" | "broken"): Promise<void> {
  const check = RENDERER_KIT.find((candidate) => candidate.promise === promise);
  if (check === undefined) {
    throw new Error(`The kit has no promise "${promise}". Copy its sentence from RENDERER_KIT.`);
  }
  const walls = wallsOf({ isCleaned: false, isFrameLocked: false });
  await check.run(createBench(renderer === "broken" ? walls : undefined));
}

/** Returns the places in chapters of a sample that the pages lose, as the promise of the kit has it. */
const findLostPlacesIn = ({ files, chapters }: Opening): Promise<readonly string[]> =>
  findLostPlaces(createBench(), openSample(files, chapters));

const bookPages = {
  countLayouts,
  deafen,
  tapAt,
  receiveFiles,
  hearsUs: () => hearsUs(shownPage()),
  touchedAt: (x: number, y: number) => touchedAt(shownPage(), x, y),
  movePages: (count: number) => {
    movePages(shownPage(), count);
  },
  countPagesMoved: () => countPagesMoved(shownPage()),
  open,
  close,
  clean,
  cleanAndSearch,
  cut,
  cutIntoSentences,
  readText,
  findChangedTexts,
  findLostPlacesIn,
  openedPages,
  readMarked: () => readMarked(shownPage()),
  handles: () => findHandles(shownPage()),
  selected: () => selected,
  selectWords: (words: string) => {
    selectWords(shownPage(), words);
  },
  plainDress: PLAIN_DRESS,
  runPromise,
  pointOn,
  pressAll,
  shownWords,
  turn,
  turnOnTap,
  listWords,
  ...createWalks({ shownWords, turn }),
  shownPage,
  timeToScreen,
  watchFrames,
  heard,
  asked,
  addresses,
};

declare global {
  interface Window {
    /** What a spec may call inside the browser. */
    bookPages: typeof bookPages;
    /** Given by the spec: waits a moment and returns the outside addresses that were asked for. */
    listOutsideRequests: () => Promise<readonly string[]>;
  }
}

window.bookPages = bookPages;
