// The roll as moves.ts leads the reader over it, and as his own hand does.
import type {
  OpenPages,
  PageDress,
  PageMark,
  PagesOptions,
  Result,
  TurnWay,
} from "@app/core/contracts";
import type { Opening } from "../book-places.ts";
import type { PieceViewer } from "../moves.ts";
import type { NearChapters } from "../near-chapters.ts";
import { createHeldLine, type HeldLine } from "./held-line.ts";
import { RollPieces } from "./roll-pieces.ts";
import { findRollPlace, type RollPlace } from "./roll-place.ts";
import type { RollRoom } from "./roll-room.ts";
import { createRollScroller, type RollScroller } from "./roll-scroller.ts";
import { RollStrip } from "./roll-strip.ts";

/** So many lines stay in the window when a key or a button leads to the next one: the eye finds them again. */
const LINES_KEPT = 2;

/** Shows a book as a roll. */
export class RollViewer
  implements PieceViewer, Pick<OpenPages, "deselect" | "seenMarks" | "mark" | "close">
{
  readonly #options: PagesOptions<HTMLElement>;
  readonly #tellMoved: () => void;
  readonly #scroller: RollScroller;
  readonly #line: HeldLine;
  readonly #pieces: RollPieces;
  readonly #strip: RollStrip;
  readonly #gone = Promise.withResolvers<undefined>();
  #dress: PageDress;
  #place: RollPlace | undefined;
  /** Where the window was when its line was held the last time. */
  #heldAt = 0;
  /** The reader has moved the roll, and nobody has heard of it, because he has selected something. */
  #isUntold = false;

  /** @param tellMoved - Called when the roll rests after a movement by hand. */
  constructor(options: PagesOptions<HTMLElement>, chapters: NearChapters, tellMoved: () => void) {
    this.#options = options;
    this.#tellMoved = tellMoved;
    this.#dress = options.dress;
    const scroller = createRollScroller({
      ...options,
      onMove: () => {
        this.#followHand();
      },
      onRest: () => {
        this.#takePlace();
        this.#tell();
      },
      onResize: () => {
        if (this.#place !== undefined) void this.#strip.wear(this.#room());
      },
    });
    this.#scroller = scroller;
    const onTap = (across: number): void => {
      scroller.rest();
      options.onTap(across);
    };
    this.#line = createHeldLine(scroller);
    const line = this.#line;
    this.#pieces = new RollPieces({
      ...{ ...options, onTap, chapters, line, strip: scroller.strip },
      ...{ gone: this.#gone.promise, room: this.#room() },
      onSelect: (selected) => {
        options.onSelect?.(selected);
        if (selected === undefined && this.#isUntold) this.#tell();
      },
    });
    this.#strip = new RollStrip({ scroller, chapters, line, pieces: this.#pieces });
    this.#paint();
    listenBeside(scroller, { onTap });
  }

  /** Stands in the host as long as the book is open. */
  get element(): HTMLElement {
    return this.#scroller.element;
  }

  readonly show = async (opening: Opening): Promise<void> => {
    const { at, from } = opening;
    await this.#strip.show(opening);
    this.#place = { at, letter: typeof from === "number" ? from : 0 };
    if (typeof from !== "number") this.#takePlace();
    void this.#strip.tend();
  };

  readonly turn = async (way: TurnWay): Promise<Result<boolean>> => {
    const { height, dress } = this.#room();
    if (height === 0) return { ok: true, value: true }; // the app hides it, so there is no next window
    const kept = LINES_KEPT * dress.size * dress.lineSpacing;
    const stepped = await this.#strip.step(way, Math.max(height / 2, height - kept));
    if (!stepped.ok) return stepped;
    this.#takePlace();
    return { ok: true, value: true };
  };

  readonly wear = (dress: PageDress): Promise<void> => {
    this.#dress = dress;
    this.#paint();
    return this.#strip.wear(this.#room());
  };

  readonly where = (): ReturnType<PieceViewer["where"]> => {
    if (!this.#options.host.isConnected || this.#place === undefined) return undefined;
    return { ...this.#place, isEnd: this.#strip.isEnd() };
  };

  readonly close = (): void => {
    this.#place = undefined;
    this.#gone.resolve(undefined);
    this.#pieces.clear();
    this.#scroller.close();
  };

  deselect(): void {
    this.#pieces.deselect();
  }

  mark(marks: readonly PageMark[]): void {
    this.#pieces.mark(marks);
  }

  /** Returns the ids of the marks that the window shows. A line of which more than half is cut off is not seen: nobody can read it. */
  seenMarks(): readonly string[] {
    const { height } = this.#room();
    return this.#strip.seen().flatMap(({ box, standing }) => {
      const from = this.#scroller.top() - box.offsetTop;
      const sideOf = ({ top, bottom }: DOMRect): number => {
        const middle = (top + bottom) / 2;
        if (middle <= from) return -1;
        return middle >= from + height ? 1 : 0;
      };
      return standing()?.marks.seenOn(0, sideOf) ?? [];
    });
  }

  #room(): RollRoom {
    return { dress: this.#dress, width: 0, height: 0, ...this.#scroller.size() };
  }

  /** Around and between the pieces lies the same paper. */
  #paint(): void {
    this.#scroller.element.style.background = this.#dress.paperColour;
  }

  /** Half a window further another line has to stay where it is, and others come near. */
  #followHand(): void {
    const top = this.#scroller.top();
    if (Math.abs(top - this.#heldAt) < this.#room().height / 2) return;
    this.#holdTop();
    void this.#strip.tend();
  }

  #holdTop(): void {
    this.#line.holdTop(this.#pieces.all);
    this.#heldAt = this.#scroller.top();
  }

  #takePlace(): void {
    this.#holdTop();
    const window = { top: this.#scroller.top(), height: this.#room().height };
    this.#place = findRollPlace(this.#strip.seen(), window) ?? this.#place;
    void this.#strip.tend();
  }

  #tell(): void {
    this.#isUntold = this.#pieces.hasSelection();
    if (!this.#isUntold && this.#place !== undefined) this.#tellMoved();
  }
}

/** Hears a tap below the end of a short book, where no piece stands. */
function listenBeside(
  { element, strip }: RollScroller,
  { onTap }: Pick<PagesOptions<HTMLElement>, "onTap">,
): void {
  element.addEventListener("click", ({ target, clientX }) => {
    if (target !== element && target !== strip) return;
    const { left, width } = element.getBoundingClientRect();
    onTap(Math.min(1, Math.max(0, (clientX - left) / width)));
  });
}
