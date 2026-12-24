// What the device shows of the recording outside of the app: on the lock screen, in the notifications, on a headset. The line
// there is the chapter, as on the screen.
import type { ModuleContext } from "@app/core/contracts";
import type { TimedChapter } from "@app/engines/player";
import { type MediaCommands, type MediaDisplay, mediaPort } from "@app/platform/media";
import type { Listening } from "./listening.ts";
import type { OpenedRecording } from "./open-recording.ts";
import { STEPS } from "./steps.ts";

/** How far the sound is. */
interface SoundState {
  readonly chapter: TimedChapter;
  readonly isPlaying: boolean;
  /** Seconds of the whole recording. */
  readonly position: number;
  readonly speed: number;
}

/** The buttons outside of the app do what those on the screen do. */
function commandsOf(listening: Listening): MediaCommands {
  return {
    play: () => {
      listening.play();
    },
    pause: () => {
      listening.pause();
    },
    goBack: () => {
      listening.goBy(-STEPS.back);
    },
    goForward: () => {
      listening.goBy(STEPS.forward);
    },
    previousChapter: () => {
      listening.previousChapter();
    },
    nextChapter: () => {
      listening.nextChapter();
    },
    goTo: (seconds) => {
      listening.goTo(listening.current().chapter.startsAt + seconds);
    },
  };
}

/** Shows one recording from its first sound until `end`. */
export class ShownOutside {
  readonly #context: ModuleContext;
  readonly #opened: Pick<OpenedRecording, "book" | "cover">;
  readonly #commands: MediaCommands;
  #display: MediaDisplay | undefined;

  constructor(
    context: ModuleContext,
    opened: Pick<OpenedRecording, "book" | "cover">,
    listening: Listening,
  ) {
    this.#context = context;
    this.#opened = opened;
    this.#commands = commandsOf(listening);
  }

  /** Shows a chapter, once there was a sound. */
  show({ title, number }: Pick<TimedChapter, "title" | "number">): void {
    const { book, cover } = this.#opened;
    const name = book?.title ?? "";
    this.#display?.show({
      title: title || (number > 0 ? `${name} (${String(number + 1)})` : name),
      author: book?.authors.join(", ") ?? "",
      book: name,
      cover,
    });
  }

  /** Tells how far it is. The device counts on from there by itself. */
  tell({ chapter, isPlaying, position, speed }: SoundState): void {
    if (this.#display === undefined) {
      if (!isPlaying) return;
      this.#display = this.#context.bodyOf(mediaPort).begin(this.#commands);
      this.show(chapter);
    }
    const seconds = Math.max(1, chapter.endsAt - chapter.startsAt);
    this.#display.tell({ isPlaying, seconds, position: position - chapter.startsAt, speed });
  }

  end(): void {
    this.#display?.end();
    this.#display = undefined;
  }
}
