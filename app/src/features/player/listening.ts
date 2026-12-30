// A recording while it is listened to: what the buttons do, and everything that has to happen beside the sound. The place is
// kept, the session is recorded, the lock screen is told, and the sleep timer counts.
import {
  createSubscribers,
  type Failure,
  type Locator,
  type ModuleContext,
} from "@app/core/contracts";
import { PLAYBACK_SPEED, RECORDING_SOUND } from "@app/core/library";
import {
  clampSecond,
  findChapter,
  openPlayer,
  type OpenSound,
  type Player,
  type RecordingSound,
  type SoundState,
  type TimedChapter,
  timeChapters,
} from "@app/engines/player";
import { saveChoice, storagePort } from "@app/platform/storage";
import { finishBook } from "../../shell/recorder/index.ts";
import {
  countSleep,
  createPlaceKeeper,
  placeInRecording,
  secondsToSleep,
  type SleepTimer,
  SoundRecorder,
  volumeBefore,
} from "../../shell/sound/index.ts";
import { secondsToGoBack } from "./go-back-a-little.ts";
import type { OpenedRecording } from "./open-recording.ts";
import { ShownOutside } from "./shown-outside.ts";

/** While it plays, the place is kept so often: a killed app loses no more (docs/SPEC.md allows 15 seconds). */
const KEEP_EVERY_SECONDS = 10;

/** Whoever is further in a chapter goes back to its beginning first, and not to the chapter before. */
const AT_BEGINNING_SECONDS = 3;

/** What the screen draws. Never changed: a new one takes its place. */
export interface ListeningView extends SoundState {
  readonly sleep: SleepTimer | undefined;
  /** Why the sound stopped, or why the place is not kept. */
  readonly failure: Failure | undefined;
}

