// A book while it is read aloud: what the buttons do, and everything that has to happen beside the voice. The page follows, the
// place is kept, the session is recorded, the lock screen is told, and the sleep timer counts.
import {
  type ChapterText,
  createSubscribers,
  type Failure,
  type Locator,
  type ModuleContext,
  type Outline,
} from "@app/core/contracts";
import { findEntryAt, hasChapters } from "@app/core/sessions";
import { clampSpeed } from "@app/engines/player";
import { type AloudState, ReadingAloud, type SpokenSentence } from "@app/engines/speech";
import { type MoreVoices, voicePort } from "@app/platform/voice";
import { currentBook, type OpenBook } from "../../shell/reading/index.ts";
import { finishBook } from "../../shell/recorder/index.ts";
import {
  countSleep,
  createPlaceKeeper,
  secondsToSleep,
  type SleepTimer,
  SoundRecorder,
} from "../../shell/sound/index.ts";
import { type AloudView, SILENT_VIEW } from "./aloud-view.ts";
import type { KeptVoices } from "./kept-voices.ts";
import { PageFollower } from "./page-follower.ts";
import { type AboutBook, ShownOutside } from "./shown-outside.ts";
import { placeOf } from "./spoken-marks.ts";
import { VoicePace } from "./voice-pace.ts";

/** While it speaks, the place is kept so often: a killed app loses no more. */
const KEEP_EVERY_MS = 10_000;

/** The book, and with what it is read. */
interface AloudOptions {
  readonly book: OpenBook;
  readonly outline: Outline;
  readonly voices: KeptVoices;
  readonly about: AboutBook;
  /** Hears that it is over because the book was closed. */
  readonly onEnded: () => void;
}

