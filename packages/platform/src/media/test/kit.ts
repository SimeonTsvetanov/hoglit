// The kit of the media port: what every body promises, whatever shows it. For tests only.
import type { KitCheck } from "@app/core/contracts";
import type { MediaCommands, MediaPort, MediaState } from "../port.ts";

/** What a device shows outside of the app. */
export interface ShownMedia {
  readonly title: string;
  readonly author: string;
  readonly isPlaying: boolean;
  readonly position: number;
}

/** One device, and the body that shows on it. */
export interface MediaBench {
  readonly body: MediaPort;
  /** What the device shows now; `undefined` when it shows nothing. */
  readonly shown: () => ShownMedia | undefined;
  /** Presses a button of the device. Nothing happens when it has none. */
  readonly press: (button: Exclude<keyof MediaCommands, "goTo">) => void;
  /** Moves the line of the device. */
  readonly moveTo: (seconds: number) => void;
}

const ALICE = { title: "Chapter 1", author: "Lewis Carroll", book: "Alice", cover: undefined };
const PLAYING: MediaState = { isPlaying: true, seconds: 700, position: 12, speed: 1 };

/** Makes commands that write down what was called. */
function writeDown(calls: string[]): MediaCommands {
  const note = (name: string) => (): void => {
    calls.push(name);
  };
  return {
    play: note("play"),
    pause: note("pause"),
    goBack: note("goBack"),
    goForward: note("goForward"),
    previousChapter: note("previousChapter"),
    nextChapter: note("nextChapter"),
    goTo: (seconds) => {
      calls.push(`goTo ${String(seconds)}`);
    },
  };
}

function expectSame(what: string, found: unknown, wanted: unknown): void {
  if (JSON.stringify(found) !== JSON.stringify(wanted)) {
    throw new Error(`${what}: ${JSON.stringify(found)} and not ${JSON.stringify(wanted)}.`);
  }
}

/**
 * Everything a media body promises.
 *
 * @example
 * it.each(MEDIA_KIT)("$promise", ({ run }) => run(createBench()));
 */
export const MEDIA_KIT: readonly KitCheck<MediaBench>[] = [
  {
    promise: "shows what plays and how far it has come",
    run: ({ body, shown }: MediaBench): Promise<void> => {
      const display = body.begin(writeDown([]));
      display.show(ALICE);
      display.tell(PLAYING);
      const { title, author } = ALICE;
      expectSame("It shows", shown(), { title, author, isPlaying: true, position: 12 });
      display.tell({ ...PLAYING, isPlaying: false, position: 900 });
      expectSame("Behind the end it shows", shown(), {
        title,
        author,
        isPlaying: false,
        position: 700,
      });
      return Promise.resolve();
    },
  },
  {
    promise: "brings back what is pressed",
    run: ({ body, press, moveTo }: MediaBench): Promise<void> => {
      const calls: string[] = [];
      body.begin(writeDown(calls));
      const buttons = [
        "play",
        "pause",
        "goBack",
        "goForward",
        "previousChapter",
        "nextChapter",
      ] as const;
      for (const button of buttons) press(button);
      moveTo(33);
      expectSame("It called", calls, [...buttons, "goTo 33"]);
      return Promise.resolve();
    },
  },
  {
    promise: "shows nothing and calls nobody once it has ended, also because something else began",
    run: ({ body, shown, press }: MediaBench): Promise<void> => {
      const calls: string[] = [];
      const first = body.begin(writeDown(calls));
      first.show(ALICE);
      const second = body.begin(writeDown([]));
      first.show(ALICE);
      first.tell(PLAYING);
      press("play");
      expectSame("After another began, it shows", shown(), undefined);
      second.show(ALICE);
      second.end();
      press("play");
      expectSame("After its end it shows", shown(), undefined);
      expectSame("It called", calls, []);
      return Promise.resolve();
    },
  },
];
