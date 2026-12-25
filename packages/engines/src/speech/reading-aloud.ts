// Reads a book aloud from any place on. It gives the device a few sentences ahead, so that no gap is heard between them, and
// always knows which one is being said. It draws nothing and stores nothing.
import {
  type ChapterText,
  createSubscribers,
  type Failure,
  type Locator,
  type Result,
} from "@app/core/contracts";
import { findPlace } from "@app/core/locator";
import type { Speaker, Voice, VoicePort } from "@app/platform/voice";
import { cutChapter, type SpokenSentence } from "./sentences.ts";

/** So many sentences the device has at once: the one that is said, and those behind it. */
const AHEAD = 3;

/** What it does now. Never changed: a new one takes its place. */
export interface AloudState {
  /** Whether it speaks, or will as soon as the text is there. */
  readonly isSpeaking: boolean;
  /** The sentence that is said, or with which it goes on. Missing until its chapter was read. */
  readonly sentence: SpokenSentence | undefined;
  /** How many sentences have begun to be heard. It grows also when one is said again. */
  readonly begun: number;
  /** The text in which that sentence stands. */
  readonly text: ChapterText | undefined;
  /** Whether the last sentence of the book was said. */
  readonly isAtEnd: boolean;
  /** Why it stopped by itself. */
  readonly failure: Failure | undefined;
}

/** How a text is said. */
interface Way {
  readonly voice: Voice;
  readonly speed: number;
}

/** What it reads, and with what. */
export interface AloudOptions {
  readonly chapterCount: number;
  readonly readText: (chapter: number) => Promise<Result<ChapterText>>;
  readonly port: VoicePort;
  /** Asked before each sentence, with the language of its chapter. Without an answer the reading stops. */
  readonly wayFor: (language: string) => Way | undefined;
}

interface ReadyChapter {
  readonly text: ChapterText;
  readonly sentences: readonly SpokenSentence[];
}

/** A place in the book, counted in sentences. */
interface At {
  readonly chapter: number;
  readonly index: number;
}