/** One recording that is open. */
export class Listening implements OpenSound {
  readonly opened: OpenedRecording;
  readonly chapters: readonly TimedChapter[];
  readonly about: OpenSound["about"];
  /** Whether there was a sound since it was opened. */
  wasHeard = false;
  readonly #context: ModuleContext;
  readonly #player: Player;
  readonly #recorder: SoundRecorder;
  readonly #outside: ShownOutside;
  readonly #keepPlace: ReturnType<typeof createPlaceKeeper>;
  readonly #subscribers = createSubscribers((cause) => {
    console.error("A function given to subscribe of the listening failed. Repair it:", cause);
  });
  readonly #leaving = new AbortController();
  #view: ListeningView;
  #placeFailure: Failure | undefined;
  /** When the sound stopped, or the book was opened. */
  #silentSince = Date.now();
  #lookedAt = 0;
  /** Where the place was kept last. */
  #keptAt: number;
  #isJumping = false;

  constructor(context: ModuleContext, opened: OpenedRecording) {
    const { edition, recording, file, startAt, speed, sound, book, cover } = opened;
    this.opened = opened;
    this.chapters = timeChapters(recording);
    this.about = {
      bookId: edition.bookId,
      editionId: edition.id,
      title: book?.title,
      language: book?.language,
      cover,
      chapterCount: this.chapters.length,
    };
    this.#context = context;
    this.#player = openPlayer({ recording, file, startAt, speed, sound });
    this.#recorder = new SoundRecorder(context, { editionId: edition.id, mode: "listen" });
    this.#outside = new ShownOutside(context, opened, this);
    this.#keptAt = startAt;
    this.#keepPlace = createPlaceKeeper(context, {
      editionId: edition.id,
      onKept: (failure) => {
        this.#placeFailure = failure;
        this.#show();
      },
    });
    const now = this.#player.current();
    this.#view = { ...now, chapter: findChapter(this.chapters, now.position), sleep: undefined };
    this.#player.subscribe(() => {
      this.#hear();
    });
    // The window goes: a phone may end an app that is not in front at any moment.
    const keepNow = (): void => {
      this.keepNow();
    };
    document.addEventListener("visibilitychange", keepNow, { signal: this.#leaving.signal });
    window.addEventListener("pagehide", keepNow, { signal: this.#leaving.signal });
  }

  readonly current = (): ListeningView => this.#view;

  readonly subscribe = (onChange: () => void): (() => void) => this.#subscribers.add(onChange);

  play(): void {
    this.wasHeard = true;
    // Headphones and cars say it also while it plays. There was no silence then, so nothing to go back for.
    if (this.#view.isPlaying) return;
    const { position, isAtEnd, speed } = this.#player.current();
    const back = secondsToGoBack(Date.now() - this.#silentSince);
    if (back > 0 && !isAtEnd) this.#jump(position - back);
    this.#lookedAt = performance.now();
    this.#recorder.play(speed, this.#placeAt(isAtEnd ? 0 : position));
    this.#player.play();
    // Now, and not only in a while: the shelf moves a book to the front that is begun, best while nobody looks at it.
    this.#keep();
  }

  pause(): void {
    this.#player.pause();
  }

  toggle(): void {
    if (this.#view.isPlaying) this.pause();
    else this.play();
  }

  /** Goes to a second of the whole recording, and keeps that place. */
  goTo(seconds: number): void {
    this.#jump(seconds);
    this.#keep();
  }

  goBy(seconds: number): void {
    this.goTo(this.#view.position + seconds);
  }

  previousChapter(): void {
    const { chapter, position } = this.#view;
    const isAtBeginning = position - chapter.startsAt <= AT_BEGINNING_SECONDS;
    const before = isAtBeginning ? this.chapters[chapter.number - 1] : undefined;
    this.goTo((before ?? chapter).startsAt);
  }

  nextChapter(): void {
    const next = this.chapters[this.#view.chapter.number + 1];
    if (next !== undefined) this.goTo(next.startsAt);
  }

  setSpeed(speed: number): void {
    this.#player.setSpeed(speed);
    const chosen = this.#player.current().speed;
    if (this.#view.isPlaying) this.#recorder.play(chosen, this.#place());
    void saveChoice(this.#context.bodyOf(storagePort), {
      kind: PLAYBACK_SPEED,
      id: this.opened.edition.id,
      fields: () => ({ speed: this.#player.current().speed }),
    });
    this.#outside.tell(this.#view);
  }

  /** Skips the pauses or makes the voice louder, in this recording from now on. */
  setSound(sound: RecordingSound): void {
    this.#player.setSound(sound);
    void saveChoice(this.#context.bodyOf(storagePort), {
      kind: RECORDING_SOUND,
      id: this.opened.edition.id,
      fields: () => this.#player.current().sound,
    });
  }

  setSleep(sleep: SleepTimer | undefined): void {
    this.#player.setVolume(1);
    this.#show({ sleep });
  }

  /** Keeps the place before its time, because nobody knows how it goes on. */
  keepNow(): void {
    if (this.#view.isPlaying) this.#keep();
  }

  /** Stops the sound, keeps the place and ends the session. */
  close(): void {
    this.pause();
    this.#leaving.abort();
    this.#recorder.end();
    this.#outside.end();
    this.#player.close();
  }

  #place(): Locator {
    return this.#placeAt(this.#view.position);
  }

  #placeAt(seconds: number): Locator {
    return placeInRecording(findChapter(this.chapters, seconds), seconds);
  }

  #jump(seconds: number): void {
    this.#isJumping = true;
    this.#player.goTo(clampSecond(this.opened.recording, seconds));
    this.#isJumping = false;
    this.#recorder.jumped(this.#place());
  }

  #keep(): void {
    this.#keptAt = this.#view.position;
    this.#keepPlace(this.#place());
    this.#outside.tell(this.#view);
  }

  #show(own: Partial<Pick<ListeningView, "sleep">> = {}): void {
    const now = this.#player.current();
    this.#view = {
      ...now,
      chapter: findChapter(this.chapters, now.position),
      sleep: this.#view.sleep,
      ...own,
      failure: now.failure ?? this.#placeFailure,
    };
    this.#subscribers.callAll();
  }

  /** The player has changed: by itself, by a button here, or by one of the device. */
  #hear(): void {
    const before = this.#view;
    this.#show({ sleep: this.#countSleep(before) });
    const now = this.#view;
    if (now.chapter !== before.chapter) this.#outside.show(now.chapter);
    if (now.isPlaying && !before.isPlaying) this.#outside.tell(now);
    if (this.#isJumping) return;
    const hasEndedChapter = now.chapter.number > before.chapter.number;
    if (hasEndedChapter) this.#tellChapterEnd();
    if (!now.isPlaying) {
      if (before.isPlaying) this.#stopped(now);
      return;
    }
    if (this.#isTimeToSleep(before, hasEndedChapter)) {
      this.#fallAsleep();
      return;
    }
    if (hasEndedChapter || Math.abs(now.position - this.#keptAt) >= KEEP_EVERY_SECONDS) {
      this.#recorder.heard(this.#place());
      this.#keep();
    }
  }

  /** Takes the time since the last look off the timer, and makes the sound as loud as it should be now. */
  #countSleep({
    sleep,
    isPlaying,
    chapter,
    position: before,
  }: ListeningView): SleepTimer | undefined {
    const passed = (performance.now() - this.#lookedAt) / 1000;
    this.#lookedAt = performance.now();
    if (sleep === undefined || !isPlaying) return sleep;
    const { position, speed } = this.#player.current();
    // No more than was heard: when the device sleeps, the clock goes on and the sound does not.
    const heard = Math.max(0, position - before) / speed;
    const counted = countSleep(sleep, Math.min(passed, heard));
    const left = secondsToSleep(counted, (chapter.endsAt - position) / speed);
    this.#player.setVolume(volumeBefore(left));
    return counted;
  }

  #isTimeToSleep({ sleep }: ListeningView, hasEndedChapter: boolean): boolean {
    if (sleep?.until === "chapterEnd") return hasEndedChapter;
    return this.#view.sleep?.until === "time" && this.#view.sleep.secondsLeft === 0;
  }

  #fallAsleep(): void {
    this.pause();
    this.setSleep(undefined);
    this.#recorder.end();
  }

  /** The sound has stopped, whatever stopped it. */
  #stopped({ isAtEnd }: ListeningView): void {
    this.#silentSince = Date.now();
    this.#recorder.silence(this.#place());
    this.#keep();
    if (!isAtEnd) return;
    this.#tellChapterEnd();
    this.setSleep(undefined);
    this.#recorder.end();
    void finishBook(this.#context, this.opened.edition.bookId);
  }

  /** A recording without chapters has no end of one (docs/SPEC.md E-16). */
  #tellChapterEnd(): void {
    if (this.chapters.length < 2) return;
    this.#context.send("chapter.ended", { editionId: this.opened.edition.id });
  }
}
