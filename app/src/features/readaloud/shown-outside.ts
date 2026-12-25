// What the device shows of the voice outside of the app: on the lock screen, in the notifications, on a headset. Nobody knows how
// long a chapter is before it was read aloud, so its length is a guess from the pace of the voice.
import type { ModuleContext, Outline } from "@app/core/contracts";
import { placeOfEntry, writeLocator } from "@app/core/locator";
import { type MediaCommands, type MediaDisplay, mediaPort } from "@app/platform/media";
import type { Aloud } from "./aloud.ts";
import type { VoicePace } from "./voice-pace.ts";

/** What is shown of the book. */
export interface AboutBook {
  readonly title: string;
  readonly author: string;
  readonly cover: Blob | undefined;
}

interface ShownOptions {
  readonly about: AboutBook;
  readonly outline: Outline;
  readonly aloud: Aloud;
}

/** Shows one book from its first sentence until `end`. */
export class ShownOutside {
  readonly #context: ModuleContext;
  readonly #options: ShownOptions;
  #display: MediaDisplay | undefined;
  /** The entry of the contents that is shown. */
  #entry: number | undefined;
  /** How long a letter takes, in seconds, when it was told last. */
  #secondsPerLetter = 0;

  constructor(context: ModuleContext, options: ShownOptions) {
    this.#context = context;
    this.#options = options;
  }

  /** Shows an entry of the contents, or only the book. */
  show(entry: number | undefined): void {
    if (this.#display !== undefined && entry === this.#entry) return;
    this.#entry = entry;
    const { about, outline } = this.#options;
    this.#display ??= this.#context.bodyOf(mediaPort).begin(this.#commands());
    const chapter = entry === undefined ? undefined : outline.contents[entry]?.title;
    const { title: book, author, cover } = about;
    this.#display.show({
      title: chapter === undefined || chapter === "" ? book : chapter,
      author,
      book,
      cover,
    });
  }

  /** Tells how far the voice is. The device counts on from there by itself. */
  tell(pace: VoicePace, isPlaying: boolean): void {
    const where = this.#options.aloud.where();
    if (where === undefined) return;
    this.#secondsPerLetter = pace.msFor(1) / 1000;
    const { text, sentence } = where;
    this.#display?.tell({
      isPlaying,
      seconds: Math.max(1, text.text.length * this.#secondsPerLetter),
      position: sentence.from * this.#secondsPerLetter,
      speed: 1,
    });
  }

  end(): void {
    this.#display?.end();
    this.#display = undefined;
  }

  /** The buttons outside of the app: where a player goes by seconds, the voice goes by sentences. */
  #commands(): MediaCommands {
    const { aloud } = this.#options;
    return {
      play: () => {
        aloud.play();
      },
      pause: () => {
        aloud.pause();
      },
      goBack: () => {
        aloud.goBy(-1);
      },
      goForward: () => {
        aloud.goBy(1);
      },
      previousChapter: () => {
        this.#goToEntry(-1);
      },
      nextChapter: () => {
        this.#goToEntry(1);
      },
      goTo: (seconds) => {
        const where = aloud.where();
        if (where === undefined || this.#secondsPerLetter === 0) return;
        const { text } = where.text;
        const offset = Math.min(text.length, Math.round(seconds / this.#secondsPerLetter));
        aloud.goTo(writeLocator(text, { chapter: where.sentence.chapter, offset }));
      },
    };
  }

  #goToEntry(by: number): void {
    const { aloud, outline } = this.#options;
    const entry = outline.contents[(this.#entry ?? -1) + by];
    if (entry !== undefined) aloud.goTo(placeOfEntry(outline, entry, outline.countingRule));
  }
}
