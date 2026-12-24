// What a reading screen tells the recorder while a book is open.
import type { ModuleContext } from "@app/core/contracts";
import type { Seen } from "@app/core/sessions";
import { keepSession, type OpenedAt } from "./session-keeper.ts";

/** The most that a killed app may lose (docs/SPEC.md DEF-04). */
const SAVE_EVERY_MS = 30_000;

/**
 * Something that a reading screen saw.
 *
 * - `touch`: any touch or key that did not turn the page.
 * - `turn`: the page was turned, forward or back. With the outline its words are counted.
 * - `jump`: another place was opened from the contents or a link.
 * - `hide`: the page is not in front any more. `show`: it is again. A player says neither, because sound counts behind other
 *   apps too.
 * - `play`, `silence`, `heard`: what the sound does (`Seen` of `core.sessions`).
 */
export type ReaderMove =
  | { readonly kind: "touch" }
  | { readonly kind: "hide" }
  | { readonly kind: "show" }
  | { readonly kind: "silence" }
  | Extract<Seen, { readonly kind: "turn" | "jump" | "play" | "heard" }>;

/** A book that is open, as the recorder sees it. */
export interface OpenBook {
  /** Counts what was seen. While the page is hidden it also saves, because a phone may end an app that is not in front. */
  readonly tell: (move: ReaderMove) => void;
  /**
   * Returns how many milliseconds count as reading on the page that is open now, by the clock and the rules of the session.
   * So whoever asks whether a page was read needs no clock beside it. Ask before you tell the turn or the jump: from then on it
   * speaks of the new page.
   */
  readonly msOnPage: () => number;
  /** Ends the session. Resolves when it is stored, or when the reader was told that it could not be. Never rejects. */
  readonly close: () => Promise<void>;
}

/**
 * Begins to record the reading of a book. Reading never waits for it, and goes on when the storage refuses.
 *
 * @param context - The context of `shell.recorder`: a feature asks its own for it.
 *
 * @example
 * const book = openBook(context.contextOf("shell.recorder"), { editionId, from: place });
 * book.tell({ kind: "turn", to: nextPlace, outline });
 * await book.close();
 */
export function openBook(context: ModuleContext, openedAt: OpenedAt): OpenBook {
  const session = keepSession(context, openedAt);
  let timer: ReturnType<typeof setInterval> | undefined;
  let isClosed = false;

  function startTimer(): void {
    timer ??= setInterval(() => {
      void session.save();
    }, SAVE_EVERY_MS);
  }
  /** A hidden page has none: its time does not count, and a timer would cost battery. */
  function stopTimer(): void {
    clearInterval(timer);
    timer = undefined;
  }

  void session.save();
  startTimer();
  return {
    tell: (move) => {
      if (isClosed) return; // because a screen that closes may still see its last touch
      if (move.kind === "show") {
        startTimer();
        session.see({ kind: "touch" });
        return;
      }
      session.see(move);
      if (move.kind === "hide") stopTimer();
      if (timer === undefined) {
        // The page is hidden. A turn that ends just now still moves the place, but no time counts, and no timer saves it.
        session.see({ kind: "hide" });
        void session.save();
      }
    },
    msOnPage: session.msOnPage,
    close: () => {
      isClosed = true;
      stopTimer();
      return session.end();
    },
  };
}
