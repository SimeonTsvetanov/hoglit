// The pages of a book in the element that the screen has for them, in the dress that the reader has chosen, until it closes.
import type { ModuleContext, PageDress } from "@app/core/contracts";
import type { ReadingSettings } from "@app/core/library";
import type { Spread } from "../../shell/layers/index.ts";
import {
  followLook,
  giveBarsTo,
  pageColourFor,
  paintPage,
  type ShownColour,
} from "../../shell/look/index.ts";
import { followFont } from "./follow-font.ts";
import { dressAlike, readDress } from "./page-dress.ts";
import { type Reading, type ReadingOptions, startReading } from "./reading.ts";
import { placeText } from "./spread.ts";
import { openTextSettings } from "./text-settings.ts";
import { USUAL } from "./text-steps.ts";

/** What the screen hears of it. */
interface Listeners extends Pick<
  ReadingOptions,
  "onView" | "onShown" | "onTouch" | "onSelect" | "onMark" | "onLink" | "glass"
> {
  readonly onPaint: (paint: Paint) => void;
}

/** What the screen draws itself, so that it goes with the page. */
export interface Paint {
  /** The colour of the page, also for what stands around it. */
  readonly pageColour: ShownColour;
  /** How warm the light over the page is, in percent. */
  readonly warmLight: number;
  /** The book is one roll, on which no edge turns a page. */
  readonly isRoll: boolean;
}

/** What the screen can do with it. As long as the book is still opening, only `close` does something. */
export interface DressedReading extends Pick<
  Reading,
  | "turn"
  | "jump"
  | "findLink"
  | "touch"
  | "readAloud"
  | "mark"
  | "seenMarks"
  | "deselect"
  | "readText"
  | "close"
> {
  /** Takes the two pages of the window, when it has them, and lays the text out for them. The place stays. */
  readonly stand: (spread: Spread | undefined) => void;
}

/** Opens a book in an empty element. Each choice in the sheet "Text" is seen on its pages at once. */
export function readInDress(
  context: ModuleContext,
  bookId: string,
  box: HTMLElement,
  { onPaint, ...listeners }: Listeners,
): DressedReading {
  const host = addHost(box);
  const settings = openTextSettings(context, bookId);
  const font = followFont(context, {
    chosen: () => settings.current().font,
    onOther: () => {
      wear();
    },
  });
  let reading: Reading | undefined;
  let isLeft = false;
  let spread: Spread | undefined;
  /** What the pages have on. Nothing before they are asked for. */
  let worn: ReadingSettings | undefined;

  const dressHost = (): PageDress => {
    worn = settings.current();
    onPaint(paint(host, worn));
    const columns = stand(host, worn, spread);
    return readDress(host, worn, { font: font.now(), columns });
  };
  const wear = (): void => void reading?.wear(dressHost());
  /** Lays the pages out only for what is seen on them: a thumb on the line of the light asks for it with every movement. */
  const hearChoice = (): void => {
    if (worn && dressAlike(worn, settings.current())) onPaint(paint(host, settings.current()));
    else wear();
  };
  const followVisibility = (): void => (document.hidden ? reading?.hide() : reading?.show());

  void settings.ready.then(font.begin).then(() => {
    if (isLeft) return;
    void settings.keepForBook();
    reading = startReading(context, { bookId, host, dress: dressHost(), ...listeners });
    followVisibility(); // a book can be opened again in a tab that nobody looks at
  });
  const ends = [
    settings.subscribe(hearChoice),
    settings.subscribe(font.follow),
    font.end,
    settings.end,
    followPageColour(() => settings.current().pageColour, wear),
    hearVisibility(followVisibility),
    giveBarsTo,
    hearTapsBeside(box, (across) => reading?.tap(across)),
  ];
  return {
    stand: (next) => {
      spread = next;
      if (reading !== undefined) wear();
    },
    ...waysInto(() => reading),
    close: () => {
      isLeft = true;
      for (const end of ends) end();
      reading?.close();
      host.remove();
    },
  };
}

/** Gives the element of the pages its colour, and the bars of the phone the same, as warm as the light makes it. */
function paint(
  host: HTMLElement,
  { pageColour: chosen, warmLight = USUAL.warmLight, flow = USUAL.flow }: ReadingSettings,
): Paint {
  const pageColour = pageColourFor(chosen);
  paintPage(host, pageColour);
  giveBarsTo(host, warmLight);
  return { pageColour, warmLight, isRoll: flow === "roll" };
}

/** What the screen does with the pages, also while they are not there yet: then nothing happens. */
function waysInto(reading: () => Reading | undefined): Omit<DressedReading, "stand" | "close"> {
  return {
    turn: async (way) => reading()?.turn(way),
    jump: async (to, begin) => reading()?.jump(to, begin),
    findLink: async (name) => reading()?.findLink(name),
    touch: () => reading()?.touch(),
    readAloud: (isReadAloud) => reading()?.readAloud(isReadAloud),
    mark: (marks) => reading()?.mark(marks),
    seenMarks: () => reading()?.seenMarks() ?? [],
    deselect: () => reading()?.deselect(),
    readText: (chapter) => reading()?.readText(chapter) ?? new Promise(() => undefined),
  };
}

/** Hears when the page gets another colour by itself: in the evening the look changes, and with it a page without a choice. */
function followPageColour(chosen: () => string | undefined, onOther: () => void): () => void {
  let before = pageColourFor(chosen());
  return followLook(() => {
    const now = pageColourFor(chosen());
    if (now === before) return;
    before = now;
    onOther();
  });
}

/**
 * Adds an element of its own for each reading. While developing React runs an effect twice, and the pages of the first
 * reading would still be leaving when those of the second come.
 */
function addHost(box: HTMLElement): HTMLElement {
  const host = document.createElement("div");
  host.className = "reader-host";
  box.append(host);
  return host;
}

/**
 * Hears when the app goes to the back or comes to the front: a phone may end one that is not in front, without a word. Not at
 * `pagehide` too: a page that is being left cannot read a record any more, and without that nothing is written. So a turn
 * writes its place at once, and the recorder saves the session every 30 seconds.
 */
function hearVisibility(follow: () => void): () => void {
  document.addEventListener("visibilitychange", follow);
  return () => {
    document.removeEventListener("visibilitychange", follow);
  };
}

/** Puts the element of the pages where the text belongs in the window, and says how many pages of it stand side by side. */
function stand(
  host: HTMLElement,
  { columns: chosen, flow }: ReadingSettings,
  spread: Spread | undefined,
): PageDress["columns"] {
  const { columns, before, after } = placeText(
    spread,
    // Nobody scrolls a line of text that goes over a hinge.
    flow === "roll" && spread?.hasHinge === true ? 1 : chosen,
  );
  host.dataset["columns"] = String(columns.count);
  host.style.marginLeft = `${String(before)}px`;
  host.style.marginRight = `${String(after)}px`;
  return columns;
}

/** Beside a hinge the pages do not fill their box. A tap there does what it would do on them. */
function hearTapsBeside(box: HTMLElement, tap: (across: number) => void): () => void {
  const hear = ({ target, clientX }: MouseEvent): void => {
    const { left, width } = box.getBoundingClientRect();
    if (target === box) tap((clientX - left) / width);
  };
  box.addEventListener("click", hear);
  return () => {
    box.removeEventListener("click", hear);
  };
}
