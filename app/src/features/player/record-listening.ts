// What the rest of the app learns of a recording that is heard: the recorder gets the sessions, and `chapter.ended` and
// `book.finished` are sent. `session.ended` comes from the recorder.
import type { Locator, ModuleContext } from "@app/core/contracts";
import { BOOK } from "@app/core/library";
import { storagePort } from "@app/platform/storage";
import { type OpenBook, openBook } from "../../shell/recorder/index.ts";

/** After so long a pause the session is over (docs/SPEC.md DEF-04). The next Play begins another one. */
const PAUSE_ENDS_AFTER_MS = 5 * 60_000;

/** The sessions of one recording. Nothing here waits, and nothing fails: the sound goes on whatever the storage says. */
export class ListeningRecorder {
  readonly #context: ModuleContext;
  readonly #editionId: string;
  #session: OpenBook | undefined;
  #pause: ReturnType<typeof setTimeout> | undefined;

  constructor(context: ModuleContext, editionId: string) {
    this.#context = context;
    this.#editionId = editionId;
  }

  /** The sound begins at a place, or gets another speed. */
  play(speed: number, from: Locator): void {
    clearTimeout(this.#pause);
    this.#session ??= openBook(this.#context.contextOf("shell.recorder"), {
      editionId: this.#editionId,
      from,
      mode: "listen",
    });
    this.#session.tell({ kind: "play", speed });
  }

  /** The sound has come to a place by itself. */
  heard(to: Locator): void {
    this.#session?.tell({ kind: "heard", to });
  }

  /** The listener has gone to a place. */
  jumped(to: Locator): void {
    this.#session?.tell({ kind: "jump", to });
  }

  /** The sound has stopped at a place. */
  silence(to: Locator): void {
    this.heard(to);
    this.#session?.tell({ kind: "silence" });
    clearTimeout(this.#pause);
    this.#pause = setTimeout(() => {
      this.end();
    }, PAUSE_ENDS_AFTER_MS);
  }

  /** Ends the session. The next `play` begins another one. */
  end(): void {
    clearTimeout(this.#pause);
    void this.#session?.close();
    this.#session = undefined;
  }
}

/**
 * Sends `book.finished`, unless the book is finished already. The record is read now, because another window may have finished
 * it since. When it cannot be read, the event is sent: a second fact changes no number, and one that is missing never comes
 * back.
 */
export async function finishBook({ bodyOf, send }: ModuleContext, bookId: string): Promise<void> {
  const book = await bodyOf(storagePort).read(BOOK, bookId);
  if (!book.ok || book.value?.isFinished === false) send("book.finished", { bookId });
}
