// A book whose pages are pictures, as one long roll under the window.
import type {
  OpenPages,
  PageDress,
  PagesOptions,
  PagesShown,
  Result,
  TurnWay,
} from "@app/core/contracts";
import { createRollScroller, type RollScroller, widestOnRoll } from "@app/engines/pages/renderers";
import { createPageMarks, placeOf } from "../page-places.ts";
import { BY_TAPS, LARGEST, type Point, STEP_DOWN } from "../zoom.ts";
import type { RollZoom } from "./roll-hands.ts";
import { RollPages, type Stretch } from "./roll-pages.ts";

/** So many windows before and behind the one that is seen the pages are drawn. */
const NEAR = { ahead: 2, back: 1 } as const;
/** So many windows away their pictures are given back. */
const FAR = { ahead: 5, back: 5 } as const;
const IN_WINDOW = { ahead: 0, back: 0 } as const;
/** An end so little below the window is seen. */
const NEARLY = 2;

const DONE: Result<void> = { ok: true, value: undefined };

/** Shows the pages, and leads the reader over them. */
export class FixedRoll implements Pick<OpenPages, "shown" | "seenMarks" | "mark" | "close"> {
  readonly #options: PagesOptions<HTMLElement>;
  readonly #scroller: RollScroller;
  readonly #pages: RollPages;
  readonly #marks = createPageMarks(() => this.#seen());
  #dress: PageDress;
  /** So many times as wide as the window. */
  #scale = 1;
  #page: number;
  #pinched: { readonly by: number; readonly from: Point; readonly to: Point } | undefined;
  #isTending = false;
  #isClosed = false;

