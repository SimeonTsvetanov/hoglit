// The sessions of a voice: a recording that plays, or a book that is read aloud. `session.ended` comes from the recorder.
import type { Locator, ModuleContext } from "@app/core/contracts";
import { type OpenBook, openBook } from "../recorder/index.ts";

/** After so long a pause the session is over (docs/SPEC.md DEF-04). The next Play begins another one. */
const PAUSE_ENDS_AFTER_MS = 5 * 60_000;

/** What is heard. */
interface HeardBook {
  readonly editionId: string;
  readonly mode: "listen" | "readaloud";
}

/** The sessions of one book that is heard. Nothing here waits, and nothing fails: the sound goes on whatever the storage says. */
export class SoundRecorder {
  readonly #context: ModuleContext;
  readonly #book: HeardBook;
  #session: OpenBook | undefined;
  #pause: ReturnType<typeof setTimeout> | undefined;

  constructor(context: ModuleContext, book: HeardBook) {
    this.#context = context;
    this.#book = book;
  }

  /** The sound begins at a place, or gets another speed. */
  play(speed: number, from: Locator): void {
    clearTimeout(this.#pause);
    this.#session ??= openBook(this.#context.contextOf("shell.recorder"), {
      ...this.#book,
      from,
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
