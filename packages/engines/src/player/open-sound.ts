// The one recording that is open in the whole app. It stands here and not in a screen, because the sound goes on when its
// screen is closed, and because features, which may not know each other, all ask here.
import { createSubscribers } from "@app/core/contracts";
import type { PlayerState } from "./player-contract.ts";
import type { TimedChapter } from "./timeline.ts";

/** What a recording does now, for whoever draws it. Never changed: a new one takes its place. */
export interface SoundState extends PlayerState {
  readonly chapter: TimedChapter;
}

/** A recording that is open: enough to show it small and to stop it. Who has opened it can do more with it. */
export interface OpenSound {
  /** What it is called, where it comes from. */
  readonly about: {
    readonly bookId: string;
    /** Whose chapters and seconds a place in it is counted in. */
    readonly editionId: string;
    /** Missing when the record of the book cannot be read. */
    readonly title: string | undefined;
    /** The language of the title and the chapters. */
    readonly language: string | undefined;
    readonly cover: Blob | undefined;
    readonly chapterCount: number;
  };
  readonly current: () => SoundState;
  /** Calls back after each change; while it plays, a few times a second. */
  readonly subscribe: (onChange: () => void) => () => void;
  readonly toggle: () => void;
  readonly pause: () => void;
  /** Stops it for good: the place is kept, the file let go. */
  readonly close: () => void;
}

// "PURE" lets the build leave this file out of the first screen, which takes only the manifest from the same door.
const subscribers = /* @__PURE__ */ createSubscribers((cause) => {
  console.error("A function given to subscribe of the open sound failed. Repair it:", cause);
});
let open: OpenSound | undefined;

/** The recording that is open, or none. There is never a second one, or two voices would speak at once. */
export const openSound = {
  current: (): OpenSound | undefined => open,
  /** Calls back when another recording is open, or none any more. */
  subscribe: (onChange: () => void): (() => void) => subscribers.add(onChange),
  /** Puts a recording in the place of the one that is open, which is closed; without one, there is silence. */
  replace: (next?: OpenSound): void => {
    if (next === open) return;
    open?.close();
    open = next;
    subscribers.callAll();
  },
} as const;
