// The pages of a book in the element that the screen has for them, in the dress that the reader has chosen, until it closes.
import type { ModuleContext, Outline, PageDress, PagesShown } from "@app/core/contracts";
import { followLook, type PageColour, pageColourFor } from "../../shell/look/index.ts";
import { followFont } from "./follow-font.ts";
import { readDress } from "./page-dress.ts";
import { type Reading, type ReadingView, startReading } from "./reading.ts";
import { openTextSettings } from "./text-settings.ts";

/** What the screen hears of it. */
interface Listeners {
  readonly onView: (view: ReadingView) => void;
  /** The colour of the page, also for what stands around it. */
  readonly onPageColour: (colour: PageColour) => void;
  /** Hears which page is open. */
  readonly onShown: (shown: PagesShown, outline: Outline | undefined) => void;
  /** Hears of each tap that counts: whether it turns the page or lies in the middle. */
  readonly onTouch: (where: "edge" | "middle") => void;
}

/** What the screen can do with it. As long as the book is still opening, only `close` does something. */
export type DressedReading = Pick<Reading, "turn" | "jump" | "touch" | "close">;

/** Opens a book in an empty element. Each choice in the sheet "Text" is seen on its pages at once. */
export function readInDress(
  context: ModuleContext,
  bookId: string,
  box: HTMLElement,
  { onView, onPageColour, onShown, onTouch }: Listeners,
): DressedReading {
  // An element of its own for each reading. While developing React runs an effect twice, and the pages of the first
  // reading would still be leaving when those of the second come.
  const host = document.createElement("div");
  host.className = "reader-host";
  box.append(host);
  const settings = openTextSettings(context, bookId);
  const font = followFont(() => settings.current().font);
  let reading: Reading | undefined;
  let isLeft = false;

  const colourNow = (): PageColour => pageColourFor(settings.current().pageColour);
  const dressHost = (): PageDress => {
    const colour = colourNow();
    host.dataset["pageColour"] = colour;
    onPageColour(colour);
    return readDress(host, settings.current(), font.now());
  };
  const wear = (): void => {
    void reading?.wear(dressHost());
  };
  const followChoice = async (): Promise<void> => {
    wear();
    if ((await font.follow()) && !isLeft) wear();
  };
  const followVisibility = (): void => {
    if (document.hidden) reading?.hide();
    else reading?.show();
  };

  void settings.ready.then(font.begin).then(() => {
    if (isLeft) return;
    void settings.keepForBook();
    reading = startReading(context, { bookId, host, dress: dressHost(), onView, onShown, onTouch });
    followVisibility(); // a book can be opened again in a tab that nobody looks at
  });
  const endSettings = settings.subscribe(() => void followChoice());
  // In the evening the look changes by itself, and the page of a reader who has chosen no colour with it.
  const endLook = followLook(() => {
    if (colourNow() !== host.dataset["pageColour"]) wear();
  });
  // A phone may end an app that is not in front, without a word. Not at `pagehide` too: a page that is being left cannot
  // read a record any more, and without that nothing is written. So a turn writes its place at once, and the recorder saves
  // the session every 30 seconds.
  document.addEventListener("visibilitychange", followVisibility);
  return {
    turn: async (way) => reading?.turn(way),
    jump: async (to) => reading?.jump(to),
    touch: () => reading?.touch(),
    close: () => {
      isLeft = true;
      document.removeEventListener("visibilitychange", followVisibility);
      endLook();
      endSettings();
      settings.end();
      reading?.close();
      host.remove();
    },
  };
}
