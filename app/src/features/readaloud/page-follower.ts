// Keeps the page under the voice: marks the sentence that is said, turns the page when the voice leaves it, and tells when the
// reader has turned it.
import type { ChapterText, Locator } from "@app/core/contracts";
import { comparePlaces } from "@app/core/locator";
import type { SpokenSentence } from "@app/engines/speech";
import { currentBook, followOpenBook, type OpenBook } from "../../shell/reading/index.ts";
import { findSeenPart, marksOf, OWNER, placeOf, type SeenPart } from "./spoken-marks.ts";

/** A sentence with the text in which it stands. */
interface Said {
  readonly text: ChapterText;
  readonly sentence: SpokenSentence;
}

/** How a sentence is shown. */
interface ShowOptions {
  readonly msForAll?: number | undefined;
  readonly isHere?: boolean;
}

/** What it tells. */
interface FollowerHears {
  /** The reader has gone to another page, which begins with this place. */
  readonly onReaderMoved: (place: Locator) => void;
  /** The book was closed. */
  readonly onClosed: () => void;
}

/** Follows the voice through one open book. */
export class PageFollower {
  readonly #bookId: string;
  readonly #hears: FollowerHears;
  readonly #stopHearing: () => void;
  #place: Locator | undefined;
  #said: Said | undefined;
  /** How many moves of its own are under way. */
  #moves = 0;
  #timer: ReturnType<typeof setTimeout> | undefined;

  constructor(bookId: string, hears: FollowerHears) {
    this.#bookId = bookId;
    this.#hears = hears;
    this.#place = this.#book()?.shown.place;
    this.#stopHearing = followOpenBook(() => {
      this.#look();
    });
  }

  /**
   * Shows the sentence that is said now.
   *
   * @param msForAll - How long the voice needs for it: the page is turned in time. Missing while it is silent.
   * @param isHere - The reader has turned to this page, so it stays, wherever the sentence begins.
   */
  async show(said: Said, { msForAll, isHere = false }: ShowOptions = {}): Promise<void> {
    this.#said = said;
    clearTimeout(this.#timer);
    const book = this.#book();
    // A page that nobody sees does not move: the browser may not lay it out. `show` is called again when it is seen.
    if (book === undefined || document.hidden) return;
    book.mark(OWNER, marksOf(said.text, said.sentence));
    if (!isHere && !this.seen().hasStart) await this.#goTo(said);
    if (this.#said === said && msForAll !== undefined) {
      this.#turnInTime(msForAll, performance.now());
    }
  }

  /** The voice is silent, and the page stays. */
  rest(): void {
    clearTimeout(this.#timer);
  }

  /** Tells how much of the sentence is on the page. */
  seen(): SeenPart {
    const seenMarks = this.#book()?.seenMarks ?? [];
    if (this.#said === undefined) return { hasStart: false, hasAny: false, leavesAt: undefined };
    return findSeenPart(this.#said.text, this.#said.sentence, seenMarks);
  }

  /** Takes the mark away and lets go of the book. */
  end(): void {
    clearTimeout(this.#timer);
    this.#stopHearing();
    this.#book()?.mark(OWNER, []);
  }

  #book(): OpenBook | undefined {
    return currentBook(this.#bookId);
  }

  #look(): void {
    const book = this.#book();
    if (book === undefined) {
      this.#hears.onClosed();
      return;
    }
    const { place } = book.shown;
    const hasMoved = this.#place !== undefined && comparePlaces(place, this.#place) !== 0;
    this.#place = place;
    if (hasMoved && this.#moves === 0) this.#hears.onReaderMoved(place);
  }

  async #move(way: "turn" | "jump", place: Locator): Promise<void> {
    this.#moves += 1;
    await this.#book()?.follow(place, way);
    this.#moves -= 1;
  }

  /** Mostly the voice goes on on the next page, so that one is turned to first. */
  async #goTo(said: Said): Promise<void> {
    const place = placeOf(said.text, said.sentence);
    const isAhead = this.#place !== undefined && comparePlaces(place, this.#place) > 0;
    if (isAhead) await this.#move("turn", place);
    if (this.#said === said && !this.seen().hasStart) await this.#move("jump", place);
  }

  /** Turns the page when the voice comes to its last words, in the middle of a sentence. */
  #turnInTime(msForAll: number, began: number): void {
    const { leavesAt } = this.seen();
    const said = this.#said;
    if (leavesAt === undefined || said === undefined) return;
    const wait = leavesAt * msForAll - (performance.now() - began);
    this.#timer = setTimeout(
      () => {
        void this.#move("turn", placeOf(said.text, said.sentence)).then(() => {
          if (this.#said === said && this.seen().hasAny) this.#turnInTime(msForAll, began);
        });
      },
      Math.max(0, wait),
    );
  }
}
