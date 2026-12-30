// The roll under its window: brings the pieces that the reader will see next, and takes the text out of those far away.
import type { Result, TurnWay } from "@app/core/contracts";
import type { Opening } from "../book-places.ts";
import type { NearChapters } from "../near-chapters.ts";
import { createQueue } from "../in-turn.ts";
import { type HeldLine, type RollLine, topOf } from "./held-line.ts";
import type { RollPiece } from "./roll-piece.ts";
import type { RollPieces } from "./roll-pieces.ts";
import type { RollRoom } from "./roll-room.ts";
import type { RollScroller } from "./roll-scroller.ts";

/** What it is built with. */
interface StripParts {
  readonly scroller: RollScroller;
  readonly chapters: NearChapters;
  readonly pieces: RollPieces;
  readonly line: HeldLine;
}

/** So many windows ahead of the reader, and behind him, the text is there. */
const NEAR = { forward: 3, back: 2 } as const;
/** So many windows away it is taken out again. */
const FAR = { forward: 6, back: 6 } as const;
const IN_WINDOW = { forward: 0, back: 0 } as const;
/** What is free above a line to which somebody has gone, in CSS pixels: less than half a line. */
const ABOVE_LINE = 8;
/** An end that lies less than this below the window is seen. */
const NEARLY = 2;

const DONE: Result<undefined> = { ok: true, value: undefined };

/** Moves the reader over the roll. Each of its works waits for the one before. */
export class RollStrip {
  readonly #parts: StripParts;
  readonly #alone = createQueue();

  constructor(parts: StripParts) {
    this.#parts = parts;
  }

  /** Shows a place, once the window is full. */
  show(opening: Opening): Promise<void> {
    return this.#alone(() => this.#show(opening));
  }

  /** Goes on by so many pixels, or as far as the book does. */
  step(way: TurnWay, length: number): Promise<Result<undefined>> {
    const { scroller, line, pieces } = this.#parts;
    return this.#alone(async () => {
      const reached = await this.#reach(way, length);
      if (this.#beyond(way) < NEARLY) return reached;
      scroller.slideTo(scroller.top() + (way === "forward" ? length : -length));
      line.holdTop(pieces.all);
      return DONE;
    });
  }

  /** Brings what is near the window, and empties what is far from it. What fails is tried again the next time. */
  tend(): Promise<void> {
    return this.#alone(() => this.#tend());
  }

  wear(room: RollRoom): Promise<void> {
    const { scroller, pieces } = this.#parts;
    return this.#alone(async () => {
      await pieces.wear(room);
      pieces.drawPictures(scroller.top());
    });
  }

  /** Says whether the end of the book is seen. */
  isEnd(): boolean {
    return this.#parts.pieces.hasEnd() && this.#beyond("forward") < NEARLY;
  }

  /** Lists the pieces that the window shows. */
  seen(): readonly RollPiece[] {
    return this.#parts.pieces.within(this.#around(IN_WINDOW));
  }

  #height(): number {
    return this.#parts.scroller.size()?.height ?? 0;
  }

  /** How far the roll goes on beyond the window. */
  #beyond(way: TurnWay): number {
    const { strip, top } = this.#parts.scroller;
    return way === "back" ? top() : strip.offsetHeight - top() - this.#height();
  }

  async #reach(way: TurnWay, length: number): Promise<Result<undefined>> {
    while (this.#beyond(way) < length) {
      const extended = await this.#parts.pieces.extend(way);
      if (!extended.ok) return extended;
      if (!extended.value) break;
    }
    return DONE;
  }

  /** Returns the stretch with the window and so many more on each side. */
  #around({ forward, back }: Readonly<Record<TurnWay, number>>): { from: number; to: number } {
    const [top, height] = [this.#parts.scroller.top(), this.#height()];
    return { from: top - height * back, to: top + height * (1 + forward) };
  }

  /** Finds the next piece without a text that will be seen soon: first what comes, then what was. */
  #findBare(): RollPiece | undefined {
    const { pieces, scroller } = this.#parts;
    const bare = pieces.within(this.#around(NEAR)).filter((one) => one.standing() === undefined);
    const isAhead = ({ box }: RollPiece): boolean =>
      box.offsetTop + box.offsetHeight > scroller.top();
    return bare.find(isAhead) ?? bare.at(-1);
  }

  async #tend(): Promise<void> {
    const { scroller, pieces, chapters } = this.#parts;
    if (scroller.size() === undefined) return;
    for (let bare = this.#findBare(); bare !== undefined; bare = this.#findBare()) {
      if (!(await pieces.refill(bare)).ok) break;
    }
    await this.#reach("forward", this.#height() * NEAR.forward);
    await this.#reach("back", this.#height() * NEAR.back);
    pieces.emptyBeyond(this.#around(FAR));
    const [first] = this.seen();
    if (first !== undefined) {
      chapters.keepAround(first.chapter);
      chapters.readAhead(first.chapter + 1);
    }
    pieces.drawPictures(scroller.top());
  }

  async #show(opening: Opening): Promise<void> {
    const { scroller, pieces, line } = this.#parts;
    const { style } = scroller.strip;
    style.visibility = "hidden"; // until the window stands where it belongs
    const there = lineOf(await pieces.beginWith(opening.at), opening);
    const goThere = (): void => {
      scroller.moveTo(topOf(there) - this.#aboveLine(there, opening));
      line.hold(there);
    };
    goThere();
    await this.#reach("forward", 0);
    // Close to the end of what is there the window gets no further.
    if (this.#beyond("forward") < NEARLY) await this.#reach("forward", this.#height());
    goThere();
    style.visibility = "";
    pieces.drawPictures(scroller.top());
  }

  /** Returns how far below the top of the window a line comes to stand. */
  #aboveLine({ letter }: RollLine, { from }: Opening): number {
    if (from === "end") return this.#height();
    return letter === undefined ? 0 : ABOVE_LINE;
  }
}

/** Finds the line of a place. The first letter of a chapter stands for its beginning, so that the space above it is seen too. */
function lineOf(piece: RollPiece, { from }: Opening): RollLine {
  if (typeof from !== "number") return { piece, share: from === "end" ? 1 : 0 };
  const text = piece.standing()?.text.text ?? "";
  const isBeginning = piece.piece === 0 && text.slice(0, from).trim() === "";
  return isBeginning ? { piece, share: 0 } : { piece, letter: from, share: 0 };
}
