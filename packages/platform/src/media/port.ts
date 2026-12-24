// What plays, as the device shows it outside of the app: on the lock screen, in the notifications, on a headset or a watch.
import { definePort, type Port } from "@app/core/contracts";

/** The buttons outside of the app. The device chooses which of them it shows. */
export interface MediaCommands {
  readonly play: () => void;
  readonly pause: () => void;
  readonly goBack: () => void;
  readonly goForward: () => void;
  readonly previousChapter: () => void;
  readonly nextChapter: () => void;
  /** @param seconds - The place on the line that {@link MediaState} describes. */
  readonly goTo: (seconds: number) => void;
}

/** What is playing. */
export interface MediaTitle {
  /** The large line: the chapter, or the book when it has none. */
  readonly title: string;
  /** The small lines. Either may be empty. */
  readonly author: string;
  readonly book: string;
  readonly cover: Blob | undefined;
}

/** How far it has come. */
export interface MediaState {
  readonly isPlaying: boolean;
  /** The length of what is shown, above 0. */
  readonly seconds: number;
  /** 0 to `seconds`. */
  readonly position: number;
  readonly speed: number;
}

/** One stretch of playing, until `end`. After it nothing of it is shown, and its commands are not called any more. */
export interface MediaDisplay {
  readonly show: (title: MediaTitle) => void;
  readonly tell: (state: MediaState) => void;
  readonly end: () => void;
}

/**
 * Shows what plays, and brings back what is pressed. A device without such a place shows nothing, and no call fails. Every
 * body keeps the promises of the kit, `test/kit.ts`.
 *
 * @example
 * const display = context.bodyOf(mediaPort).begin({ play, pause, … });
 * display.show({ title: "Down the Rabbit-Hole", author: "Lewis Carroll", book: "Alice", cover });
 * display.tell({ isPlaying: true, seconds: 700, position: 12, speed: 1 });
 */
export interface MediaPort {
  /** Begins to show. Only one thing plays at a time: what was shown before ends. */
  readonly begin: (commands: MediaCommands) => MediaDisplay;
}

/** Stands for the device's place for what plays: a composition root binds a body to it. */
export const mediaPort: Port<MediaPort> = definePort("platform.media");