/** One book that is read aloud. It is silent until `play`. */
export class ReadingAloud {
  readonly #options: AloudOptions;
  readonly #speaker: Speaker;
  /** The chapters that were read, by number: the last one and the next one. */
  readonly #chapters = new Map<number, Promise<Result<ReadyChapter>>>();
  readonly #subscribers = createSubscribers((cause) => {
    console.error("A function given to subscribe of the reading aloud failed. Repair it:", cause);
  });
  /** The sentences that the device has, by the id of their piece. */
  readonly #given = new Map<string, { readonly at: At; readonly ready: ReadyChapter }>();
  #at: At = { chapter: 0, index: 0 };
  /** What the device gets next, or nothing behind the last sentence. */
  #next: At | undefined;
  /** Counts the beginnings: what was asked for before the last one is not wanted any more. */
  #run = 0;
  #isFilling = false;
  #state: AloudState = {
    isSpeaking: false,
    sentence: undefined,
    begun: 0,
    text: undefined,
    isAtEnd: false,
    failure: undefined,
  };

  constructor(options: AloudOptions) {
    this.#options = options;
    this.#speaker = options.port.begin({
      began: (id) => {
        const given = this.#given.get(id);
        if (given === undefined) return;
        this.#stand(given.at, given.ready, { begun: this.#state.begun + 1 });
      },
      ended: (id) => {
        this.#ended(id);
      },
      failed: () => {
        this.#stop({ failure: { code: "VOICE_FAILED" } });
      },
      interrupted: () => {
        this.#stop();
      },
    });
  }

  readonly current = (): AloudState => this.#state;

  readonly subscribe = (onChange: () => void): (() => void) => this.#subscribers.add(onChange);

  /** Speaks from the beginning of the sentence on. Behind the end of the book it begins with the book again. */
  play(): void {
    if (this.#state.isSpeaking) return;
    if (this.#state.isAtEnd) this.#at = { chapter: 0, index: 0 };
    this.#show({ isSpeaking: true, isAtEnd: false, failure: undefined });
    this.#begin();
  }

  /** Is silent at once. */
  pause(): void {
    if (this.#state.isSpeaking) this.#stop();
  }

  /**
   * Goes to a sentence at a place.
   *
   * @param which - `"around"`: the one in which the place lies. `"from"`: the first one that begins there or behind it, so that
   * nobody hears the end of a sentence that began on the page before.
   */
  async goTo(place: Locator, which: "around" | "from" = "around"): Promise<void> {
    const run = this.#hush();
    const ready = await this.#read(place.chapter);
    if (run !== this.#run) return;
    if (!ready.ok) {
      this.#stop({ failure: ready.error });
      return;
    }
    const { text, sentences } = ready.value;
    const { offset } = findPlace(text.text, place);
    // Between two sentences, such as on a picture, it is the next one, also when that stands in the next chapter.
    const index = sentences.findIndex(({ from, to }) =>
      which === "from" ? from >= offset : to > offset,
    );
    await this.#goOnAt(
      { chapter: place.chapter, index: index === -1 ? sentences.length : index },
      1,
    );
  }

  /** Goes so many sentences on, or back below 0. At both ends of the book it stays. */
  async goBy(count: number): Promise<void> {
    this.#hush();
    await this.#goOnAt({ ...this.#at, index: this.#at.index + count }, count < 0 ? -1 : 1);
  }

  /** Says the sentence again when the voice or the speed has changed. */
  changeWay(): void {
    if (!this.#state.isSpeaking) return;
    this.#hush();
    this.#begin();
  }

  /** Is silent for good. */
  end(): void {
    this.#run += 1;
    this.#speaker.end();
    this.#chapters.clear();
    this.#given.clear();
    if (this.#state.isSpeaking) this.#show({ isSpeaking: false });
  }

  #show(change: Partial<AloudState>): void {
    this.#state = { ...this.#state, ...change };
    this.#subscribers.callAll();
  }

  #stand(at: At, { text, sentences }: ReadyChapter, change: Partial<AloudState> = {}): void {
    this.#at = at;
    this.#show({ sentence: sentences[at.index], text, ...change });
  }

  /** Forgets what the device was to say, and what is still on its way. */
  #hush(): number {
    this.#run += 1;
    this.#next = undefined;
    this.#given.clear();
    this.#speaker.hush();
    return this.#run;
  }

  #stop(change: Partial<AloudState> = {}): void {
    this.#hush();
    this.#show({ isSpeaking: false, ...change });
  }

  /** Reads a chapter once, and forgets those that are far away: a long book would fill the memory. */
  async #read(chapter: number): Promise<Result<ReadyChapter>> {
    for (const known of this.#chapters.keys()) {
      if (Math.abs(known - chapter) > 1) this.#chapters.delete(known);
    }
    const known = this.#chapters.get(chapter);
    if (known !== undefined) return known;
    const reading = this.#options.readText(chapter).then((read): Result<ReadyChapter> => {
      if (!read.ok) return read;
      return { ok: true, value: { text: read.value, sentences: cutChapter(chapter, read.value) } };
    });
    this.#chapters.set(chapter, reading);
    const read = await reading;
    if (!read.ok) this.#chapters.delete(chapter); // so that the next occasion tries again
    return read;
  }

  /** Stands at the nearest sentence in this direction, or in the other one at an end of the book, and speaks on when it spoke. */
  async #goOnAt(wanted: At, step: 1 | -1): Promise<void> {
    const run = this.#run;
    let found = await this.#find(wanted, step);
    if (found.ok && found.value === undefined) {
      found = await this.#find(wanted, step === 1 ? -1 : 1);
    }
    if (run !== this.#run) return;
    if (!found.ok) {
      this.#stop({ failure: found.error });
      return;
    }
    if (found.value !== undefined) {
      this.#stand(found.value.at, found.value.ready, { isAtEnd: false, failure: undefined });
    }
    if (this.#state.isSpeaking) this.#begin();
  }

  /** Finds a sentence by its number, counted on through the chapters in one direction. */
  async #find(
    { chapter, index }: At,
    step: 1 | -1,
  ): Promise<Result<{ readonly at: At; readonly ready: ReadyChapter } | undefined>> {
    if (chapter < 0 || chapter >= this.#options.chapterCount) return { ok: true, value: undefined };
    const read = await this.#read(chapter);
    if (!read.ok) return read;
    const ready = read.value;
    const { length } = ready.sentences;
    if (index >= 0 && index < length) return { ok: true, value: { at: { chapter, index }, ready } };
    if (step === 1) {
      const next =
        index < 0 ? { chapter, index: 0 } : { chapter: chapter + 1, index: index - length };
      return this.#find(next, step);
    }
    // Backwards a number behind the last one means the last one, and one below 0 is counted from the end of the chapter before.
    if (index >= length && length > 0) return this.#find({ chapter, index: length - 1 }, step);
    if (chapter === 0) return { ok: true, value: undefined };
    const before = await this.#read(chapter - 1);
    if (!before.ok) return before;
    const wanted = before.value.sentences.length + Math.min(index, -1);
    return this.#find({ chapter: chapter - 1, index: wanted }, step);
  }

  #begin(): void {
    this.#next = this.#at;
    void this.#fill();
  }

  /** Gives the device sentences until it has enough. */
  async #fill(): Promise<void> {
    if (this.#isFilling) return;
    this.#isFilling = true;
    while (this.#next !== undefined && this.#given.size < AHEAD && this.#state.isSpeaking) {
      const run = this.#run;
      const found = await this.#find(this.#next, 1);
      if (run !== this.#run) continue; // somebody went elsewhere meanwhile
      if (!found.ok) {
        this.#failWhenSilent(found.error);
        break;
      }
      if (found.value === undefined) {
        this.#next = undefined;
        if (this.#given.size === 0) this.#stop({ isAtEnd: true });
        break;
      }
      this.#give(found.value);
    }
    this.#isFilling = false;
  }

  #give({ at, ready }: { readonly at: At; readonly ready: ReadyChapter }): void {
    const way = this.#options.wayFor(ready.text.language);
    const words = ready.sentences[at.index]?.words;
    if (way === undefined || words === undefined) {
      this.#next = undefined;
      this.#failWhenSilent({ code: "NO_VOICE" });
      return;
    }
    const id = [this.#run, at.chapter, at.index].join("-");
    this.#given.set(id, { at, ready });
    this.#next = { ...at, index: at.index + 1 };
    this.#speaker.say({ id, text: words, ...way });
  }

  /** What cannot be read ahead matters only once everything before it was said. */
  #failWhenSilent(failure: Failure): void {
    if (this.#given.size === 0) this.#stop({ failure });
  }

  #ended(id: string): void {
    const given = this.#given.get(id);
    if (given === undefined) return;
    this.#given.delete(id);
    if (this.#given.size > 0) {
      void this.#fill();
      return;
    }
    // Nothing is left: the end of the book, or something that could not be read ahead and is tried once more.
    this.#next ??= { ...given.at, index: given.at.index + 1 };
    void this.#fill();
  }
}