/** One open book that is read aloud. */
export class Aloud {
  readonly voices: KeptVoices;
  readonly #context: ModuleContext;
  readonly #bookId: string;
  readonly #outline: Outline;
  readonly #engine: ReadingAloud;
  readonly #page: PageFollower;
  readonly #recorder: SoundRecorder;
  readonly #outside: ShownOutside;
  readonly #keepPlace: ReturnType<typeof createPlaceKeeper>;
  readonly #leaving = new AbortController();
  readonly #subscribers = createSubscribers((cause) => {
    console.error("A function given to subscribe of the reading aloud failed. Repair it:", cause);
  });
  #before: AloudState;
  #view: AloudView = SILENT_VIEW;
  #placeFailure: Failure | undefined;
  #pace: VoicePace;
  /** When the sentence began that is said now. Missing when it was not said in one go. */
  #beganAt: number | undefined;
  #keptAt = -Infinity;
  /** The entry of the contents in which the voice is. */
  #entry: number | undefined;
  /** The voice was speaking when the reader left to add another one. */
  #isAddingVoice = false;
  /** The reader has turned the page, and the voice is on its way there. */
  #isLanding = false;

  constructor(context: ModuleContext, { book, outline, voices, about, onEnded }: AloudOptions) {
    const { bookId, editionId } = book;
    this.voices = voices;
    this.#context = context;
    this.#bookId = bookId;
    this.#outline = outline;
    this.#pace = new VoicePace(1);
    this.#recorder = new SoundRecorder(context, { editionId, mode: "readaloud" });
    this.#outside = new ShownOutside(context, { about, outline, aloud: this });
    this.#keepPlace = createPlaceKeeper(context, {
      editionId,
      onKept: (failure) => {
        this.#placeFailure = failure;
        this.#show();
      },
    });
    this.#engine = new ReadingAloud({
      chapterCount: outline.chapters.length,
      readText: book.readText,
      port: context.bodyOf(voicePort),
      wayFor: (language) => {
        const voice = voices.voiceFor(language);
        return voice && { voice, speed: voices.speedFor(language) };
      },
    });
    this.#before = this.#engine.current();
    this.#engine.subscribe(() => {
      this.#hear();
    });
    this.#page = new PageFollower(bookId, {
      onReaderMoved: (place) => void this.#land(place),
      onClosed: onEnded,
    });
    this.#hearWindow();
  }

  readonly current = (): AloudView => this.#view;

  readonly subscribe = (onChange: () => void): (() => void) => this.#subscribers.add(onChange);

  /** Begins with the first sentence on the open page. */
  async begin(): Promise<void> {
    const place = currentBook(this.#bookId)?.shown.place;
    if (place === undefined) return;
    await this.#land(place);
    if (!this.#leaving.signal.aborted) this.#engine.play(); // the book can be closed meanwhile
  }

  play(): void {
    if (this.#view.failure?.code === "NO_VOICE") void this.#goOnWithNewVoice();
    else this.#engine.play();
  }

  /** Leads to the place of the device where a voice is added. After the way back the reading goes on by itself. */
  async addVoice(): Promise<void> {
    this.#isAddingVoice = this.#view.isSpeaking;
    this.pause();
    await this.voices.openSettings();
  }

  pause(): void {
    this.#engine.pause();
  }

  toggle(): void {
    if (this.#view.isSpeaking) this.pause();
    else this.play();
  }

  /** Goes so many sentences on, or back below 0. */
  goBy(count: number): void {
    this.#beganAt = undefined;
    void this.#engine.goBy(count);
  }

  goTo(place: Locator): void {
    this.#beganAt = undefined;
    void this.#engine.goTo(place);
  }

  /** Where the voice is, with the text around it. */
  where(): { readonly text: ChapterText; readonly sentence: SpokenSentence } | undefined {
    const { text, sentence } = this.#engine.current();
    return text && sentence && { text, sentence };
  }

  /** Our own voices have come. Whoever fetched them wants to hear them, so one of them says the sentence again. */
  async welcome({ voices }: MoreVoices): Promise<void> {
    const before = this.#voiceId();
    this.voices.prefer(this.#view.language ?? "", voices);
    await this.#goOnWithNewVoice();
    if (this.#leaving.signal.aborted || before === undefined || before === this.#voiceId()) return;
    this.#beganAt = undefined;
    this.#engine.changeWay();
  }

  /** Changes who speaks, or how fast. The sentence is said again. */
  choose(change: { readonly voiceId: string } | { readonly speed: number }): void {
    const { language } = this.#view;
    if (language === undefined) return;
    this.voices.choose(language, "speed" in change ? { speed: clampSpeed(change.speed) } : change);
    const speed = this.voices.speedFor(language);
    this.#pace = new VoicePace(speed);
    this.#beganAt = undefined;
    const place = this.#place();
    if (this.#view.isSpeaking && place !== undefined) this.#recorder.play(speed, place);
    this.#engine.changeWay();
    this.#show();
  }

  setSleep(sleep: SleepTimer | undefined): void {
    this.#show({ sleep });
  }

  /** Is silent, keeps the place and ends the session. The page belongs to the reader again. */
  end(): void {
    this.#engine.end();
    this.#leaving.abort();
    this.#recorder.end();
    this.#outside.end();
    this.#page.end();
  }

  #hearWindow(): void {
    const { signal } = this.#leaving;
    const look = (): void => {
      // A phone may end an app that is not in front at any moment.
      if (document.hidden) {
        this.#keep();
        return;
      }
      this.#showSentence();
      void this.#goOnWithNewVoice();
    };
    document.addEventListener("visibilitychange", look, { signal });
    window.addEventListener("pagehide", look, { signal });
  }

  /** The device may have a voice now that it did not have before. */
  async #goOnWithNewVoice(): Promise<void> {
    const wasSilent = this.#view.failure?.code === "NO_VOICE";
    const goesOn = wasSilent || this.#isAddingVoice;
    this.#isAddingVoice = false;
    await this.voices.lookAgain();
    if (this.#leaving.signal.aborted) return; // the book was closed meanwhile
    this.#show();
    if (goesOn && this.#voiceId() !== undefined) this.#engine.play();
  }

  /** Who reads the chapter now. */
  #voiceId(): string | undefined {
    return this.voices.voiceFor(this.#view.language ?? "")?.id;
  }

  #place(): Locator | undefined {
    const where = this.where();
    return where && placeOf(where.text, where.sentence);
  }

  #speed(): number {
    return this.voices.speedFor(this.#engine.current().text?.language ?? "");
  }

  /** The voice goes to the page of the reader: to the first sentence that begins on it. */
  async #land(place: Locator): Promise<void> {
    this.#beganAt = undefined;
    this.#isLanding = true;
    await this.#engine.goTo(place, "from");
    if (!document.hidden) await this.#findStart();
    this.#isLanding = false;
  }

  /** Goes to a sentence that begins on the page, from one that may not. */
  async #findStart(): Promise<void> {
    const { hasStart, hasAny } = this.#page.seen();
    // Whoever scrolls can have the beginning of the first one above the window. Then the next one is the first to begin in it.
    if (!hasStart && hasAny) await this.#engine.goBy(1);
    // With large letters one sentence can fill the page. Then it is said from its beginning.
    if (!this.#page.seen().hasStart) await this.#engine.goBy(-1);
  }

  #showSentence(): void {
    const where = this.where();
    if (where !== undefined) void this.#page.show(where, { isHere: this.#isLanding });
  }

  #show(own: Partial<Pick<AloudView, "sleep">> = {}): void {
    const { isSpeaking, text, failure } = this.#engine.current();
    this.#view = {
      isSpeaking,
      isWaiting: isSpeaking && this.#beganAt === undefined,
      language: text?.language,
      sleep: this.#view.sleep,
      ...own,
      failure: failure ?? this.#placeFailure,
    };
    this.#subscribers.callAll();
  }

  #keep(): void {
    const place = this.#place();
    if (place === undefined) return;
    this.#keptAt = performance.now();
    this.#recorder.heard(place);
    this.#keepPlace(place);
    this.#outside.tell(this.#pace, this.#view.isSpeaking);
  }

  /** The voice has changed: by itself, by a button here, or by one of the device. */
  #hear(): void {
    const before = this.#before;
    const now = this.#engine.current();
    this.#before = now;
    this.#show();
    if (now.isSpeaking && !before.isSpeaking) this.#started();
    if (now.begun !== before.begun) this.#began(before);
    else if (now.sentence !== before.sentence) this.#showSentence();
    if (!now.isSpeaking && before.isSpeaking) this.#stopped(now);
  }

  #started(): void {
    this.#keptAt = -Infinity; // the lock screen hears of the first sentence
    const place = this.#place() ?? currentBook(this.#bookId)?.shown.place;
    if (place !== undefined) this.#recorder.play(this.#speed(), place);
  }

  /** A sentence can be heard. */
  #began({ sentence: last }: AloudState): void {
    const where = this.where();
    if (where === undefined) return;
    const now = performance.now();
    const passed = this.#beganAt === undefined ? undefined : now - this.#beganAt;
    this.#beganAt = now;
    if (this.#view.isWaiting) this.#show();
    if (passed !== undefined && last !== undefined) this.#pace.learn(last.words, passed);
    const hasLeftChapter = this.#enterChapter(passed !== undefined);
    if (this.#isTimeToSleep((passed ?? 0) / 1000, hasLeftChapter)) {
      this.#fallAsleep();
      return;
    }
    const msForAll = this.#pace.msFor(where.sentence.words.length);
    void this.#page.show(where, { msForAll, isHere: this.#isLanding });
    if (hasLeftChapter || now - this.#keptAt >= KEEP_EVERY_MS) this.#keep();
  }

  /**
   * Looks in which chapter the voice is, and tells when it has read one to its end.
   *
   * @param isInOneGo - Whether the sentence before was said too, and nobody has jumped.
   */
  #enterChapter(isInOneGo: boolean): boolean {
    const place = this.#place();
    const entry = place && findEntryAt(this.#outline, place);
    const hasLeft = isInOneGo && this.#entry !== undefined && entry !== this.#entry;
    this.#entry = entry;
    this.#outside.show(entry);
    if (hasLeft) this.#tellChapterEnd();
    return hasLeft;
  }

  #tellChapterEnd(): void {
    const editionId = currentBook(this.#bookId)?.editionId;
    if (editionId === undefined || !hasChapters(this.#outline)) return;
    this.#context.send("chapter.ended", { editionId });
  }

  /** It never stops in the middle of a sentence. */
  #isTimeToSleep(passed: number, hasLeftChapter: boolean): boolean {
    const { sleep } = this.#view;
    if (sleep === undefined) return false;
    if (sleep.until === "chapterEnd") return hasLeftChapter;
    const counted = countSleep(sleep, passed);
    this.#show({ sleep: counted });
    return secondsToSleep(counted, 0) === 0;
  }

  #fallAsleep(): void {
    this.pause();
    this.#showSentence(); // the one with which it will go on
    this.setSleep(undefined);
    this.#recorder.end();
  }

  /** The voice is silent, whatever stopped it. */
  #stopped({ isAtEnd }: AloudState): void {
    this.#beganAt = undefined;
    this.#page.rest();
    const place = this.#place();
    if (place !== undefined) this.#recorder.silence(place);
    this.#keep();
    if (!isAtEnd) return;
    this.#tellChapterEnd();
    this.setSleep(undefined);
    this.#recorder.end();
    void finishBook(this.#context, this.#bookId);
  }
}