  constructor(options: PagesOptions<HTMLElement>, fixedPages: RollPagesOf) {
    const { host, slideMs, publication, dress, place } = options;
    this.#options = options;
    this.#dress = dress;
    this.#page = Math.min(place?.chapter ?? 0, publication.chapterCount - 1);
    this.#scroller = createRollScroller({
      ...{ host, slideMs },
      onMove: () => void this.#tend(),
      onRest: () => {
        this.#takePlace();
        options.onScroll?.(this.shown());
      },
      onResize: () => {
        this.#keep(() => {
          this.#lay();
        });
        void this.#tend();
      },
    });
    const { element, strip } = this.#scroller;
    // Fingers touch the window. On a picture that is changed for a sharper one meanwhile, the browser would tell nobody where they go.
    strip.style.pointerEvents = "none";
    element.setAttribute("role", "document");
    element.ariaLabel = publication.title;
    this.#pages = new RollPages({
      ...{ strip, fixedPages, pageCount: publication.chapterCount },
      keepStill: (change) => {
        this.#keep(change);
      },
    });
    this.#paint();
    this.#lay();
  }

  /** Stands in the host as long as the book is open. */
  get element(): HTMLElement {
    return this.#scroller.element;
  }

  /** Shows the beginning of a page, once it is drawn. After a failure the reader is still where he was. */
  async show(page: number): Promise<Result<PagesShown>> {
    const wanted = Math.min(page, this.#options.publication.chapterCount - 1);
    const drawn = await this.#pages.draw(wanted);
    if (!drawn.ok) return drawn;
    this.#scroller.moveTo(this.#pages.where(wanted).top);
    this.#page = wanted;
    void this.#tend();
    return { ok: true, value: this.shown() };
  }

  /** Goes on by nearly a window. */
  async turn(way: TurnWay): Promise<Result<PagesShown>> {
    const { top, slideTo } = this.#scroller;
    const step = this.#height() * STEP_DOWN * (way === "forward" ? 1 : -1);
    const drawn = await this.#drawIn({ from: top() + step, to: top() + step + this.#height() });
    if (!drawn.ok) return drawn;
    slideTo(top() + step);
    this.#takePlace();
    return { ok: true, value: this.shown() };
  }

  wear(dress: PageDress): void {
    this.#dress = dress;
    this.#paint();
    this.#keep(() => {
      this.#lay();
    });
    void this.#tend();
  }

  readonly shown = (): PagesShown => {
    const count = this.#options.publication.chapterCount;
    const number = this.#page + 1;
    const { strip, top } = this.#scroller;
    const isEnd = strip.offsetHeight - top() - this.#height() < NEARLY;
    return { place: placeOf(this.#page, count), isEnd, page: { number, last: number, count } };
  };

  readonly mark: OpenPages["mark"] = (marks) => {
    this.#marks.mark(marks);
  };

  readonly seenMarks: OpenPages["seenMarks"] = () => this.#marks.seenMarks();

  /** A tap ends the movement of the reader. */
  readonly rest = (): void => {
    this.#scroller.rest();
  };

  readonly close = (): void => {
    this.#isClosed = true;
    this.#pages.release();
    this.#scroller.close();
  };

  /** What hands make larger. */
  readonly zoom: RollZoom = {
    by: (times, at) => {
      this.#zoomTo(this.#scale * times, at, at);
    },
    byTaps: (at) => {
      this.#zoomTo(this.#scale > 1.01 ? 1 : BY_TAPS, at, at);
    },
    pinch: (times, from, to) => {
      const by = Math.min(LARGEST, Math.max(1, this.#scale * times)) / this.#scale;
      this.#pinched = { by, from, to };
      const { element, strip } = this.#scroller;
      const [x, y] = [element.scrollLeft + from.x - strip.offsetLeft, element.scrollTop + from.y];
      const aside = `translate(${String(to.x - from.x)}px, ${String(to.y - from.y)}px)`;
      Object.assign(strip.style, {
        willChange: "transform",
        transformOrigin: `${String(x)}px ${String(y)}px`,
        transform: `${aside} scale(${String(by)})`,
      });
    },
    endPinch: () => {
      const pinched = this.#pinched;
      this.#pinched = undefined;
      Object.assign(this.#scroller.strip.style, {
        ...{ willChange: "", transformOrigin: "", transform: "" },
      });
      if (pinched !== undefined) {
        this.#zoomTo(this.#scale * pinched.by, pinched.from, pinched.to);
      }
    },
  };

  #zoomTo(scale: number, from: Point, to: Point): void {
    this.#scale = Math.min(LARGEST, Math.max(1, scale));
    this.#keep(
      () => {
        this.#lay();
      },
      from,
      to,
    );
    this.#takePlace();
  }

  #height(): number {
    return this.#scroller.size()?.height ?? 0;
  }

  /** Makes the pages as wide as they are to be seen. */
  #lay(): void {
    const { element, strip, size } = this.#scroller;
    const room = size();
    if (room === undefined) return;
    const width = Math.min(room.width, widestOnRoll(this.#dress)) * this.#scale;
    Object.assign(strip.style, { width: `${String(width)}px`, margin: "0 auto" });
    element.style.overflowX = width > room.width ? "auto" : "hidden";
  }

  #paint(): void {
    const { paperColour: background, textColour: color } = this.#dress;
    Object.assign(this.#scroller.element.style, { background, color });
  }

  /** Does something with the pages, and brings what stood at one point of the window to the same one, or to another. */
  #keep(change: () => void, from: Point = this.#topMiddle(), to: Point = from): void {
    const { element, strip, top, moveTo } = this.#scroller;
    const line = top() + from.y;
    const page = this.#pages.pageAt(line);
    const before = this.#pages.where(page);
    const down = (line - before.top) / Math.max(1, before.height);
    const across =
      (element.scrollLeft + from.x - strip.offsetLeft) / Math.max(1, strip.offsetWidth);
    change();
    if (this.#scroller.size() === undefined) return;
    const after = this.#pages.where(page);
    moveTo(after.top + down * after.height - to.y);
    element.scrollLeft = strip.offsetLeft + across * strip.offsetWidth - to.x;
  }

  #topMiddle(): Point {
    return { x: (this.#scroller.size()?.width ?? 0) / 2, y: 0 };
  }

  /** The place is the first page of which one sees the half, or that fills half of the window. */
  #takePlace(): void {
    const height = this.#height();
    if (height === 0) return;
    const [from, to] = [this.#scroller.top(), this.#scroller.top() + height];
    const isRead = (page: number): boolean => {
      const { top, height: own } = this.#pages.where(page);
      return Math.min(to, top + own) - Math.max(from, top) >= Math.min(own, height) / 2 - NEARLY;
    };
    this.#page = this.#seen().find(isRead) ?? this.#seen()[0] ?? this.#page;
    void this.#tend();
  }

  #around({ ahead, back }: { readonly ahead: number; readonly back: number }): Stretch {
    const [top, height] = [this.#scroller.top(), this.#height()];
    return { from: top - back * height, to: top + (1 + ahead) * height };
  }

  #seen(): readonly number[] {
    return this.#pages.within(this.#around(IN_WINDOW));
  }

  async #drawIn(stretch: Stretch): Promise<Result<void>> {
    for (const page of this.#pages.within(stretch)) {
      const drawn = this.#pages.isBare(page) ? await this.#pages.draw(page) : DONE;
      if (!drawn.ok) return drawn;
    }
    return DONE;
  }

  /** Finds the next page near the window that has to be drawn: first what comes, then what was. */
  #findBare(): number | undefined {
    const bare = this.#pages.within(this.#around(NEAR)).filter((page) => this.#pages.isBare(page));
    const first = this.#pages.pageAt(this.#scroller.top());
    return bare.find((page) => page >= first) ?? bare.at(-1);
  }

  /** Draws what is near, and gives back what is far. A page that fails is tried again the next time. */
  async #tend(): Promise<void> {
    if (this.#isTending || this.#height() === 0) return;
    this.#isTending = true;
    for (let page = this.#findBare(); page !== undefined; page = this.#findBare()) {
      const drawn = await this.#pages.draw(page);
      if (!drawn.ok || this.#isGone()) break;
    }
    this.#isTending = false;
    if (!this.#isGone()) this.#pages.releaseBeyond(this.#around(FAR));
  }

  #isGone(): boolean {
    return this.#isClosed;
  }
}

/** The pages as their format gives them. */
type RollPagesOf = ConstructorParameters<typeof RollPages>[0]["fixedPages"];
